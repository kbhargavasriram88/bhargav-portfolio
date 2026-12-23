import { NextRequest } from "next/server";
import { Types } from "mongoose";
import { z } from "zod";
import dbConnect from "@/lib/mongodb";
import WebsiteRequest from "@/models/WebsiteRequest";
import { BusinessCategory, BusinessType } from "@/models/onboarding/taxonomy";
import {
  CatalogFeature,
  CouponRedemption,
  CouponVersion,
  PricingDisclosure,
  PricingRuleVersion,
} from "@/models/onboarding/commercial";
import {
  canAccessClientRequest,
  resolveOnboardingActor,
} from "@/lib/onboarding/auth";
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
import { apiFail, apiOk } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";
import {
  enforceCreativeRateLimit,
  extractTrustedClientKey,
} from "@/lib/creative/rate-limit";

const previewSchema = z.object({
  selections: z
    .array(
      z.object({
        featureKey: z.string().trim().min(1).max(120),
        quantity: z.number().int().min(1).max(999).optional(),
        tierKey: z.string().trim().max(80).optional(),
      })
    )
    .default([]),
  couponCodes: z.array(z.string().trim().toUpperCase().min(3).max(40)).max(3).optional().default([]),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: requestId } = await context.params;
    if (!Types.ObjectId.isValid(requestId)) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Request not found.", 404);
    }

    await dbConnect();
    const rateKey = extractTrustedClientKey(req.headers);
    const rate = await enforceCreativeRateLimit(
      rateKey,
      "onboarding-quote-preview",
      25,
      15 * 60 * 1000
    );
    if (!rate.allowed) {
      return apiFail(
        ONBOARDING_ERROR_CODES.RATE_LIMITED,
        "Too many quote preview attempts. Please wait.",
        429
      );
    }

    const actor = await resolveOnboardingActor();
    if (actor.role === "guest") {
      return apiFail(
        ONBOARDING_ERROR_CODES.UNAUTHORIZED,
        "Verified account is required for quote preview.",
        401
      );
    }

    const requestDoc = await WebsiteRequest.findById(requestId)
      .select("_id clientId categoryId businessTypeId")
      .lean();
    if (!requestDoc) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Request not found.", 404);
    }

    if (!canAccessClientRequest(requestDoc, actor)) {
      return apiFail(
        ONBOARDING_ERROR_CODES.FORBIDDEN,
        "You do not have access to this request.",
        403
      );
    }

    const body = await req.json().catch(() => ({}));
    const parsed = previewSchema.safeParse(body);
    if (!parsed.success) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "Invalid quote preview payload.",
        400
      );
    }

    const [cat, bType, features, rules, disclosure] = await Promise.all([
      requestDoc.categoryId
        ? BusinessCategory.findById(requestDoc.categoryId).select("key").lean()
        : null,
      requestDoc.businessTypeId
        ? BusinessType.findById(requestDoc.businessTypeId).select("key").lean()
        : null,
      CatalogFeature.find({ status: "PUBLISHED" }).lean(),
      PricingRuleVersion.find({ status: "PUBLISHED" }).lean(),
      PricingDisclosure.findOne({ requestId }).lean(),
    ]);

    const couponSpecs: CouponSpec[] = [];
    for (const code of parsed.data.couponCodes) {
      const coupon = await CouponVersion.findOne({ code }).lean();
      if (!coupon) {
        return apiFail(
          ONBOARDING_ERROR_CODES.COUPON_INVALID,
          `Coupon '${code}' is not valid.`,
          400
        );
      }
      const priorUsage = requestDoc.clientId
        ? await CouponRedemption.countDocuments({
            couponId: coupon._id,
            clientId: requestDoc.clientId,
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
      clientId: requestDoc.clientId ? String(requestDoc.clientId) : undefined,
      selections: parsed.data.selections,
      coupons: couponSpecs,
      allowCouponStacking: false,
    });

    if (!calc.ok) {
      const codeMap: Record<string, (typeof ONBOARDING_ERROR_CODES)[keyof typeof ONBOARDING_ERROR_CODES]> = {
        CYCLIC_DEPENDENCY: ONBOARDING_ERROR_CODES.CYCLIC_DEPENDENCY,
        CONFLICTING_FEATURES: ONBOARDING_ERROR_CODES.CONFLICTING_FEATURES,
        COUPON_INVALID: ONBOARDING_ERROR_CODES.COUPON_INVALID,
      };
      return apiFail(
        (calc.errorCode && codeMap[calc.errorCode]) ||
          ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        calc.errorMessage || "Unable to calculate quote.",
        400
      );
    }

    const audience = resolvePricingAudience({
      actorRole: actor.role,
      actorClientId:
        actor.role === "development_client" ? actor.clientId : null,
      requestClientId: requestDoc.clientId ? String(requestDoc.clientId) : null,
      disclosureState: disclosure?.state ?? null,
    });

    const dto = serializePricingForAudience(
      calc,
      audience,
      disclosure?.state ?? "NOT_REQUESTED"
    );

    return apiOk({ quotePreview: dto });
  } catch (err) {
    console.error("POST /api/onboarding/requests/[id]/quote-preview error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to compute quote preview.",
      500
    );
  }
}
