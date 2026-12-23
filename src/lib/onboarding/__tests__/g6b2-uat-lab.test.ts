import { describe, it, expect, vi } from "vitest";
import { NextRequest } from "next/server";
import { evaluateUatEnvironmentSafety } from "../uat-guard";
import { canonicalStringify, computeSnapshotChecksum } from "../codes";
import {
  extractTextFromPdfBuffer,
  parseBulkOnboardingInput,
  parseCsvRows,
} from "../bulk-import";

vi.mock("@/lib/onboarding/auth", () => ({
  getAdminSession: vi.fn().mockResolvedValue(null),
}));

describe("Gate G6-B2 UAT Lab Fail-Closed Safety Guard & API Auth", () => {
  it("blocks UAT Lab in production regardless of flags", () => {
    const res = evaluateUatEnvironmentSafety({
      activeDbName: "bts_uat_isolated",
      nodeEnv: "production",
      uatFlag: "true",
      allowedDb: "bts_uat_isolated",
    });
    expect(res.allowed).toBe(false);
    expect(res.blockReason).toContain("NODE_ENV=production");
  });

  it("blocks when ONBOARDING_UAT_ENABLED is not true", () => {
    const res = evaluateUatEnvironmentSafety({
      activeDbName: "bts_uat_isolated",
      nodeEnv: "development",
      uatFlag: "false",
      allowedDb: "bts_uat_isolated",
    });
    expect(res.allowed).toBe(false);
    expect(res.blockReason).toContain("ONBOARDING_UAT_ENABLED=true");
  });

  it("blocks when ONBOARDING_UAT_ALLOWED_DB is missing or mismatched", () => {
    const missing = evaluateUatEnvironmentSafety({
      activeDbName: "bts_uat_isolated",
      nodeEnv: "development",
      uatFlag: "true",
      allowedDb: "",
    });
    expect(missing.allowed).toBe(false);

    const mismatch = evaluateUatEnvironmentSafety({
      activeDbName: "portfolio_dev",
      nodeEnv: "development",
      uatFlag: "true",
      allowedDb: "bts_uat_isolated",
    });
    expect(mismatch.allowed).toBe(false);
    expect(mismatch.dbMatchesAllowlist).toBe(false);
  });

  it("blocks production-named databases even if allowlisted", () => {
    for (const badDb of ["prod", "production", "portfolio_production", "live", "main"]) {
      const res = evaluateUatEnvironmentSafety({
        activeDbName: badDb,
        nodeEnv: "development",
        uatFlag: "true",
        allowedDb: badDb,
      });
      expect(res.allowed).toBe(false);
    }
  });

  it("allows strictly when development + flag=true + exact isolated DB match", () => {
    const res = evaluateUatEnvironmentSafety({
      activeDbName: "bts_onboarding_uat",
      nodeEnv: "development",
      uatFlag: "true",
      allowedDb: "bts_onboarding_uat",
    });
    expect(res.allowed).toBe(true);
    expect(res.dbMatchesAllowlist).toBe(true);
    expect(res.blockReason).toBeNull();
  });

  it("GET and POST /api/admin/onboarding/uat enforce strict 401 without admin session", async () => {
    const mod = await import("@/app/api/admin/onboarding/uat/route");
    const getRes = await mod.GET(new NextRequest("http://localhost:3000/api/admin/onboarding/uat"));
    expect(getRes.status).toBe(401);

    const postRes = await mod.POST(
      new NextRequest("http://localhost:3000/api/admin/onboarding/uat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "seed_demo" }),
      })
    );
    expect(postRes.status).toBe(401);
  }, 20_000);

  it("canonicalStringify safely unwraps Mongoose-like toJSON subdocuments and guards circular graphs", () => {
    const subdoc: Record<string, unknown> = {
      featureKey: "base_website",
      toJSON() {
        return { featureKey: "base_website" };
      },
    };
    subdoc.$__parent = subdoc; // circular Mongoose-like internal pointer
    expect(canonicalStringify({ items: [subdoc] })).toBe('{"items":[{"featureKey":"base_website"}]}');
    expect(computeSnapshotChecksum({ items: [subdoc] })).toMatch(/^[a-f0-9]{64}$/);
  });

  it("bulk-import parses CSV questionnaires, PDF text streams, and pricing rules into validated drafts", async () => {
    const csv = [
      "sectionKey,sectionTitleEn,key,titleEn,titleTe,inputType,required,options,visibilityField,visibilityValue,recommendFeatureKey",
      "core,Core,booking,Do you need online booking?,బుకింగ్ కావాలా?,yes_no,true,,,,booking_inquiry",
      "core,Core,slots,Select booking slots,స్లాట్లు,checkbox,false,morning:Morning|evening:Evening,booking,true,",
    ].join("\n");
    expect(parseCsvRows(csv).length).toBe(2);

    const qRes = parseBulkOnboardingInput({
      target: "questionnaire",
      fileName: "studio.csv",
      rawText: csv,
    });
    expect(qRes.ok).toBe(true);
    expect(qRes.counts.questions).toBe(2);
    expect(qRes.questionnaire?.questions[1].visibilityRule).toBeTruthy();

    // Minimal valid uncompressed PDF text stream extraction
    const fakePdf = Buffer.from(
      "%PDF-1.4\nstream\nBT (# Clinic Scope) Tj (1. Do you need appointment booking? *) Tj ET\nendstream\n%%EOF",
      "latin1"
    );
    const extracted = extractTextFromPdfBuffer(fakePdf);
    expect(extracted).toContain("Do you need appointment booking?");
    const pdfRes = parseBulkOnboardingInput({
      target: "questionnaire",
      fileName: "clinic-spec.pdf",
      pdfBuffer: fakePdf,
    });
    expect(pdfRes.ok).toBe(true);
    expect(pdfRes.questionnaire?.questions[0].inputType).toBe("yes_no");

    // Admin import route enforces strict 401 without admin session
    const importMod = await import("@/app/api/admin/onboarding/import/route");
    const unauthRes = await importMod.POST(
      new NextRequest("http://localhost:3000/api/admin/onboarding/import", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ target: "questionnaire", rawText: csv, dryRun: true }),
      })
    );
    expect(unauthRes.status).toBe(401);
  }, 20_000);
});
