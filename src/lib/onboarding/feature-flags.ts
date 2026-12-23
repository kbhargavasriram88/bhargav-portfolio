/**
 * Feature flag for the Dynamic Client Onboarding v2 flow.
 * Defaults to false so legacy 5-step intake remains active until explicitly enabled.
 */
export function isOnboardingV2EnabledFromEnv(): boolean {
  const raw = process.env.ONBOARDING_V2_ENABLED?.trim().toLowerCase();
  return raw === "true" || raw === "1" || raw === "yes";
}

export const ONBOARDING_DEFAULTS = {
  currency: "INR" as const,
  displayTimezone: "Asia/Kolkata" as const,
  quoteExpiryDays: 14,
  advancePercentage: 50,
  guestDraftTtlHours: 72,
  emailVerificationTtlMinutes: 30,
  idempotencyTtlHours: 24,
  maxCouponsPerRequestDefault: 1,
} as const;
