import type { PricingCalculationResult } from "@/lib/onboarding/pricing-engine";
import type { DisclosureState } from "@/lib/onboarding/types";

export type PricingVisibilityAudience =
  | "ADMIN"
  | "APPROVED_CLIENT"
  | "REDACTED_CLIENT"
  | "PUBLIC";

export interface RedactedQuoteDTO {
  visibilityMode: "ITEMIZED" | "CATEGORY_SUMMARY_ONLY";
  disclosureState: DisclosureState | "NOT_REQUESTED";
  currency: "INR";
  categoryTotalsPaise: Record<string, number>;
  oneTimeSubtotalPaise: number;
  couponDiscountTotalPaise: number;
  manualDiscountPaise: number;
  finalDevelopmentTotalPaise: number;
  advancePercentage: number;
  advanceDuePaise: number;
  remainingBalancePaise: number;
  recurringTotals: PricingCalculationResult["recurringTotals"];
  passThroughTotalPaise: number;
  requiresCustomQuote: boolean;
  customQuoteReasons: string[];
  selectedFeatures: Array<{
    featureKey: string;
    name: { en: string; te: string };
    category: string;
    quantity: number;
    tierKey: string | null;
    addedAsDependency: boolean;
    requiresCustomQuote: boolean;
  }>;
  /** Present ONLY when visibilityMode === "ITEMIZED" (ADMIN or APPROVED_CLIENT) */
  itemizedLines?: Array<{
    featureKey: string;
    name: { en: string; te: string };
    category: string;
    billingGroup: string;
    quantity: number;
    tierKey: string | null;
    unitAmountPaise: number | null;
    lineTotalPaise: number | null;
    recurringPeriod: string;
    includedInBase: boolean;
    requiresCustomQuote: boolean;
    /** Present ONLY for ADMIN */
    ruleId?: string | null;
    ruleVersion?: number | null;
  }>;
  appliedCoupons: Array<{
    code: string;
    discountPaise: number;
  }>;
}

/**
 * Resolves the exact pricing visibility audience based on server-verified actor + disclosure record.
 * Never trusts client-supplied flags.
 */
export function resolvePricingAudience(params: {
  actorRole: "admin" | "development_client" | "guest";
  actorClientId?: string | null;
  requestClientId?: string | null;
  disclosureState?: DisclosureState | null;
}): PricingVisibilityAudience {
  if (params.actorRole === "admin") return "ADMIN";
  if (params.actorRole !== "development_client") return "PUBLIC";
  if (
    !params.actorClientId ||
    !params.requestClientId ||
    params.actorClientId !== params.requestClientId
  ) {
    return "PUBLIC";
  }
  if (params.disclosureState === "APPROVED") {
    return "APPROVED_CLIENT";
  }
  return "REDACTED_CLIENT";
}

/**
 * Strictly serializes a quote calculation for the resolved audience.
 * Guarantees zero line-item price, unit price, or rule ID leakage for unapproved/revoked/public audiences.
 */
export function serializePricingForAudience(
  calc: PricingCalculationResult,
  audience: PricingVisibilityAudience,
  disclosureState: DisclosureState | "NOT_REQUESTED" = "NOT_REQUESTED"
): RedactedQuoteDTO {
  const isItemized = audience === "ADMIN" || audience === "APPROVED_CLIENT";

  const base: RedactedQuoteDTO = {
    visibilityMode: isItemized ? "ITEMIZED" : "CATEGORY_SUMMARY_ONLY",
    disclosureState,
    currency: "INR",
    categoryTotalsPaise: { ...calc.categoryTotalsPaise },
    oneTimeSubtotalPaise: calc.oneTimeSubtotalPaise,
    couponDiscountTotalPaise: calc.couponDiscountTotalPaise,
    manualDiscountPaise: calc.manualDiscountPaise,
    finalDevelopmentTotalPaise: calc.finalDevelopmentTotalPaise,
    advancePercentage: calc.advancePercentage,
    advanceDuePaise: calc.advanceDuePaise,
    remainingBalancePaise: calc.remainingBalancePaise,
    recurringTotals: calc.recurringTotals.map((r) => ({ ...r })),
    passThroughTotalPaise: calc.passThroughTotalPaise,
    requiresCustomQuote: calc.requiresCustomQuote,
    customQuoteReasons: [...calc.customQuoteReasons],
    selectedFeatures: calc.lines.map((l) => ({
      featureKey: l.featureKey,
      name: l.name,
      category: l.category,
      quantity: l.quantity,
      tierKey: l.tierKey,
      addedAsDependency: l.addedAsDependency,
      requiresCustomQuote: l.requiresCustomQuote,
    })),
    appliedCoupons: calc.couponAllocations.map((c) => ({
      code: c.code,
      discountPaise: c.discountPaise,
    })),
  };

  if (isItemized) {
    base.itemizedLines = calc.lines.map((l) => ({
      featureKey: l.featureKey,
      name: l.name,
      category: l.category,
      billingGroup: l.billingGroup,
      quantity: l.quantity,
      tierKey: l.tierKey,
      unitAmountPaise: l.unitAmountPaise,
      lineTotalPaise: l.lineTotalPaise,
      recurringPeriod: l.recurringPeriod,
      includedInBase: l.includedInBase,
      requiresCustomQuote: l.requiresCustomQuote,
      ...(audience === "ADMIN"
        ? { ruleId: l.ruleId, ruleVersion: l.ruleVersion }
        : {}),
    }));
  }

  return base;
}
