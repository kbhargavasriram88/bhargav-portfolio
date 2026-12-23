import { describe, it, expect } from "vitest";
import {
  INITIAL_DRAFT_CATALOG,
  SAMPLE_TEST_PRICING_DRAFTS,
} from "../seed-draft-catalog";
import {
  INITIAL_DRAFT_TAXONOMY,
  SAMPLE_DRAFT_QUESTIONNAIRES,
} from "../seed-draft-taxonomy";
import {
  evaluateQuestionnaire,
  validateQuestionnaireGraph,
} from "../rule-engine";
import {
  calculateQuotationPricing,
  type CatalogFeatureSpec,
  type PricingRuleSpec,
} from "../pricing-engine";
import { serializePricingForAudience } from "../redaction";
import { ONBOARDING_DICTIONARY } from "../../i18n/onboarding";

describe("Gate G6-B Remediation Regression Tests", () => {
  it("starter draft catalog contains 16 reviewable features with valid keys and EN/TE labels", () => {
    expect(INITIAL_DRAFT_CATALOG.length).toBeGreaterThanOrEqual(16);
    const keys = new Set(INITIAL_DRAFT_CATALOG.map((f) => f.key));
    expect(keys.size).toBe(INITIAL_DRAFT_CATALOG.length);
    for (const f of INITIAL_DRAFT_CATALOG) {
      expect(f.name.en.length).toBeGreaterThan(2);
      expect(f.name.te && f.name.te.length > 0).toBe(true);
    }
  });

  it("all 4 SRS sample questionnaires (photography, restaurant, salon, school) pass DAG validation and rule evaluation", () => {
    for (const key of ["photography-studio", "restaurant", "salon", "school-tuition"]) {
      const q = SAMPLE_DRAFT_QUESTIONNAIRES[key];
      expect(q).toBeDefined();
      const graph = validateQuestionnaireGraph(q.sections, q.questions);
      expect(graph.valid).toBe(true);
    }

    // Salon conditional visibility: stylist preference appears only when slot booking is true
    const salon = SAMPLE_DRAFT_QUESTIONNAIRES["salon"];
    const hiddenEval = evaluateQuestionnaire(salon.sections, salon.questions, {
      salon_offerings: ["bridal"],
      salon_slot_booking: false,
    });
    expect(hiddenEval.visibleQuestionKeys).not.toContain("salon_staff_selection");
    expect(hiddenEval.featureRecommendations.recommended).toContain("portfolio_gallery");

    const visibleEval = evaluateQuestionnaire(salon.sections, salon.questions, {
      salon_offerings: ["bridal"],
      salon_slot_booking: true,
    });
    expect(visibleEval.visibleQuestionKeys).toContain("salon_staff_selection");
    expect(visibleEval.featureRecommendations.defaultSelected).toContain("booking_inquiry");

    // Ensure Other category & type exist in taxonomy
    expect(INITIAL_DRAFT_TAXONOMY.some((c) => c.isOther)).toBe(true);
  });

  it("synthetic draft pricing covers all 6 modes, redacts line prices on public preview, and flags CUSTOM items", () => {
    const modes = new Set(SAMPLE_TEST_PRICING_DRAFTS.map((r) => r.mode));
    expect(modes.has("FIXED")).toBe(true);
    expect(modes.has("FREE")).toBe(true);
    expect(modes.has("QUANTITY")).toBe(true);
    expect(modes.has("TIER")).toBe(true);
    expect(modes.has("RECURRING")).toBe(true);
    expect(modes.has("CUSTOM")).toBe(true);

    const catalogSpecs: CatalogFeatureSpec[] = INITIAL_DRAFT_CATALOG.map((f) => ({
      key: f.key,
      name: f.name,
      category: f.category,
      billingGroup: f.billingGroup,
      applicableBusinessTypeKeys: f.applicableBusinessTypeKeys,
      isBase: Boolean(f.isBase),
      isRequired: Boolean(f.isRequired),
      dependencyKeys: f.dependencyKeys || [],
      conflictKeys: f.conflictKeys || [],
    }));

    const ruleSpecs: PricingRuleSpec[] = SAMPLE_TEST_PRICING_DRAFTS.map((r, i) => ({
      id: `rule-${i}`,
      featureKey: r.featureKey,
      mode: r.mode,
      scope: r.scope,
      businessTypeKey: r.businessTypeKey ?? null,
      tierKey: r.tierKey ?? null,
      amountPaise: r.amountPaise,
      recurringPeriod: r.recurringPeriod,
      discountEligible: r.discountEligible,
      includedInBase: r.includedInBase,
      effectiveFrom: new Date(Date.now() - 86400_000),
      effectiveTo: null,
      versionNumber: 1,
    }));

    // Priced path: photography studio
    const priced = calculateQuotationPricing({
      catalog: catalogSpecs,
      pricingRules: ruleSpecs,
      businessTypeKey: "photography-studio",
      categoryKey: "creative-media",
      selections: [
        { featureKey: "base_website" },
        { featureKey: "portfolio_gallery" },
        { featureKey: "booking_inquiry" },
        { featureKey: "additional_pages", quantity: 3 },
      ],
      advancePercentage: 50,
    });
    expect(priced.ok).toBe(true);
    expect(priced.requiresCustomQuote).toBe(false);
    expect(priced.finalDevelopmentTotalPaise).toBeGreaterThan(0);

    // Public redaction MUST strip individual line prices
    const dto = serializePricingForAudience(priced, "PUBLIC", "NOT_REQUESTED");
    expect(dto.visibilityMode).toBe("CATEGORY_SUMMARY_ONLY");
    expect((dto as unknown as Record<string, unknown>).lines).toBeUndefined();

    // Custom quote path: school LMS
    const custom = calculateQuotationPricing({
      catalog: catalogSpecs,
      pricingRules: ruleSpecs,
      businessTypeKey: "school-tuition",
      categoryKey: "education",
      selections: [{ featureKey: "base_website" }, { featureKey: "lms_portal" }],
    });
    expect(custom.ok).toBe(true);
    expect(custom.requiresCustomQuote).toBe(true);
  });

  it("EN and TE onboarding dictionaries have complete key parity", () => {
    expect(Object.keys(ONBOARDING_DICTIONARY.te.actions).sort()).toEqual(
      Object.keys(ONBOARDING_DICTIONARY.en.actions).sort()
    );
    expect(Object.keys(ONBOARDING_DICTIONARY.te.labels).sort()).toEqual(
      Object.keys(ONBOARDING_DICTIONARY.en.labels).sort()
    );
    expect(Object.keys(ONBOARDING_DICTIONARY.te.errors).sort()).toEqual(
      Object.keys(ONBOARDING_DICTIONARY.en.errors).sort()
    );
    expect(ONBOARDING_DICTIONARY.te.steps.length).toBe(7);
    expect(ONBOARDING_DICTIONARY.te.stepHelp.length).toBe(7);
  });

  it("public quote-preview and catalog route handlers export required HTTP methods", async () => {
    const previewMod = await import("@/app/api/onboarding/quote-preview/route");
    const catalogMod = await import("@/app/api/onboarding/catalog/route");
    expect(typeof previewMod.POST).toBe("function");
    expect(typeof catalogMod.GET).toBe("function");
  }, 20_000);
});
