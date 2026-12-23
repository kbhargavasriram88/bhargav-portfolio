import { NextRequest } from "next/server";
import { Types } from "mongoose";
import { z } from "zod";
import dbConnect from "@/lib/mongodb";
import { BusinessCategory, BusinessType } from "@/models/onboarding/taxonomy";
import {
  CatalogFeature,
  CouponRedemption,
  CouponVersion,
  PricingRuleVersion,
} from "@/models/onboarding/commercial";
import { resolveOnboardingActor } from "@/lib/onboarding/auth";
import {
  calculateQuotationPricing,
  type CatalogFeatureSpec,
  type CouponSpec,
  type PricingRuleSpec,
} from "@/lib/onboarding/pricing-engine";
import { serializePricingForAudience } from "@/lib/onboarding/redaction";
import { apiFail, apiOk } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";
import {
  enforceCreativeRateLimit,
  extractTrustedClientKey,
} from "@/lib/creative/rate-limit";

const publicPreviewSchema = z.object({
  categoryId: z.string().optional().nullable(),
  businessTypeId: z.string().optional().nullable(),
  selections: z
    .array(
      z.object({
        featureKey: z.string().trim().min(1).max(120),
        quantity: z.number().int().min(1).max(999).optional(),
        tierKey: z.string().trim().max(80).optional(),
      })
    )
    .default([]),
  couponCodes: z
    .array(z.string().trim().toUpperCase().min(3).max(40))
    .max(1)
    .optional()
    .default([]),
});

/**
 * Pre-submission server-computed quote preview (Step 6).
 * Strictly redacted: NEVER reveals individual feature prices (CLIENT_CATEGORY_ONLY).
 */
export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const rateKey = extractTrustedClientKey(req.headers);
    const rate = await enforceCreativeRateLimit(
      rateKey,
      "onboarding-public-quote-preview",
      30,
      15 * 60 * 1000
    );
    if (!rate.allowed) {
      return apiFail(
        ONBOARDING_ERROR_CODES.RATE_LIMITED,
        "Too many quote preview requests. Please wait a moment.",
        429
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = publicPreviewSchema.safeParse(body);
    if (!parsed.success) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "Invalid quote preview payload.",
        400
      );
    }

    const actor = await resolveOnboardingActor();
    const clientId = actor.role === "development_client" ? actor.clientId : undefined;

    const [cat, bType, features, rules] = await Promise.all([
      parsed.data.categoryId && Types.ObjectId.isValid(parsed.data.categoryId)
        ? BusinessCategory.findById(parsed.data.categoryId).select("key").lean()
        : null,
      parsed.data.businessTypeId && Types.ObjectId.isValid(parsed.data.businessTypeId)
        ? BusinessType.findById(parsed.data.businessTypeId).select("key").lean()
        : null,
      CatalogFeature.find({ status: "PUBLISHED" }).lean(),
      PricingRuleVersion.find({ status: "PUBLISHED" }).lean(),
    ]);

    const couponSpecs: CouponSpec[] = [];
    for (const code of parsed.data.couponCodes) {
      const coupon = await CouponVersion.findOne({ code, status: "PUBLISHED" }).lean();
      if (!coupon) {
        return apiFail(
          ONBOARDING_ERROR_CODES.COUPON_INVALID,
          `Coupon '${code}' is not valid or not active.`,
          400
        );
      }
      const priorUsage = clientId
        ? await CouponRedemption.countDocuments({
            couponId: coupon._id,
            clientId: new Types.ObjectId(clientId),
            state: { $in: ["RESERVED", "CONSUMED"] },
          })
        : 0;

      couponSpecs.push({
        id: String(coupon._id),
        code: coupon.code,
        discountType: coupon.discountType,
        value: coupon.value,
        validFrom: new Date(coupon.validFrom),
        validTo: coupon.validTo ? new Date(coupon.validTo) : null,
        minEligibleSubtotalPaise: coupon.minEligibleSubtotalPaise || 0,
        maxDiscountPaise: coupon.maxDiscountPaise ?? null,
        globalUsageLimit: coupon.globalUsageLimit ?? null,
        currentUsageCount: coupon.currentUsageCount || 0,
        perClientUsageLimit: coupon.perClientUsageLimit || 1,
        clientPriorUsageCount: priorUsage,
        eligibleCategoryKeys: coupon.eligibleCategoryKeys || [],
        eligibleBusinessTypeKeys: coupon.eligibleBusinessTypeKeys || [],
        eligibleClientIds: (coupon.eligibleClientIds || []).map((id: Types.ObjectId) =>
          String(id)
        ),
        stackable: Boolean(coupon.stackable),
        stackGroup: coupon.stackGroup || "DEFAULT",
        stackPriority: coupon.stackPriority ?? 100,
        status: coupon.status,
      });
    }

    const calc = calculateQuotationPricing({
      catalog: features as unknown as CatalogFeatureSpec[],
      pricingRules: rules.map((r) => ({
        id: String(r._id),
        featureKey: r.featureKey,
        mode: r.mode,
        scope: r.scope,
        businessTypeKey: r.businessTypeKey ?? null,
        tierKey: r.tierKey ?? null,
        amountPaise: r.amountPaise ?? null,
        recurringPeriod: r.recurringPeriod,
        discountEligible: r.discountEligible !== false,
        includedInBase: Boolean(r.includedInBase),
        effectiveFrom: new Date(r.effectiveFrom),
        effectiveTo: r.effectiveTo ? new Date(r.effectiveTo) : null,
        versionNumber: r.versionNumber,
      })) as PricingRuleSpec[],
      businessTypeKey: bType?.key || "custom-business",
      categoryKey: cat?.key || "other",
      clientId,
      selections: parsed.data.selections,
      coupons: couponSpecs,
      allowCouponStacking: false,
    });

    if (!calc.ok) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        calc.errorMessage || "Unable to calculate quotation preview.",
        400
      );
    }

    // Strictly redacted: NEVER expose individual feature prices on public preview
    const dto = serializePricingForAudience(
      calc,
      "PUBLIC",
      "NOT_REQUESTED"
    );

    return apiOk({
      quotePreview: dto,
      isAuthenticatedClient: actor.role === "development_client",
    });
  } catch (err) {
    console.error("POST /api/onboarding/quote-preview error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to compute quotation preview.",
      500
    );
  }
}
