import { describe, it, expect } from "vitest";
import {
  generateClientCode,
  generateDraftCode,
  generateRequestCode,
  generateQuoteCode,
  generatePaymentCode,
  generateReceiptCode,
  generateDocumentCode,
  generateProjectCode,
  hashSecretToken,
  computeSnapshotChecksum,
} from "@/lib/onboarding/codes";
import {
  canAccessDraft,
  canClaimGuestDraft,
  canAccessClientRequest,
  type DevClientSession,
  type AdminSession,
} from "@/lib/onboarding/auth";
import { isOnboardingV2EnabledFromEnv } from "@/lib/onboarding/feature-flags";
import { fullWebsiteRequestSchema } from "@/lib/validation/website-request-schema";

const adminActor: AdminSession = {
  userId: "507f1f77bcf86cd799439011",
  name: "Bhargava",
  email: "admin@example.com",
  role: "admin",
};

const clientA: DevClientSession = {
  userId: "507f1f77bcf86cd799439012",
  clientId: "507f1f77bcf86cd799439021",
  clientCode: "DEV-1111AAAA",
  email: "client-a@example.com",
  fullName: "Client A",
  preferredLanguage: "en",
  role: "development_client",
};

const clientB: DevClientSession = {
  userId: "507f1f77bcf86cd799439013",
  clientId: "507f1f77bcf86cd799439022",
  clientCode: "DEV-2222BBBB",
  email: "client-b@example.com",
  fullName: "Client B",
  preferredLanguage: "te",
  role: "development_client",
};

describe("Phase 1 — Code generation & snapshot integrity", () => {
  it("generates format-compliant unique human-readable codes", () => {
    const fixedDate = new Date("2026-12-19T05:00:00Z");
    const codes = new Set<string>();
    for (let i = 0; i < 50; i++) {
      const c = generateClientCode();
      expect(c).toMatch(/^DEV-[A-F0-9]{8}$/);
      codes.add(c);
    }
    expect(codes.size).toBe(50);

    expect(generateDraftCode(fixedDate)).toMatch(/^DRF-20261219-[A-F0-9]{6}$/);
    expect(generateRequestCode(fixedDate)).toMatch(/^WR-20261219-[A-F0-9]{6}$/);
    expect(generateQuoteCode(fixedDate)).toMatch(/^QTE-20261219-[A-F0-9]{6}$/);
    expect(generatePaymentCode(fixedDate)).toMatch(/^PAY-20261219-[A-F0-9]{6}$/);
    expect(generateReceiptCode(fixedDate)).toMatch(/^RCP-20261219-[A-F0-9]{6}$/);
    expect(generateDocumentCode(fixedDate)).toMatch(/^DOC-20261219-[A-F0-9]{6}$/);
    expect(generateProjectCode(fixedDate)).toMatch(/^PRJ-20261219-[A-F0-9]{6}$/);
  });

  it("produces deterministic checksums independent of object key order", () => {
    const a = { b: 2, a: 1, nested: { y: true, x: "hi" } };
    const b = { nested: { x: "hi", y: true }, a: 1, b: 2 };
    expect(computeSnapshotChecksum(a)).toBe(computeSnapshotChecksum(b));
    expect(computeSnapshotChecksum({ ...a, a: 99 })).not.toBe(
      computeSnapshotChecksum(a)
    );
  });

  it("defaults ONBOARDING_V2_ENABLED safely to false when unset", () => {
    const prev = process.env.ONBOARDING_V2_ENABLED;
    delete process.env.ONBOARDING_V2_ENABLED;
    expect(isOnboardingV2EnabledFromEnv()).toBe(false);
    process.env.ONBOARDING_V2_ENABLED = "true";
    expect(isOnboardingV2EnabledFromEnv()).toBe(true);
    if (prev === undefined) delete process.env.ONBOARDING_V2_ENABLED;
    else process.env.ONBOARDING_V2_ENABLED = prev;
  });
});

describe("Phase 1 — Draft ownership, guest session claim & IDOR protection", () => {
  const guestHash1 = hashSecretToken("guest-session-token-1-aaaaaaaaaaaaaaaa");
  const guestHash2 = hashSecretToken("guest-session-token-2-bbbbbbbbbbbbbbbb");

  it("restricts guest drafts strictly to the matching guest session cookie", () => {
    const guestDraft = {
      ownerType: "GUEST" as const,
      guestSessionHash: guestHash1,
      clientId: null,
    };

    expect(canAccessDraft(guestDraft, { role: "guest", guestSessionHash: guestHash1 })).toBe(true);
    expect(canAccessDraft(guestDraft, { role: "guest", guestSessionHash: guestHash2 })).toBe(false);
    expect(canAccessDraft(guestDraft, { role: "guest", guestSessionHash: null })).toBe(false);
    // Logged-in client must claim via guest session cookie first
    expect(canAccessDraft(guestDraft, clientA)).toBe(false);
    expect(canAccessDraft(guestDraft, adminActor)).toBe(true);
  });

  it("enforces verified guest draft claim rules and prevents hijacking", () => {
    const guestDraft = {
      ownerType: "GUEST" as const,
      guestSessionHash: guestHash1,
      clientId: null,
    };

    expect(canClaimGuestDraft(guestDraft, guestHash1, clientA)).toEqual({ allowed: true });
    expect(canClaimGuestDraft(guestDraft, guestHash2, clientA)).toEqual({
      allowed: false,
      reason: "SESSION_MISMATCH",
    });
    expect(canClaimGuestDraft(guestDraft, null, clientA)).toEqual({
      allowed: false,
      reason: "SESSION_MISMATCH",
    });

    const claimedByA = {
      ownerType: "CLIENT" as const,
      guestSessionHash: null,
      clientId: clientA.clientId,
    };
    expect(canClaimGuestDraft(claimedByA, guestHash1, clientA)).toEqual({
      allowed: true,
      reason: "ALREADY_OWNED",
    });
    expect(canClaimGuestDraft(claimedByA, guestHash1, clientB)).toEqual({
      allowed: false,
      reason: "ALREADY_CLAIMED_BY_OTHER",
    });
  });

  it("isolates client drafts and submitted requests between unrelated clients", () => {
    const clientADraft = {
      ownerType: "CLIENT" as const,
      guestSessionHash: null,
      clientId: clientA.clientId,
    };

    expect(canAccessDraft(clientADraft, clientA)).toBe(true);
    expect(canAccessDraft(clientADraft, clientB)).toBe(false);
    expect(canAccessDraft(clientADraft, { role: "guest", guestSessionHash: guestHash1 })).toBe(false);
    expect(canAccessDraft(clientADraft, adminActor)).toBe(true);

    const clientARequest = { clientId: clientA.clientId };
    expect(canAccessClientRequest(clientARequest, clientA)).toBe(true);
    expect(canAccessClientRequest(clientARequest, clientB)).toBe(false);
    expect(canAccessClientRequest(clientARequest, { role: "guest", guestSessionHash: guestHash1 })).toBe(false);
    expect(canAccessClientRequest(clientARequest, adminActor)).toBe(true);
  });
});

describe("Phase 1 — Legacy WebsiteRequest schema compatibility", () => {
  it("preserves legacy 5-step website request validation unchanged", () => {
    const validLegacy = fullWebsiteRequestSchema.safeParse({
      client_name: "Synthetic Org",
      contact_person: "Test User",
      email: "synthetic@example.com",
      phone: "+91 9000000000",
      business_type: "Startup",
      business_name: "Synthetic Labs",
      project_title: "Company Site",
      purpose_of_website: "Brand Awareness",
      business_description: "A synthetic test description for regression safety.",
      website_type: ["Business Website"],
      features: ["Home Page"],
      design_preference: "Modern",
      start_date: "2026-12-20",
      expected_deadline: "2027-01-10",
      budget_range: "₹25,000 - ₹50,000",
      chk_correct: true,
      chk_non_final: true,
      chk_terms: true,
      authorization_date: "2026-12-19",
      terms_and_conditions: true,
    });
    expect(validLegacy.success).toBe(true);
  });
});
