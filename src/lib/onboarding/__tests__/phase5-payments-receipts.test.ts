import { describe, it, expect } from "vitest";
import {
  canAdminReverseEvidence,
  canAdminVerifyEvidence,
  computeVerifiedAdvanceSummary,
  normalizePaymentReference,
} from "@/lib/onboarding/payment-service";
import {
  MAX_PRIVATE_ASSET_BYTES,
  validatePrivateAssetBuffer,
} from "@/lib/onboarding/storage";

describe("Phase 5 — Payment reference normalization & advance reconciliation", () => {
  it("normalizes transaction references consistently for duplicate detection", () => {
    expect(normalizePaymentReference("UTR 4321-8765/99")).toBe("UTR4321876599");
    expect(normalizePaymentReference("  utr4321876599  ")).toBe("UTR4321876599");
  });

  it("counts ONLY verified non-reversed payments toward advance and blocks document release when short", () => {
    // Final total ₹10,000 (1,000,000 paise); 50% advance due = ₹5,000 (500,000 paise)
    const advanceDue = 500_000;
    const finalTotal = 1_000_000;

    // Unverified SUBMITTED + REJECTED evidence MUST yield 0 verified and block document release
    const unverified = computeVerifiedAdvanceSummary(advanceDue, finalTotal, [
      { state: "SUBMITTED", reportedAmountPaise: 500_000, verifiedAmountPaise: null },
      { state: "UNDER_REVIEW", reportedAmountPaise: 500_000, verifiedAmountPaise: null },
      { state: "REJECTED", reportedAmountPaise: 500_000, verifiedAmountPaise: null },
    ]);
    expect(unverified.verifiedTotalPaise).toBe(0);
    expect(unverified.advanceMet).toBe(false);
    expect(unverified.eligibleForDocumentRelease).toBe(false);
    expect(unverified.advanceShortfallPaise).toBe(500_000);

    // Partial verified installment (₹3,000) still short of ₹5,000 advance
    const partial = computeVerifiedAdvanceSummary(advanceDue, finalTotal, [
      { state: "VERIFIED", reportedAmountPaise: 300_000, verifiedAmountPaise: 300_000 },
    ]);
    expect(partial.verifiedTotalPaise).toBe(300_000);
    expect(partial.advanceMet).toBe(false);
    expect(partial.eligibleForDocumentRelease).toBe(false);
    expect(partial.advanceShortfallPaise).toBe(200_000);

    // Two verified installments totaling ₹5,000 satisfy advance
    const met = computeVerifiedAdvanceSummary(advanceDue, finalTotal, [
      { state: "VERIFIED", reportedAmountPaise: 300_000, verifiedAmountPaise: 300_000 },
      { state: "VERIFIED", reportedAmountPaise: 250_000, verifiedAmountPaise: 200_000 }, // verified actual < reported
    ]);
    expect(met.verifiedTotalPaise).toBe(500_000);
    expect(met.advanceMet).toBe(true);
    expect(met.eligibleForDocumentRelease).toBe(true);
    expect(met.remainingBalancePaise).toBe(500_000);

    // Reversing a verified payment immediately revokes advanceMet while preserving history
    const reversed = computeVerifiedAdvanceSummary(advanceDue, finalTotal, [
      { state: "VERIFIED", reportedAmountPaise: 300_000, verifiedAmountPaise: 300_000 },
      { state: "REVERSED", reportedAmountPaise: 200_000, verifiedAmountPaise: 200_000 },
    ]);
    expect(reversed.verifiedTotalPaise).toBe(300_000);
    expect(reversed.reversedCount).toBe(1);
    expect(reversed.advanceMet).toBe(false);
    expect(reversed.eligibleForDocumentRelease).toBe(false);
  });

  it("enforces valid manual verification and reversal state transitions", () => {
    expect(canAdminVerifyEvidence("SUBMITTED")).toBe(true);
    expect(canAdminVerifyEvidence("UNDER_REVIEW")).toBe(true);
    expect(canAdminVerifyEvidence("VERIFIED")).toBe(false);
    expect(canAdminVerifyEvidence("REJECTED")).toBe(false);
    expect(canAdminVerifyEvidence("REVERSED")).toBe(false);

    expect(canAdminReverseEvidence("VERIFIED")).toBe(true);
    expect(canAdminReverseEvidence("SUBMITTED")).toBe(false);
    expect(canAdminReverseEvidence("REVERSED")).toBe(false);
  });
});

describe("Phase 5 — Private upload validation (MIME + magic bytes + size)", () => {
  it("accepts valid PNG and PDF buffers and rejects spoofed or oversized files", () => {
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const validPdf = Buffer.from("%PDF-1.7\n1 0 obj\n<<>>\nendobj\n", "ascii");
    const spoofedHtmlAsPng = Buffer.from("<html><script>alert(1)</script></html>", "utf8");

    expect(validatePrivateAssetBuffer(validPng, "image/png")).toMatchObject({
      ok: true,
      extension: "png",
    });
    expect(validatePrivateAssetBuffer(validPdf, "application/pdf")).toMatchObject({
      ok: true,
      extension: "pdf",
    });

    expect(validatePrivateAssetBuffer(spoofedHtmlAsPng, "image/png").ok).toBe(false);
    expect(validatePrivateAssetBuffer(validPng, "text/html").ok).toBe(false);
    expect(validatePrivateAssetBuffer(Buffer.alloc(0), "image/png").ok).toBe(false);
    expect(
      validatePrivateAssetBuffer(Buffer.alloc(MAX_PRIVATE_ASSET_BYTES + 1), "image/png").ok
    ).toBe(false);
  });
});
