export type OnboardingLocale = "en" | "te";

export interface LocalizedText {
  en: string;
  te: string;
}

export function pickOnboardingText(
  text: LocalizedText | undefined | null,
  locale: OnboardingLocale,
  fallback = ""
): string {
  if (!text) return fallback;
  if (locale === "te" && text.te && text.te.trim().length > 0) {
    return text.te;
  }
  return text.en || fallback;
}

// ── Separate State Dimensions (SRS §5.2) ────────────────────────────────────

export const REQUEST_WORKFLOW_STATES = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "ACCEPTED",
  "REJECTED",
  "CANCELLED",
] as const;
export type RequestWorkflowState = (typeof REQUEST_WORKFLOW_STATES)[number];

export const DISCLOSURE_STATES = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "REVOKED",
] as const;
export type DisclosureState = (typeof DISCLOSURE_STATES)[number];

export const QUOTE_VERSION_STATES = [
  "DRAFT",
  "ISSUED",
  "ACCEPTED",
  "EXPIRED",
  "SUPERSEDED",
  "VOID",
] as const;
export type QuoteVersionState = (typeof QUOTE_VERSION_STATES)[number];

export const COUPON_REDEMPTION_STATES = [
  "RESERVED",
  "CONSUMED",
  "RELEASED",
  "VOID",
] as const;
export type CouponRedemptionState = (typeof COUPON_REDEMPTION_STATES)[number];

export const PAYMENT_EVIDENCE_STATES = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "VERIFIED",
  "REJECTED",
  "VOID",
  "REVERSED",
] as const;
export type PaymentEvidenceState = (typeof PAYMENT_EVIDENCE_STATES)[number];

export const DOCUMENT_VERSION_STATES = [
  "DRAFT",
  "PUBLISHED",
  "REVISION_REQUESTED",
  "APPROVED",
  "SUPERSEDED",
  "VOID",
] as const;
export type DocumentVersionState = (typeof DOCUMENT_VERSION_STATES)[number];

export const ACTIVATION_STATES = [
  "NOT_READY",
  "READY",
  "ACTIVE",
  "BLOCKED",
] as const;
export type ActivationState = (typeof ACTIVATION_STATES)[number];

export const DEV_PROJECT_STATES = [
  "PLANNED",
  "ACTIVE",
  "ON_HOLD",
  "COMPLETED",
  "CANCELLED",
] as const;
export type DevProjectState = (typeof DEV_PROJECT_STATES)[number];

export const CONFIG_LIFECYCLE_STATES = [
  "DRAFT",
  "PUBLISHED",
  "ARCHIVED",
] as const;
export type ConfigLifecycleState = (typeof CONFIG_LIFECYCLE_STATES)[number];

// ── Stable API Error Codes (SRS §10.2) ──────────────────────────────────────

export const ONBOARDING_ERROR_CODES = {
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  RATE_LIMITED: "RATE_LIMITED",
  DRAFT_STALE: "DRAFT_STALE",
  DRAFT_ALREADY_SUBMITTED: "DRAFT_ALREADY_SUBMITTED",
  DRAFT_ALREADY_CLAIMED: "DRAFT_ALREADY_CLAIMED",
  INVALID_RULE: "INVALID_RULE",
  CYCLIC_DEPENDENCY: "CYCLIC_DEPENDENCY",
  CONFLICTING_FEATURES: "CONFLICTING_FEATURES",
  UNPRICED_FEATURE: "UNPRICED_FEATURE",
  COUPON_INVALID: "COUPON_INVALID",
  QUOTE_EXPIRED: "QUOTE_EXPIRED",
  QUOTE_SUPERSEDED: "QUOTE_SUPERSEDED",
  ADVANCE_NOT_VERIFIED: "ADVANCE_NOT_VERIFIED",
  DOCUMENT_STALE: "DOCUMENT_STALE",
  ALREADY_ACTIVE: "ALREADY_ACTIVE",
  IDEMPOTENCY_CONFLICT: "IDEMPOTENCY_CONFLICT",
  EMAIL_NOT_VERIFIED: "EMAIL_NOT_VERIFIED",
  CONFLICT: "CONFLICT",
  INTERNAL_ERROR: "INTERNAL_ERROR",
} as const;

export type OnboardingErrorCode =
  (typeof ONBOARDING_ERROR_CODES)[keyof typeof ONBOARDING_ERROR_CODES];
