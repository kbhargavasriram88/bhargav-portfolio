import { describe, it, expect } from "vitest";
import {
  buildDefaultProjectMilestones,
  evaluatePostActivationHold,
  evaluateProjectActivationEligibility,
  type ProjectActivationCheckInput,
} from "@/lib/onboarding/activation-service";
import { defaultWhatsAppAdapter } from "@/lib/onboarding/notification-service";

const fullyEligible: ProjectActivationCheckInput = {
  requestWorkflowState: "ACCEPTED",
  quoteVersionId: "qv_1",
  quoteState: "ACCEPTED",
  quoteSuperseded: false,
  quoteRequiresCustomQuote: false,
  advanceDuePaise: 450_000,
  verifiedAdvancePaise: 450_000,
  documentReleasedByAdmin: true,
  documentVersionId: "dv_1",
  documentState: "APPROVED",
  documentIsCurrentVersion: true,
  documentSuperseded: false,
  documentQuoteVersionId: "qv_1",
  approvalExistsOnCurrentVersion: true,
  existingProjectId: null,
};

describe("Phase 7 — Atomic project activation invariants", () => {
  it("allows activation ONLY when all 8 conditions are simultaneously satisfied", () => {
    const ok = evaluateProjectActivationEligibility(fullyEligible);
    expect(ok.eligible).toBe(true);
    expect(ok.alreadyActive).toBe(false);
    expect(ok.blockers).toHaveLength(0);
  });

  it("blocks activation on unverified/short advance, unreleased or stale doc, version mismatch, or duplicate activation", () => {
    // Payment evidence submitted alone (verifiedAdvancePaise = 0) NEVER activates
    expect(
      evaluateProjectActivationEligibility({
        ...fullyEligible,
        verifiedAdvancePaise: 0,
      }).blockers.some((b) => b.code === "ADVANCE_NOT_VERIFIED")
    ).toBe(true);

    // Partial advance short by 1 paise blocks activation
    expect(
      evaluateProjectActivationEligibility({
        ...fullyEligible,
        verifiedAdvancePaise: 449_999,
      }).eligible
    ).toBe(false);

    // Admin release missing blocks activation
    expect(
      evaluateProjectActivationEligibility({
        ...fullyEligible,
        documentReleasedByAdmin: false,
      }).blockers.some((b) => b.code === "DOCUMENT_NOT_RELEASED")
    ).toBe(true);

    // Stale/superseded document approval blocks activation
    expect(
      evaluateProjectActivationEligibility({
        ...fullyEligible,
        documentIsCurrentVersion: false,
      }).blockers.some((b) => b.code === "DOCUMENT_NOT_APPROVED")
    ).toBe(true);

    // Document approved against an older quote version blocks activation
    expect(
      evaluateProjectActivationEligibility({
        ...fullyEligible,
        documentQuoteVersionId: "qv_old",
      }).blockers.some((b) => b.code === "VERSION_MISMATCH")
    ).toBe(true);

    // Duplicate activation returns alreadyActive=true cleanly
    const dup = evaluateProjectActivationEligibility({
      ...fullyEligible,
      existingProjectId: "prj_existing_1",
    });
    expect(dup.eligible).toBe(false);
    expect(dup.alreadyActive).toBe(true);
  });

  it("places active projects ON_HOLD (never deletes) on payment reversal or post-activation revision", () => {
    const revHold = evaluatePostActivationHold({
      currentProjectStatus: "ACTIVE",
      verifiedAdvancePaise: 200_000,
      advanceDuePaise: 450_000,
      hasOpenRevisionOnApprovedDoc: false,
    });
    expect(revHold.shouldHold).toBe(true);

    const docRevHold = evaluatePostActivationHold({
      currentProjectStatus: "ACTIVE",
      verifiedAdvancePaise: 450_000,
      advanceDuePaise: 450_000,
      hasOpenRevisionOnApprovedDoc: true,
    });
    expect(docRevHold.shouldHold).toBe(true);

    const healthy = evaluatePostActivationHold({
      currentProjectStatus: "ACTIVE",
      verifiedAdvancePaise: 450_000,
      advanceDuePaise: 450_000,
      hasOpenRevisionOnApprovedDoc: false,
    });
    expect(healthy.shouldHold).toBe(false);
  });

  it("initializes structured default milestones and safe manual WhatsApp links without live credentials", () => {
    const milestones = buildDefaultProjectMilestones(new Date("2026-12-19T06:00:00Z"));
    expect(milestones).toHaveLength(4);
    expect(milestones[0].sequence).toBe(1);

    const waUrl = defaultWhatsAppAdapter.buildManualLink("+91 90000-00001", "Project Active");
    expect(waUrl).toBe("https://wa.me/919000000001?text=Project%20Active");
  });
});
