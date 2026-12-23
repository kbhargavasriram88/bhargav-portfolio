import type {
  BillingGroup,
  FeatureCategory,
  PricingMode,
  RecurringPeriod,
} from "@/models/onboarding/commercial";
import type { LocalizedText } from "@/lib/onboarding/types";

// ── Pure Domain Types (DB-independent, 100% deterministic) ──────────────────

export interface CatalogFeatureSpec {
  key: string;
  category: FeatureCategory;
  billingGroup: BillingGroup;
  name: LocalizedText;
  applicableBusinessTypeKeys: string[];
  isBase?: boolean;
  isRequired?: boolean;
  quantityConfig?: {
    enabled: boolean;
    min: number;
    max: number;
    defaultQty: number;
  };
  tiers?: Array<{ key: string; label: LocalizedText }>;
  dependencyKeys: string[];
  conflictKeys: string[];
}

export interface PricingRuleSpec {
  id: string;
  featureKey: string;
  mode: PricingMode;
  scope: "GLOBAL" | "BUSINESS_TYPE";
  businessTypeKey?: string | null;
  tierKey?: string | null;
  amountPaise: number | null;
  recurringPeriod: RecurringPeriod;
  discountEligible: boolean;
  includedInBase: boolean;
  effectiveFrom: Date;
  effectiveTo?: Date | null;
  versionNumber: number;
}

export interface ManualLineOverride {
  featureKey: string;
  amountPaise: number; // Integer paise
  reason: string;
}

export interface SelectedFeatureInput {
  featureKey: string;
  quantity?: number;
  tierKey?: string;
}

export interface CouponSpec {
  id: string;
  code: string;
  discountType: "FIXED_PAISE" | "PERCENTAGE";
  value: number;
  validFrom: Date;
  validTo?: Date | null;
  minEligibleSubtotalPaise: number;
  maxDiscountPaise?: number | null;
  globalUsageLimit?: number | null;
  currentUsageCount: number;
  perClientUsageLimit: number;
  clientPriorUsageCount: number;
  eligibleCategoryKeys: string[];
  eligibleBusinessTypeKeys: string[];
  eligibleClientIds: string[];
  stackable: boolean;
  stackGroup: string;
  stackPriority: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
}

export interface ManualDiscountInput {
  amountPaise: number;
  reason: string;
  appliedByAdminId: string;
}

export interface ResolvedSelectionItem {
  feature: CatalogFeatureSpec;
  quantity: number;
  tierKey: string | null;
  addedAsDependency: boolean;
}

export interface PricedLineSnapshot {
  featureKey: string;
  name: LocalizedText;
  category: FeatureCategory;
  billingGroup: BillingGroup;
  quantity: number;
  tierKey: string | null;
  addedAsDependency: boolean;
  pricingMode: PricingMode | "MANUAL_OVERRIDE";
  unitAmountPaise: number | null;
  lineTotalPaise: number | null;
  recurringPeriod: RecurringPeriod;
  discountEligible: boolean;
  includedInBase: boolean;
  ruleId: string | null;
  ruleVersion: number | null;
  requiresCustomQuote: boolean;
  customReason?: string;
}

export interface AppliedCouponAllocation {
  couponId: string;
  code: string;
  discountType: "FIXED_PAISE" | "PERCENTAGE";
  value: number;
  discountPaise: number;
}

export interface PricingCalculationResult {
  ok: boolean;
  errorCode?:
    | "UNKNOWN_FEATURE"
    | "INAPPLICABLE_FEATURE"
    | "INVALID_QUANTITY"
    | "INVALID_TIER"
    | "CYCLIC_DEPENDENCY"
    | "CONFLICTING_FEATURES"
    | "AMBIGUOUS_PRICE_RULE"
    | "COUPON_INVALID"
    | "INVALID_MANUAL_DISCOUNT";
  errorMessage?: string;
  lines: PricedLineSnapshot[];
  categoryTotalsPaise: Record<string, number>;
  oneTimeSubtotalPaise: number;
  eligibleForDiscountPaise: number;
  couponAllocations: AppliedCouponAllocation[];
  couponDiscountTotalPaise: number;
  manualDiscountPaise: number;
  manualDiscountReason?: string;
  finalDevelopmentTotalPaise: number;
  advancePercentage: number;
  advanceDuePaise: number;
  remainingBalancePaise: number;
  recurringTotals: Array<{
    billingGroup: BillingGroup;
    period: RecurringPeriod;
    totalPaise: number;
  }>;
  passThroughTotalPaise: number;
  requiresCustomQuote: boolean;
  customQuoteReasons: string[];
}

// ── 1. Dependency & Conflict Resolution ─────────────────────────────────────

export function resolveCatalogSelection(
  catalog: CatalogFeatureSpec[],
  businessTypeKey: string,
  selections: SelectedFeatureInput[]
): {
  ok: boolean;
  errorCode?: PricingCalculationResult["errorCode"];
  errorMessage?: string;
  items: ResolvedSelectionItem[];
} {
  const byKey = new Map(catalog.map((f) => [f.key, f]));
  const selectedMap = new Map<
    string,
    { quantity: number; tierKey: string | null; addedAsDependency: boolean }
  >();

  // Always include base/required features applicable to this business type
  for (const f of catalog) {
    const applicable =
      f.applicableBusinessTypeKeys.length === 0 ||
      f.applicableBusinessTypeKeys.includes(businessTypeKey);
    if (applicable && (f.isBase || f.isRequired)) {
      selectedMap.set(f.key, {
        quantity: f.quantityConfig?.enabled ? f.quantityConfig.defaultQty || 1 : 1,
        tierKey: f.tiers && f.tiers.length > 0 ? f.tiers[0].key : null,
        addedAsDependency: false,
      });
    }
  }

  for (const sel of selections) {
    const feature = byKey.get(sel.featureKey);
    if (!feature) {
      return {
        ok: false,
        errorCode: "UNKNOWN_FEATURE",
        errorMessage: `Feature '${sel.featureKey}' does not exist in published catalog.`,
        items: [],
      };
    }

    if (
      feature.applicableBusinessTypeKeys.length > 0 &&
      !feature.applicableBusinessTypeKeys.includes(businessTypeKey)
    ) {
      return {
        ok: false,
        errorCode: "INAPPLICABLE_FEATURE",
        errorMessage: `Feature '${sel.featureKey}' is not applicable to business type '${businessTypeKey}'.`,
        items: [],
      };
    }

    const qty = sel.quantity ?? (feature.quantityConfig?.defaultQty || 1);
    if (feature.quantityConfig?.enabled) {
      if (
        !Number.isInteger(qty) ||
        qty < feature.quantityConfig.min ||
        qty > feature.quantityConfig.max
      ) {
        return {
          ok: false,
          errorCode: "INVALID_QUANTITY",
          errorMessage: `Quantity for '${sel.featureKey}' must be an integer between ${feature.quantityConfig.min} and ${feature.quantityConfig.max}.`,
          items: [],
        };
      }
    }

    let tierKey: string | null = sel.tierKey?.trim() || null;
    if (feature.tiers && feature.tiers.length > 0) {
      const validTiers = new Set(feature.tiers.map((t) => t.key));
      if (!tierKey) {
        tierKey = feature.tiers[0].key;
      } else if (!validTiers.has(tierKey)) {
        return {
          ok: false,
          errorCode: "INVALID_TIER",
          errorMessage: `Invalid tier '${tierKey}' for feature '${sel.featureKey}'.`,
          items: [],
        };
      }
    }

    selectedMap.set(sel.featureKey, {
      quantity: feature.quantityConfig?.enabled ? qty : 1,
      tierKey,
      addedAsDependency: false,
    });
  }

  // Transitive dependency closure with cycle detection (3-color DFS)
  const visiting = new Set<string>();
  const visited = new Set<string>();

  const dfsDeps = (key: string): string | null => {
    if (visiting.has(key)) return `Cyclic feature dependency detected at '${key}'.`;
    if (visited.has(key)) return null;
    visiting.add(key);

    const feat = byKey.get(key);
    if (feat) {
      for (const depKey of feat.dependencyKeys || []) {
        const depFeat = byKey.get(depKey);
        if (!depFeat) {
          return `Missing dependency feature '${depKey}' required by '${key}'.`;
        }
        if (!selectedMap.has(depKey)) {
          selectedMap.set(depKey, {
            quantity: depFeat.quantityConfig?.enabled
              ? depFeat.quantityConfig.defaultQty || 1
              : 1,
            tierKey: depFeat.tiers && depFeat.tiers.length > 0 ? depFeat.tiers[0].key : null,
            addedAsDependency: true,
          });
        }
        const err = dfsDeps(depKey);
        if (err) return err;
      }
    }

    visiting.delete(key);
    visited.add(key);
    return null;
  };

  for (const key of [...selectedMap.keys()]) {
    const err = dfsDeps(key);
    if (err) {
      return {
        ok: false,
        errorCode: "CYCLIC_DEPENDENCY",
        errorMessage: err,
        items: [],
      };
    }
  }

  // Conflict check across the full deduplicated set
  const resolvedKeys = new Set(selectedMap.keys());
  for (const key of resolvedKeys) {
    const feat = byKey.get(key)!;
    for (const conflictKey of feat.conflictKeys || []) {
      if (resolvedKeys.has(conflictKey)) {
        return {
          ok: false,
          errorCode: "CONFLICTING_FEATURES",
          errorMessage: `Features '${key}' and '${conflictKey}' conflict and cannot both be selected.`,
          items: [],
        };
      }
    }
  }

  const items: ResolvedSelectionItem[] = [...selectedMap.entries()].map(
    ([key, meta]) => ({
      feature: byKey.get(key)!,
      quantity: meta.quantity,
      tierKey: meta.tierKey,
      addedAsDependency: meta.addedAsDependency,
    })
  );

  return { ok: true, items };
}

// ── 2. Price Rule Precedence Resolver ───────────────────────────────────────

function isRuleEffectiveAt(rule: PricingRuleSpec, at: Date): boolean {
  const t = at.getTime();
  if (rule.effectiveFrom.getTime() > t) return false;
  if (rule.effectiveTo && rule.effectiveTo.getTime() < t) return false;
  return true;
}

export function resolveFeaturePriceRule(
  rules: PricingRuleSpec[],
  featureKey: string,
  businessTypeKey: string,
  tierKey: string | null,
  asOf: Date
): {
  ambiguous: boolean;
  rule: PricingRuleSpec | null;
} {
  const active = rules.filter(
    (r) => r.featureKey === featureKey && isRuleEffectiveAt(r, asOf)
  );

  // Precedence levels (highest to lowest):
  // 1. BUSINESS_TYPE + exact tierKey
  // 2. BUSINESS_TYPE + no tierKey
  // 3. GLOBAL + exact tierKey
  // 4. GLOBAL + no tierKey
  const levels: Array<() => PricingRuleSpec[]> = [
    () =>
      tierKey
        ? active.filter(
            (r) =>
              r.scope === "BUSINESS_TYPE" &&
              r.businessTypeKey === businessTypeKey &&
              r.tierKey === tierKey
          )
        : [],
    () =>
      active.filter(
        (r) =>
          r.scope === "BUSINESS_TYPE" &&
          r.businessTypeKey === businessTypeKey &&
          !r.tierKey
      ),
    () =>
      tierKey
        ? active.filter((r) => r.scope === "GLOBAL" && r.tierKey === tierKey)
        : [],
    () => active.filter((r) => r.scope === "GLOBAL" && !r.tierKey),
  ];

  for (const matcher of levels) {
    const matched = matcher();
    if (matched.length > 1) {
      return { ambiguous: true, rule: null };
    }
    if (matched.length === 1) {
      return { ambiguous: false, rule: matched[0] };
    }
  }

  return { ambiguous: false, rule: null };
}

// ── 3. Full Deterministic Pricing & Coupon Engine (Integer Paise) ───────────

export function calculateQuotationPricing(params: {
  catalog: CatalogFeatureSpec[];
  pricingRules: PricingRuleSpec[];
  businessTypeKey: string;
  categoryKey: string;
  clientId?: string;
  selections: SelectedFeatureInput[];
  manualLineOverrides?: ManualLineOverride[];
  coupons?: CouponSpec[];
  allowCouponStacking?: boolean;
  manualDiscount?: ManualDiscountInput | null;
  advancePercentage?: number;
  asOf?: Date;
}): PricingCalculationResult {
  const asOf = params.asOf || new Date();
  const advancePercentage = params.advancePercentage ?? 50;

  const emptyFailure = (
    errorCode: PricingCalculationResult["errorCode"],
    errorMessage: string
  ): PricingCalculationResult => ({
    ok: false,
    errorCode,
    errorMessage,
    lines: [],
    categoryTotalsPaise: {},
    oneTimeSubtotalPaise: 0,
    eligibleForDiscountPaise: 0,
    couponAllocations: [],
    couponDiscountTotalPaise: 0,
    manualDiscountPaise: 0,
    finalDevelopmentTotalPaise: 0,
    advancePercentage,
    advanceDuePaise: 0,
    remainingBalancePaise: 0,
    recurringTotals: [],
    passThroughTotalPaise: 0,
    requiresCustomQuote: false,
    customQuoteReasons: [],
  });

  const resolved = resolveCatalogSelection(
    params.catalog,
    params.businessTypeKey,
    params.selections
  );
  if (!resolved.ok) {
    return emptyFailure(resolved.errorCode, resolved.errorMessage || "Invalid selection.");
  }

  const overrideMap = new Map(
    (params.manualLineOverrides || []).map((o) => [o.featureKey, o])
  );

  const lines: PricedLineSnapshot[] = [];
  const categoryTotalsPaise: Record<string, number> = {};
  const recurringMap = new Map<string, { billingGroup: BillingGroup; period: RecurringPeriod; totalPaise: number }>();
  let oneTimeSubtotalPaise = 0;
  let eligibleForDiscountPaise = 0;
  let passThroughTotalPaise = 0;
  let requiresCustomQuote = false;
  const customQuoteReasons: string[] = [];

  for (const item of resolved.items) {
    const f = item.feature;
    const manualOverride = overrideMap.get(f.key);

    if (manualOverride) {
      if (!Number.isInteger(manualOverride.amountPaise) || manualOverride.amountPaise < 0) {
        return emptyFailure("INVALID_MANUAL_DISCOUNT", `Invalid manual override for '${f.key}'.`);
      }
      const lineTotal = manualOverride.amountPaise;
      lines.push({
        featureKey: f.key,
        name: f.name,
        category: f.category,
        billingGroup: f.billingGroup,
        quantity: item.quantity,
        tierKey: item.tierKey,
        addedAsDependency: item.addedAsDependency,
        pricingMode: "MANUAL_OVERRIDE",
        unitAmountPaise: lineTotal,
        lineTotalPaise: lineTotal,
        recurringPeriod: "NONE",
        discountEligible: f.billingGroup === "ONE_TIME_DEVELOPMENT",
        includedInBase: false,
        ruleId: null,
        ruleVersion: null,
        requiresCustomQuote: false,
      });

      if (f.billingGroup === "ONE_TIME_DEVELOPMENT") {
        oneTimeSubtotalPaise += lineTotal;
        eligibleForDiscountPaise += lineTotal;
        categoryTotalsPaise[f.category] = (categoryTotalsPaise[f.category] || 0) + lineTotal;
      } else if (f.billingGroup === "PASS_THROUGH") {
        passThroughTotalPaise += lineTotal;
      }
      continue;
    }

    const { ambiguous, rule } = resolveFeaturePriceRule(
      params.pricingRules,
      f.key,
      params.businessTypeKey,
      item.tierKey,
      asOf
    );

    if (ambiguous) {
      return emptyFailure(
        "AMBIGUOUS_PRICE_RULE",
        `Multiple simultaneously effective pricing rules exist for '${f.key}'.`
      );
    }

    // Missing price rule or CUSTOM mode NEVER defaults to 0!
    if (!rule || rule.mode === "CUSTOM" || (rule.mode !== "FREE" && !rule.includedInBase && (rule.amountPaise === null || !Number.isInteger(rule.amountPaise) || rule.amountPaise < 0))) {
      requiresCustomQuote = true;
      const reason = !rule
        ? `No published price rule for '${f.key}'.`
        : `Feature '${f.key}' requires custom quotation.`;
      customQuoteReasons.push(reason);

      lines.push({
        featureKey: f.key,
        name: f.name,
        category: f.category,
        billingGroup: f.billingGroup,
        quantity: item.quantity,
        tierKey: item.tierKey,
        addedAsDependency: item.addedAsDependency,
        pricingMode: rule?.mode || "CUSTOM",
        unitAmountPaise: null,
        lineTotalPaise: null,
        recurringPeriod: rule?.recurringPeriod || "NONE",
        discountEligible: false,
        includedInBase: false,
        ruleId: rule?.id || null,
        ruleVersion: rule?.versionNumber || null,
        requiresCustomQuote: true,
        customReason: reason,
      });
      continue;
    }

    const unitAmount = rule.mode === "FREE" || rule.includedInBase ? 0 : (rule.amountPaise as number);
    const lineTotal =
      rule.mode === "QUANTITY" ? unitAmount * item.quantity : unitAmount;

    lines.push({
      featureKey: f.key,
      name: f.name,
      category: f.category,
      billingGroup: f.billingGroup,
      quantity: item.quantity,
      tierKey: item.tierKey,
      addedAsDependency: item.addedAsDependency,
      pricingMode: rule.mode,
      unitAmountPaise: unitAmount,
      lineTotalPaise: lineTotal,
      recurringPeriod: rule.recurringPeriod,
      discountEligible:
        f.billingGroup === "ONE_TIME_DEVELOPMENT" && rule.discountEligible,
      includedInBase: rule.includedInBase,
      ruleId: rule.id,
      ruleVersion: rule.versionNumber,
      requiresCustomQuote: false,
    });

    if (f.billingGroup === "ONE_TIME_DEVELOPMENT") {
      oneTimeSubtotalPaise += lineTotal;
      if (rule.discountEligible) {
        eligibleForDiscountPaise += lineTotal;
      }
      categoryTotalsPaise[f.category] =
        (categoryTotalsPaise[f.category] || 0) + lineTotal;
    } else if (f.billingGroup === "PASS_THROUGH") {
      passThroughTotalPaise += lineTotal;
    } else {
      const rKey = `${f.billingGroup}:${rule.recurringPeriod}`;
      const prev = recurringMap.get(rKey) || {
        billingGroup: f.billingGroup,
        period: rule.recurringPeriod,
        totalPaise: 0,
      };
      prev.totalPaise += lineTotal;
      recurringMap.set(rKey, prev);
    }
  }

  // ── Coupon Evaluation ─────────────────────────────────────────────────────
  const inputCoupons = params.coupons || [];
  if (inputCoupons.length > 1 && !params.allowCouponStacking) {
    return emptyFailure(
      "COUPON_INVALID",
      "Only one coupon may be applied per request."
    );
  }

  const sortedCoupons = [...inputCoupons].sort(
    (a, b) => a.stackPriority - b.stackPriority
  );
  const usedStackGroups = new Set<string>();
  const couponAllocations: AppliedCouponAllocation[] = [];
  let remainingEligibleForDiscount = eligibleForDiscountPaise;
  let couponDiscountTotalPaise = 0;

  for (const c of sortedCoupons) {
    if (c.status !== "PUBLISHED") {
      return emptyFailure("COUPON_INVALID", `Coupon '${c.code}' is not active.`);
    }
    if (c.validFrom.getTime() > asOf.getTime()) {
      return emptyFailure("COUPON_INVALID", `Coupon '${c.code}' is not yet valid.`);
    }
    if (c.validTo && c.validTo.getTime() < asOf.getTime()) {
      return emptyFailure("COUPON_INVALID", `Coupon '${c.code}' has expired.`);
    }
    if (
      c.globalUsageLimit !== null &&
      c.globalUsageLimit !== undefined &&
      c.currentUsageCount >= c.globalUsageLimit
    ) {
      return emptyFailure("COUPON_INVALID", `Coupon '${c.code}' has reached its usage limit.`);
    }
    if (c.clientPriorUsageCount >= c.perClientUsageLimit) {
      return emptyFailure("COUPON_INVALID", `Coupon '${c.code}' has already been used by this client.`);
    }
    if (eligibleForDiscountPaise < c.minEligibleSubtotalPaise) {
      return emptyFailure(
        "COUPON_INVALID",
        `Coupon '${c.code}' requires a higher eligible development subtotal.`
      );
    }
    if (
      c.eligibleCategoryKeys.length > 0 &&
      !c.eligibleCategoryKeys.includes(params.categoryKey)
    ) {
      return emptyFailure("COUPON_INVALID", `Coupon '${c.code}' is not eligible for this business category.`);
    }
    if (
      c.eligibleBusinessTypeKeys.length > 0 &&
      !c.eligibleBusinessTypeKeys.includes(params.businessTypeKey)
    ) {
      return emptyFailure("COUPON_INVALID", `Coupon '${c.code}' is not eligible for this business type.`);
    }
    if (
      c.eligibleClientIds.length > 0 &&
      (!params.clientId || !c.eligibleClientIds.includes(params.clientId))
    ) {
      // Generic message so we don't leak existence for another client
      return emptyFailure("COUPON_INVALID", `Coupon '${c.code}' is not valid for this request.`);
    }
    if (sortedCoupons.length > 1) {
      if (!c.stackable) {
        return emptyFailure("COUPON_INVALID", `Coupon '${c.code}' cannot be combined with other coupons.`);
      }
      if (usedStackGroups.has(c.stackGroup)) {
        return emptyFailure("COUPON_INVALID", `Coupons in the same stack group cannot be combined.`);
      }
      usedStackGroups.add(c.stackGroup);
    }

    let rawDiscount =
      c.discountType === "FIXED_PAISE"
        ? c.value
        : Math.round((remainingEligibleForDiscount * c.value) / 100);

    if (c.maxDiscountPaise !== null && c.maxDiscountPaise !== undefined) {
      rawDiscount = Math.min(rawDiscount, c.maxDiscountPaise);
    }
    const appliedDiscount = Math.max(
      0,
      Math.min(rawDiscount, remainingEligibleForDiscount)
    );

    remainingEligibleForDiscount -= appliedDiscount;
    couponDiscountTotalPaise += appliedDiscount;

    couponAllocations.push({
      couponId: c.id,
      code: c.code,
      discountType: c.discountType,
      value: c.value,
      discountPaise: appliedDiscount,
    });
  }

  // ── Manual Admin Discount ─────────────────────────────────────────────────
  let manualDiscountPaise = 0;
  let manualDiscountReason: string | undefined;
  if (params.manualDiscount) {
    if (
      !Number.isInteger(params.manualDiscount.amountPaise) ||
      params.manualDiscount.amountPaise < 0 ||
      !params.manualDiscount.reason.trim()
    ) {
      return emptyFailure(
        "INVALID_MANUAL_DISCOUNT",
        "Manual discount requires a non-negative integer paise amount and audit reason."
      );
    }
    const maxManual = Math.max(0, oneTimeSubtotalPaise - couponDiscountTotalPaise);
    manualDiscountPaise = Math.min(params.manualDiscount.amountPaise, maxManual);
    manualDiscountReason = params.manualDiscount.reason.trim();
  }

  const finalDevelopmentTotalPaise = Math.max(
    0,
    oneTimeSubtotalPaise - couponDiscountTotalPaise - manualDiscountPaise
  );

  const advanceDuePaise = Math.round(
    (finalDevelopmentTotalPaise * advancePercentage) / 100
  );
  const remainingBalancePaise = Math.max(
    0,
    finalDevelopmentTotalPaise - advanceDuePaise
  );

  return {
    ok: true,
    lines,
    categoryTotalsPaise,
    oneTimeSubtotalPaise,
    eligibleForDiscountPaise,
    couponAllocations,
    couponDiscountTotalPaise,
    manualDiscountPaise,
    manualDiscountReason,
    finalDevelopmentTotalPaise,
    advancePercentage,
    advanceDuePaise,
    remainingBalancePaise,
    recurringTotals: [...recurringMap.values()],
    passThroughTotalPaise,
    requiresCustomQuote,
    customQuoteReasons,
  };
}
