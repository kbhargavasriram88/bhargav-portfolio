import type { PaymentEvidenceState } from "@/lib/onboarding/types";

/**
 * Normalizes transaction/UTR references by stripping whitespace/separators and uppercasing
 * so duplicate submissions like "UTR 1234-5678" and "utr12345678" are flagged reliably.
 */
export function normalizePaymentReference(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}

export interface PaymentLedgerItem {
  state: PaymentEvidenceState;
  reportedAmountPaise: number;
  verifiedAmountPaise?: number | null;
}

export interface VerifiedAdvanceSummary {
  verifiedTotalPaise: number;
  pendingSubmittedPaise: number;
  rejectedCount: number;
  reversedCount: number;
  advanceDuePaise: number;
  finalDevelopmentTotalPaise: number;
  advanceMet: boolean;
  advanceShortfallPaise: number;
  remainingBalancePaise: number;
  overpaymentPaise: number;
  eligibleForDocumentRelease: boolean;
}

/**
 * Computes authoritative advance payment reconciliation from payment evidence records.
 * STRICT INVARIANT:
 * - Only `state === "VERIFIED"` with positive integer `verifiedAmountPaise` counts toward paid totals.
 * - Unverified (`SUBMITTED`, `UNDER_REVIEW`), `REJECTED`, `VOID`, and `REVERSED` payments NEVER count.
 */
export function computeVerifiedAdvanceSummary(
  advanceDuePaise: number,
  finalDevelopmentTotalPaise: number,
  payments: PaymentLedgerItem[]
): VerifiedAdvanceSummary {
  let verifiedTotalPaise = 0;
  let pendingSubmittedPaise = 0;
  let rejectedCount = 0;
  let reversedCount = 0;

  for (const p of payments) {
    if (
      p.state === "VERIFIED" &&
      typeof p.verifiedAmountPaise === "number" &&
      Number.isInteger(p.verifiedAmountPaise) &&
      p.verifiedAmountPaise > 0
    ) {
      verifiedTotalPaise += p.verifiedAmountPaise;
    } else if (p.state === "SUBMITTED" || p.state === "UNDER_REVIEW") {
      pendingSubmittedPaise += Math.max(0, p.reportedAmountPaise || 0);
    } else if (p.state === "REJECTED") {
      rejectedCount += 1;
    } else if (p.state === "REVERSED") {
      reversedCount += 1;
    }
  }

  const advanceMet = verifiedTotalPaise >= advanceDuePaise;
  const advanceShortfallPaise = Math.max(0, advanceDuePaise - verifiedTotalPaise);
  const remainingBalancePaise = Math.max(
    0,
    finalDevelopmentTotalPaise - verifiedTotalPaise
  );
  const overpaymentPaise = Math.max(
    0,
    verifiedTotalPaise - finalDevelopmentTotalPaise
  );

  return {
    verifiedTotalPaise,
    pendingSubmittedPaise,
    rejectedCount,
    reversedCount,
    advanceDuePaise,
    finalDevelopmentTotalPaise,
    advanceMet,
    advanceShortfallPaise,
    remainingBalancePaise,
    overpaymentPaise,
    eligibleForDocumentRelease: advanceMet,
  };
}

export function canAdminVerifyEvidence(state: PaymentEvidenceState): boolean {
  return state === "SUBMITTED" || state === "UNDER_REVIEW";
}

export function canAdminReverseEvidence(state: PaymentEvidenceState): boolean {
  return state === "VERIFIED";
}

export function serializePaymentConfig(cfg: {
  _id: unknown;
  versionNumber: number;
  payeeLabel: string;
  upiHandleOrAccountLabel: string;
  instructionsEn: string;
  instructionsTe?: string;
  qrAssetId?: unknown;
  qrEnabled?: boolean;
  requireAcceptedQuotation?: boolean;
  qrUpdatedAt?: Date | string | null;
  isPlaceholderTestConfig?: boolean;
  enabled: boolean;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}) {
  const qrAssetIdStr = cfg.qrAssetId ? String(cfg.qrAssetId) : null;
  const rawUpdated = cfg.qrUpdatedAt || cfg.updatedAt || cfg.createdAt;
  const ts = rawUpdated ? new Date(rawUpdated).getTime() : Date.now();
  return {
    _id: String(cfg._id),
    versionNumber: cfg.versionNumber,
    payeeLabel: cfg.payeeLabel,
    upiHandleOrAccountLabel: cfg.upiHandleOrAccountLabel,
    instructionsEn: cfg.instructionsEn,
    instructionsTe: cfg.instructionsTe || "",
    qrAssetId: qrAssetIdStr,
    qrImageUrl: qrAssetIdStr
      ? `/api/onboarding/assets/${qrAssetIdStr}?v=${Number.isFinite(ts) ? ts : Date.now()}`
      : null,
    qrEnabled: cfg.qrEnabled !== false,
    requireAcceptedQuotation: Boolean(cfg.requireAcceptedQuotation),
    qrUpdatedAt: cfg.qrUpdatedAt ? new Date(cfg.qrUpdatedAt).toISOString() : null,
    isPlaceholderTestConfig: Boolean(cfg.isPlaceholderTestConfig),
    enabled: Boolean(cfg.enabled),
    createdAt: cfg.createdAt ? new Date(cfg.createdAt).toISOString() : null,
    updatedAt: cfg.updatedAt ? new Date(cfg.updatedAt).toISOString() : null,
  };
}
