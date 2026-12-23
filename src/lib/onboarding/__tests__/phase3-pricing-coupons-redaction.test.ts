import { describe, it, expect } from "vitest";
import {
  calculateQuotationPricing,
  type CatalogFeatureSpec,
  type CouponSpec,
  type PricingRuleSpec,
} from "@/lib/onboarding/pricing-engine";
import {
  resolvePricingAudience,
  serializePricingForAudience,
} from "@/lib/onboarding/redaction";

const NOW = new Date("2026-12-19T06:00:00Z");

const baseCatalog: CatalogFeatureSpec[] = [
  {
    key: "base_website",
    category: "base",
    billingGroup: "ONE_TIME_DEVELOPMENT",
    name: { en: "Base Website Architecture", te: "బేస్ వెబ్‌సైట్" },
    applicableBusinessTypeKeys: [],
    isBase: true,
    dependencyKeys: [],
    conflictKeys: [],
  },
  {
    key: "extra_page",
    category: "page",
    billingGroup: "ONE_TIME_DEVELOPMENT",
    name: { en: "Additional Page", te: "అదనపు పేజీ" },
    applicableBusinessTypeKeys: [],
    quantityConfig: { enabled: true, min: 1, max: 20, defaultQty: 1 },
    dependencyKeys: [],
    conflictKeys: [],
  },
  {
    key: "booking_engine",
    category: "function",
    billingGroup: "ONE_TIME_DEVELOPMENT",
    name: { en: "Booking Engine", te: "బుకింగ్ ఇంజిన్" },
    applicableBusinessTypeKeys: ["photography-studio", "salon"],
    tiers: [
      { key: "standard", label: { en: "Standard", te: "" } },
      { key: "pro", label: { en: "Pro", te: "" } },
    ],
    dependencyKeys: ["email_notifications"],
    conflictKeys: ["static_brochure_only"],
  },
  {
    key: "static_brochure_only",
    category: "function",
    billingGroup: "ONE_TIME_DEVELOPMENT",
    name: { en: "Static Brochure Only", te: "" },
    applicableBusinessTypeKeys: [],
    dependencyKeys: [],
    conflictKeys: ["booking_engine"],
  },
  {
    key: "email_notifications",
    category: "integration",
    billingGroup: "ONE_TIME_DEVELOPMENT",
    name: { en: "Email Notifications", te: "" },
    applicableBusinessTypeKeys: [],
    dependencyKeys: [],
    conflictKeys: [],
  },
  {
    key: "gallery_portal",
    category: "function",
    billingGroup: "ONE_TIME_DEVELOPMENT",
    name: { en: "Gallery Portal", te: "" },
    applicableBusinessTypeKeys: ["photography-studio"],
    dependencyKeys: ["email_notifications"], // shared dependency with booking_engine
    conflictKeys: [],
  },
  {
    key: "custom_erp_sync",
    category: "integration",
    billingGroup: "ONE_TIME_DEVELOPMENT",
    name: { en: "Custom ERP Sync", te: "" },
    applicableBusinessTypeKeys: [],
    dependencyKeys: [],
    conflictKeys: [],
  },
  {
    key: "annual_hosting",
    category: "infrastructure",
    billingGroup: "RECURRING_INFRASTRUCTURE",
    name: { en: "Annual Cloud Hosting", te: "" },
    applicableBusinessTypeKeys: [],
    dependencyKeys: [],
    conflictKeys: [],
  },
];

const baseRules: PricingRuleSpec[] = [
  {
    id: "rule_base",
    featureKey: "base_website",
    mode: "FIXED",
    scope: "GLOBAL",
    amountPaise: 300_000, // ₹3,000
    recurringPeriod: "NONE",
    discountEligible: true,
    includedInBase: false,
    effectiveFrom: new Date("2026-01-01T00:00:00Z"),
    versionNumber: 1,
  },
  {
    id: "rule_page",
    featureKey: "extra_page",
    mode: "QUANTITY",
    scope: "GLOBAL",
    amountPaise: 50_000, // ₹500 per page
    recurringPeriod: "NONE",
    discountEligible: true,
    includedInBase: false,
    effectiveFrom: new Date("2026-01-01T00:00:00Z"),
    versionNumber: 1,
  },
  {
    id: "rule_booking_global_std",
    featureKey: "booking_engine",
    mode: "TIER",
    scope: "GLOBAL",
    tierKey: "standard",
    amountPaise: 500_000, // ₹5,000
    recurringPeriod: "NONE",
    discountEligible: true,
    includedInBase: false,
    effectiveFrom: new Date("2026-01-01T00:00:00Z"),
    versionNumber: 1,
  },
  {
    id: "rule_booking_studio_pro",
    featureKey: "booking_engine",
    mode: "TIER",
    scope: "BUSINESS_TYPE",
    businessTypeKey: "photography-studio",
    tierKey: "pro",
    amountPaise: 750_000, // ₹7,500
    recurringPeriod: "NONE",
    discountEligible: true,
    includedInBase: false,
    effectiveFrom: new Date("2026-01-01T00:00:00Z"),
    versionNumber: 2,
  },
  {
    id: "rule_email_free",
    featureKey: "email_notifications",
    mode: "FREE",
    scope: "GLOBAL",
    amountPaise: 0,
    recurringPeriod: "NONE",
    discountEligible: false,
    includedInBase: true,
    effectiveFrom: new Date("2026-01-01T00:00:00Z"),
    versionNumber: 1,
  },
  {
    id: "rule_gallery",
    featureKey: "gallery_portal",
    mode: "FIXED",
    scope: "BUSINESS_TYPE",
    businessTypeKey: "photography-studio",
    amountPaise: 200_000, // ₹2,000
    recurringPeriod: "NONE",
    discountEligible: true,
    includedInBase: false,
    effectiveFrom: new Date("2026-01-01T00:00:00Z"),
    versionNumber: 1,
  },
  {
    id: "rule_hosting",
    featureKey: "annual_hosting",
    mode: "RECURRING",
    scope: "GLOBAL",
    amountPaise: 350_000, // ₹3,500 / year
    recurringPeriod: "ANNUAL",
    discountEligible: false,
    includedInBase: false,
    effectiveFrom: new Date("2026-01-01T00:00:00Z"),
    versionNumber: 1,
  },
];

describe("Phase 3 — Exact paise pricing, precedence, dependencies & custom quote", () => {
  it("reproduces SRS §7.2 illustrative calculation exactly in integer paise", () => {
    // ₹3,000 base + (4 * ₹500 = ₹2,000 pages) + ₹5,000 booking = ₹10,000 subtotal
    // ₹1,000 coupon -> ₹9,000 final dev; 50% advance ₹4,500; remaining ₹4,500; ₹3,500/yr hosting separate
    const coupon: CouponSpec = {
      id: "cpn_1",
      code: "TEST1000",
      discountType: "FIXED_PAISE",
      value: 100_000,
      validFrom: new Date("2026-01-01T00:00:00Z"),
      validTo: new Date("2027-01-01T00:00:00Z"),
      minEligibleSubtotalPaise: 500_000,
      maxDiscountPaise: null,
      globalUsageLimit: 10,
      currentUsageCount: 2,
      perClientUsageLimit: 1,
      clientPriorUsageCount: 0,
      eligibleCategoryKeys: [],
      eligibleBusinessTypeKeys: [],
      eligibleClientIds: [],
      stackable: false,
      stackGroup: "DEFAULT",
      stackPriority: 10,
      status: "PUBLISHED",
    };

    const res = calculateQuotationPricing({
      catalog: baseCatalog,
      pricingRules: baseRules,
      businessTypeKey: "photography-studio",
      categoryKey: "creative-media",
      clientId: "client_1",
      selections: [
        { featureKey: "extra_page", quantity: 4 },
        { featureKey: "booking_engine", tierKey: "standard" },
        { featureKey: "annual_hosting" },
      ],
      coupons: [coupon],
      asOf: NOW,
    });

    expect(res.ok).toBe(true);
    expect(res.requiresCustomQuote).toBe(false);
    expect(res.oneTimeSubtotalPaise).toBe(1_000_000);
    expect(res.couponDiscountTotalPaise).toBe(100_000);
    expect(res.finalDevelopmentTotalPaise).toBe(900_000);
    expect(res.advanceDuePaise).toBe(450_000);
    expect(res.remainingBalancePaise).toBe(450_000);
    expect(res.categoryTotalsPaise).toEqual({
      base: 300_000,
      page: 200_000,
      function: 500_000,
      integration: 0,
    });
    expect(res.recurringTotals).toEqual([
      {
        billingGroup: "RECURRING_INFRASTRUCTURE",
        period: "ANNUAL",
        totalPaise: 350_000,
      },
    ]);
  });

  it("deduplicates shared dependencies and flags missing price as custom quote (never zero)", () => {
    const res = calculateQuotationPricing({
      catalog: baseCatalog,
      pricingRules: baseRules,
      businessTypeKey: "photography-studio",
      categoryKey: "creative-media",
      selections: [
        { featureKey: "booking_engine", tierKey: "pro" },
        { featureKey: "gallery_portal" },
        { featureKey: "custom_erp_sync" }, // no pricing rule -> MUST require custom quote
      ],
      asOf: NOW,
    });

    expect(res.ok).toBe(true);
    expect(res.requiresCustomQuote).toBe(true);
    expect(res.customQuoteReasons.length).toBe(1);
    const depLines = res.lines.filter((l) => l.featureKey === "email_notifications");
    expect(depLines).toHaveLength(1);
    expect(depLines[0].addedAsDependency).toBe(true);
    const customLine = res.lines.find((l) => l.featureKey === "custom_erp_sync");
    expect(customLine?.lineTotalPaise).toBeNull();
    expect(customLine?.requiresCustomQuote).toBe(true);
    // Business-type + tier override applied for booking_engine pro (₹7,500)
    const bookingLine = res.lines.find((l) => l.featureKey === "booking_engine");
    expect(bookingLine?.lineTotalPaise).toBe(750_000);
  });

  it("rejects conflicting features, cyclic dependencies, and ambiguous pricing rules", () => {
    const conflict = calculateQuotationPricing({
      catalog: baseCatalog,
      pricingRules: baseRules,
      businessTypeKey: "photography-studio",
      categoryKey: "creative-media",
      selections: [
        { featureKey: "booking_engine", tierKey: "standard" },
        { featureKey: "static_brochure_only" },
      ],
      asOf: NOW,
    });
    expect(conflict.ok).toBe(false);
    expect(conflict.errorCode).toBe("CONFLICTING_FEATURES");

    const cyclicCatalog: CatalogFeatureSpec[] = [
      {
        key: "a",
        category: "function",
        billingGroup: "ONE_TIME_DEVELOPMENT",
        name: { en: "A", te: "" },
        applicableBusinessTypeKeys: [],
        dependencyKeys: ["b"],
        conflictKeys: [],
      },
      {
        key: "b",
        category: "function",
        billingGroup: "ONE_TIME_DEVELOPMENT",
        name: { en: "B", te: "" },
        applicableBusinessTypeKeys: [],
        dependencyKeys: ["a"],
        conflictKeys: [],
      },
    ];
    const cycleRes = calculateQuotationPricing({
      catalog: cyclicCatalog,
      pricingRules: [],
      businessTypeKey: "custom",
      categoryKey: "other",
      selections: [{ featureKey: "a" }],
      asOf: NOW,
    });
    expect(cycleRes.ok).toBe(false);
    expect(cycleRes.errorCode).toBe("CYCLIC_DEPENDENCY");

    const duplicateRules: PricingRuleSpec[] = [
      ...baseRules,
      { ...baseRules[0], id: "rule_base_duplicate" },
    ];
    const ambigRes = calculateQuotationPricing({
      catalog: baseCatalog,
      pricingRules: duplicateRules,
      businessTypeKey: "photography-studio",
      categoryKey: "creative-media",
      selections: [],
      asOf: NOW,
    });
    expect(ambigRes.ok).toBe(false);
    expect(ambigRes.errorCode).toBe("AMBIGUOUS_PRICE_RULE");
  });
});

describe("Phase 3 — Coupon caps, restrictions, stacking & manual discounts", () => {
  it("enforces percentage cap, expiry, usage limits, and never allows negative totals", () => {
    const pctCoupon: CouponSpec = {
      id: "cpn_pct",
      code: "PCT50CAP",
      discountType: "PERCENTAGE",
      value: 50,
      validFrom: new Date("2026-01-01T00:00:00Z"),
      validTo: new Date("2027-01-01T00:00:00Z"),
      minEligibleSubtotalPaise: 0,
      maxDiscountPaise: 100_000, // capped at ₹1,000
      globalUsageLimit: 5,
      currentUsageCount: 0,
      perClientUsageLimit: 1,
      clientPriorUsageCount: 0,
      eligibleCategoryKeys: [],
      eligibleBusinessTypeKeys: [],
      eligibleClientIds: [],
      stackable: false,
      stackGroup: "DEFAULT",
      stackPriority: 10,
      status: "PUBLISHED",
    };

    const res = calculateQuotationPricing({
      catalog: baseCatalog,
      pricingRules: baseRules,
      businessTypeKey: "photography-studio",
      categoryKey: "creative-media",
      selections: [], // base_website ₹3,000
      coupons: [pctCoupon],
      manualDiscount: {
        amountPaise: 999_999, // larger than remaining total -> clamped to 0 final
        reason: "Approved goodwill adjustment",
        appliedByAdminId: "admin_1",
      },
      asOf: NOW,
    });

    expect(res.ok).toBe(true);
    expect(res.couponDiscountTotalPaise).toBe(100_000); // 50% of 300k = 150k, capped at 100k
    expect(res.manualDiscountPaise).toBe(200_000); // clamped to remaining 200k
    expect(res.finalDevelopmentTotalPaise).toBe(0);

    // Expired coupon rejected
    const expired = calculateQuotationPricing({
      catalog: baseCatalog,
      pricingRules: baseRules,
      businessTypeKey: "photography-studio",
      categoryKey: "creative-media",
      selections: [],
      coupons: [{ ...pctCoupon, validTo: new Date("2026-06-01T00:00:00Z") }],
      asOf: NOW,
    });
    expect(expired.ok).toBe(false);
    expect(expired.errorCode).toBe("COUPON_INVALID");

    // Exhausted per-client limit rejected
    const exhausted = calculateQuotationPricing({
      catalog: baseCatalog,
      pricingRules: baseRules,
      businessTypeKey: "photography-studio",
      categoryKey: "creative-media",
      selections: [],
      coupons: [{ ...pctCoupon, clientPriorUsageCount: 1 }],
      asOf: NOW,
    });
    expect(exhausted.ok).toBe(false);
    expect(exhausted.errorCode).toBe("COUPON_INVALID");
  });
});

describe("Phase 3 — Server-side pricing disclosure & redaction security", () => {
  const calc = calculateQuotationPricing({
    catalog: baseCatalog,
    pricingRules: baseRules,
    businessTypeKey: "photography-studio",
    categoryKey: "creative-media",
    selections: [
      { featureKey: "extra_page", quantity: 2 },
      { featureKey: "booking_engine", tierKey: "standard" },
    ],
    asOf: NOW,
  });

  it("strips all line-item prices, unit amounts, and rule IDs for unapproved, revoked, guest, and unrelated clients", () => {
    const blockedAudiences = [
      resolvePricingAudience({ actorRole: "guest", requestClientId: "c1", disclosureState: "APPROVED" }),
      resolvePricingAudience({ actorRole: "development_client", actorClientId: "c2", requestClientId: "c1", disclosureState: "APPROVED" }),
      resolvePricingAudience({ actorRole: "development_client", actorClientId: "c1", requestClientId: "c1", disclosureState: "PENDING" }),
      resolvePricingAudience({ actorRole: "development_client", actorClientId: "c1", requestClientId: "c1", disclosureState: "REJECTED" }),
      resolvePricingAudience({ actorRole: "development_client", actorClientId: "c1", requestClientId: "c1", disclosureState: "REVOKED" }),
      resolvePricingAudience({ actorRole: "development_client", actorClientId: "c1", requestClientId: "c1", disclosureState: null }),
    ];

    for (const audience of blockedAudiences) {
      expect(audience === "PUBLIC" || audience === "REDACTED_CLIENT").toBe(true);
      const dto = serializePricingForAudience(calc, audience, "REVOKED");
      expect(dto.visibilityMode).toBe("CATEGORY_SUMMARY_ONLY");
      expect(dto.itemizedLines).toBeUndefined();
      const rawJson = JSON.stringify(dto);
      expect(rawJson).not.toContain("unitAmountPaise");
      expect(rawJson).not.toContain("lineTotalPaise");
      expect(rawJson).not.toContain("rule_base");
      expect(rawJson).not.toContain("rule_booking_global_std");
    }
  });

  it("grants itemized lines (without internal rule IDs) to approved owner and full details to admin", () => {
    const approvedAudience = resolvePricingAudience({
      actorRole: "development_client",
      actorClientId: "c1",
      requestClientId: "c1",
      disclosureState: "APPROVED",
    });
    expect(approvedAudience).toBe("APPROVED_CLIENT");
    const clientDto = serializePricingForAudience(calc, approvedAudience, "APPROVED");
    expect(clientDto.visibilityMode).toBe("ITEMIZED");
    expect(clientDto.itemizedLines?.length).toBeGreaterThan(0);
    expect(JSON.stringify(clientDto)).not.toContain("rule_base");

    const adminAudience = resolvePricingAudience({
      actorRole: "admin",
      requestClientId: "c1",
      disclosureState: null,
    });
    expect(adminAudience).toBe("ADMIN");
    const adminDto = serializePricingForAudience(calc, adminAudience, "NOT_REQUESTED");
    expect(adminDto.visibilityMode).toBe("ITEMIZED");
    expect(adminDto.itemizedLines?.some((l) => l.ruleId === "rule_base")).toBe(true);
  });
});
