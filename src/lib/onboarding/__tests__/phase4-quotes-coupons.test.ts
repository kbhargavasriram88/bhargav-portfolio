import { describe, it, expect } from "vitest";
import {
  canAcceptQuoteVersion,
  canDisplayPaymentInstructions,
  isQuoteVersionExpired,
} from "@/lib/onboarding/quote-service";
import {
  calculateQuotationPricing,
  type CatalogFeatureSpec,
  type PricingRuleSpec,
} from "@/lib/onboarding/pricing-engine";
import {
  resolvePricingAudience,
  serializePricingForAudience,
} from "@/lib/onboarding/redaction";

const NOW = new Date("2026-12-19T06:00:00Z");
const FUTURE = new Date("2027-01-02T06:00:00Z");
const PAST = new Date("2026-12-01T06:00:00Z");

describe("Phase 4 — Quote lifecycle, expiry, custom-quote block & payment gate", () => {
  it("expires unaccepted ISSUED quotes past validUntil, but NEVER expires ACCEPTED quotes", () => {
    expect(isQuoteVersionExpired({ state: "ISSUED", validUntil: PAST }, NOW)).toBe(true);
    expect(isQuoteVersionExpired({ state: "ISSUED", validUntil: FUTURE }, NOW)).toBe(false);
    expect(isQuoteVersionExpired({ state: "ACCEPTED", validUntil: PAST }, NOW)).toBe(false);
  });

  it("blocks acceptance for expired, superseded, draft, and custom-quote-pending versions", () => {
    expect(
      canAcceptQuoteVersion(
        { state: "ISSUED", validUntil: FUTURE, requiresCustomQuote: false },
        NOW
      ).allowed
    ).toBe(true);

    expect(
      canAcceptQuoteVersion(
        { state: "ISSUED", validUntil: PAST, requiresCustomQuote: false },
        NOW
      )
    ).toMatchObject({ allowed: false, code: "QUOTE_EXPIRED" });

    expect(
      canAcceptQuoteVersion(
        {
          state: "ISSUED",
          validUntil: FUTURE,
          requiresCustomQuote: false,
          supersededByVersionId: "v2",
        },
        NOW
      )
    ).toMatchObject({ allowed: false, code: "QUOTE_SUPERSEDED" });

    expect(
      canAcceptQuoteVersion(
        { state: "ISSUED", validUntil: FUTURE, requiresCustomQuote: true },
        NOW
      )
    ).toMatchObject({ allowed: false, code: "UNPRICED_FEATURE" });

    expect(
      canAcceptQuoteVersion(
        { state: "DRAFT", validUntil: FUTURE, requiresCustomQuote: false },
        NOW
      )
    ).toMatchObject({ allowed: false, code: "INVALID_STATE" });
  });

  it("withholds payment QR/instructions until quote is explicitly ACCEPTED and non-superseded", () => {
    expect(
      canDisplayPaymentInstructions({
        state: "ISSUED",
        validUntil: FUTURE,
        requiresCustomQuote: false,
      }).allowed
    ).toBe(false);

    expect(
      canDisplayPaymentInstructions({
        state: "ACCEPTED",
        validUntil: PAST, // accepted agreements remain valid for payment even after offer window
        requiresCustomQuote: false,
      }).allowed
    ).toBe(true);

    expect(
      canDisplayPaymentInstructions({
        state: "ACCEPTED",
        validUntil: FUTURE,
        requiresCustomQuote: false,
        supersededByVersionId: "newer_ver",
      }).allowed
    ).toBe(false);
  });

  it("recursively guarantees zero price/rule key leakage in redacted quote responses", () => {
    const catalog: CatalogFeatureSpec[] = [
      {
        key: "base_site",
        category: "base",
        billingGroup: "ONE_TIME_DEVELOPMENT",
        name: { en: "Base", te: "" },
        applicableBusinessTypeKeys: [],
        isBase: true,
        dependencyKeys: [],
        conflictKeys: [],
      },
    ];
    const rules: PricingRuleSpec[] = [
      {
        id: "secret_rule_id_99",
        featureKey: "base_site",
        mode: "FIXED",
        scope: "GLOBAL",
        amountPaise: 500_000,
        recurringPeriod: "NONE",
        discountEligible: true,
        includedInBase: false,
        effectiveFrom: PAST,
        versionNumber: 3,
      },
    ];

    const calc = calculateQuotationPricing({
      catalog,
      pricingRules: rules,
      businessTypeKey: "custom",
      categoryKey: "other",
      selections: [],
      asOf: NOW,
    });

    const audience = resolvePricingAudience({
      actorRole: "development_client",
      actorClientId: "c1",
      requestClientId: "c1",
      disclosureState: "PENDING",
    });
    const dto = serializePricingForAudience(calc, audience, "PENDING");

    const forbiddenKeys = new Set([
      "itemizedLines",
      "unitAmountPaise",
      "lineTotalPaise",
      "ruleId",
      "ruleVersion",
    ]);

    const scanKeys = (obj: unknown) => {
      if (!obj || typeof obj !== "object") return;
      if (Array.isArray(obj)) {
        obj.forEach(scanKeys);
        return;
      }
      for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
        expect(forbiddenKeys.has(k), `Leaked forbidden key '${k}'`).toBe(false);
        scanKeys(v);
      }
    };

    scanKeys(dto);
    expect(JSON.stringify(dto)).not.toContain("secret_rule_id_99");
  });
});
