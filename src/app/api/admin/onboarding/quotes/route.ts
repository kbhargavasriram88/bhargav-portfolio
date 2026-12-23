import { NextRequest } from "next/server";
import { Types } from "mongoose";
import { z } from "zod";
import dbConnect from "@/lib/mongodb";
import WebsiteRequest from "@/models/WebsiteRequest";
import { DevelopmentClient, RequestVersion } from "@/models/onboarding/core";
import { BusinessCategory, BusinessType } from "@/models/onboarding/taxonomy";
import {
  CatalogFeature,
  CatalogVersion,
  CouponRedemption,
  CouponVersion,
  PricingRuleVersion,
} from "@/models/onboarding/commercial";
import { Quotation, QuoteVersion } from "@/models/onboarding/quotes";
import { getAdminSession } from "@/lib/onboarding/auth";
import {
  computeSnapshotChecksum,
  generateQuoteCode,
} from "@/lib/onboarding/codes";
import { ONBOARDING_DEFAULTS } from "@/lib/onboarding/feature-flags";
import {
  calculateQuotationPricing,
  type CatalogFeatureSpec,
  type CouponSpec,
  type PricingRuleSpec,
} from "@/lib/onboarding/pricing-engine";
import { releaseReservedCouponsForQuote } from "@/lib/onboarding/coupon-service";
import { runInTransaction } from "@/lib/onboarding/transactions";
import { apiFail, apiOk, recordActivityEvent } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

const issueQuoteSchema = z.object({
  requestId: z.string(),
  selections: z
    .array(
      z.object({
        featureKey: z.string().trim().min(1).max(120),
        quantity: z.number().int().min(1).max(999).optional(),
        tierKey: z.string().trim().max(80).optional(),
      })
    )
    .optional(),
  manualLineOverrides: z
    .array(
      z.object({
        featureKey: z.string().trim().min(1).max(120),
        amountPaise: z.number().int().min(0),
        reason: z.string().trim().min(2).max(300),
      })
    )
    .optional()
    .default([]),
  couponCodes: z.array(z.string().trim().toUpperCase()).max(3).optional().default([]),
  allowCouponStacking: z.boolean().optional().default(false),
  manualDiscount: z
    .object({
      amountPaise: z.number().int().min(0),
      reason: z.string().trim().min(3).max(500),
    })
    .nullable()
    .optional()
    .default(null),
  advancePercentage: z.number().int().min(1).max(100).optional().default(ONBOARDING_DEFAULTS.advancePercentage),
  expiryDays: z.number().int().min(1).max(90).optional().default(ONBOARDING_DEFAULTS.quoteExpiryDays),
  termsVersion: z.string().trim().min(1).max(60).optional().default("draft-v1"),
  termsSummary: z.string().trim().min(5).max(3000).optional(),
  adminNotes: z.string().trim().max(2000).optional().default(""),
  issueImmediately: z.boolean().optional().default(true),
});

export async function GET(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Admin access required.", 401);
    }

    await dbConnect();
    const requestId = req.nextUrl.searchParams.get("requestId");
    const filter: Record<string, unknown> = {};
    if (requestId && Types.ObjectId.isValid(requestId)) {
      filter.requestId = new Types.ObjectId(requestId);
    }

    const [versions, requests, clients, reqVersions] = await Promise.all([
      QuoteVersion.find(filter).sort({ createdAt: -1 }).limit(100).lean(),
      WebsiteRequest.find({ onboardingMode: "DYNAMIC_V2" })
        .sort({ createdAt: -1 })
        .limit(100)
        .select(
          "_id requestCode reference_id clientId business_name project_title client_name email phone workflowState status currentRequestVersionId features createdAt"
        )
        .lean(),
      DevelopmentClient.find().select("_id clientCode fullName email").lean(),
      RequestVersion.find().sort({ createdAt: -1 }).limit(150).lean(),
    ]);

    const clientMap = new Map(clients.map((c) => [String(c._id), c]));
    const verMap = new Map(reqVersions.map((v) => [String(v._id), v]));

    const enrichedRequests = requests.map((r) => {
      const cli = r.clientId ? clientMap.get(String(r.clientId)) : null;
      const ver = r.currentRequestVersionId
        ? verMap.get(String(r.currentRequestVersionId))
        : null;
      return {
        _id: String(r._id),
        requestCode: r.requestCode || r.reference_id || String(r._id),
        clientId: r.clientId ? String(r.clientId) : null,
        clientCode: cli?.clientCode || "",
        clientName: r.client_name || cli?.fullName || "",
        email: r.email || cli?.email || "",
        phone: r.phone || "",
        businessName: r.business_name || "",
        projectTitle: r.project_title || "Website Request",
        workflowState: r.workflowState || "SUBMITTED",
        features: r.features || [],
        snapshot: ver?.snapshot || null,
        createdAt: r.createdAt,
      };
    });

    return apiOk({ quoteVersions: versions, requests: enrichedRequests });
  } catch (err) {
    console.error("GET /api/admin/onboarding/quotes error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to load quotations.", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Admin access required.", 401);
    }

    const body = await req.json().catch(() => null);
    const parsed = issueQuoteSchema.safeParse(body);
    if (!parsed.success || !Types.ObjectId.isValid(parsed.data.requestId)) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "Invalid quotation issuance payload.",
        400
      );
    }

    await dbConnect();
    const d = parsed.data;
    const requestDoc = await WebsiteRequest.findById(d.requestId);
    if (!requestDoc || !requestDoc.clientId) {
      return apiFail(
        ONBOARDING_ERROR_CODES.NOT_FOUND,
        "Verified dynamic website request not found.",
        404
      );
    }

    const [reqVer, cat, bType, features, rules, latestCatSnap] = await Promise.all([
      requestDoc.currentRequestVersionId
        ? RequestVersion.findById(requestDoc.currentRequestVersionId).lean()
        : null,
      requestDoc.categoryId
        ? BusinessCategory.findById(requestDoc.categoryId).select("key").lean()
        : null,
      requestDoc.businessTypeId
        ? BusinessType.findById(requestDoc.businessTypeId).select("key").lean()
        : null,
      CatalogFeature.find({ status: "PUBLISHED" }).lean(),
      PricingRuleVersion.find({ status: "PUBLISHED" }).lean(),
      CatalogVersion.findOne().sort({ versionNumber: -1 }).lean(),
    ]);

    const selections =
      d.selections ??
      ((reqVer?.snapshot as { selectedFeatures?: Array<{ featureKey: string; quantity?: number; tierKey?: string }> } | undefined)
        ?.selectedFeatures || []);

    const couponSpecs: CouponSpec[] = [];
    for (const code of d.couponCodes) {
      const coupon = await CouponVersion.findOne({ code }).lean();
      if (!coupon) {
        return apiFail(ONBOARDING_ERROR_CODES.COUPON_INVALID, `Coupon '${code}' not found.`, 400);
      }
      const priorUsage = await CouponRedemption.countDocuments({
        couponId: coupon._id,
        clientId: requestDoc.clientId,
        state: { $in: ["RESERVED", "CONSUMED"] },
      });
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
        eligibleClientIds: (coupon.eligibleClientIds || []).map((id: Types.ObjectId) => String(id)),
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
      clientId: String(requestDoc.clientId),
      selections,
      manualLineOverrides: d.manualLineOverrides,
      coupons: couponSpecs,
      allowCouponStacking: d.allowCouponStacking,
      manualDiscount: d.manualDiscount
        ? { ...d.manualDiscount, appliedByAdminId: admin.userId }
        : null,
      advancePercentage: d.advancePercentage,
    });

    if (!calc.ok) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        calc.errorMessage || "Pricing calculation failed.",
        400
      );
    }

    if (d.issueImmediately && calc.requiresCustomQuote) {
      return apiFail(
        ONBOARDING_ERROR_CODES.UNPRICED_FEATURE,
        `Cannot issue quote with unresolved custom pricing: ${calc.customQuoteReasons.join("; ")}. Supply manual line overrides first.`,
        400
      );
    }

    const { quotation, quoteVersion } = await runInTransaction(async (session) => {
      const sessionOpt = session ? { session } : {};
      let q = await Quotation.findOne({ requestId: requestDoc._id }).session(
        session || null
      );
      if (!q) {
        const [createdQ] = await Quotation.create(
          [
            {
              quoteCode: generateQuoteCode(),
              requestId: requestDoc._id,
              clientId: requestDoc.clientId,
              currentVersionNumber: 0,
            },
          ],
          sessionOpt
        );
        q = createdQ;
      }

      const nextVersionNumber = (q.currentVersionNumber || 0) + 1;
      const now = new Date();
      const validUntil = new Date(
        now.getTime() + d.expiryDays * 24 * 60 * 60 * 1000
      );
      const state = d.issueImmediately ? "ISSUED" : "DRAFT";

      const [qv] = await QuoteVersion.create(
        [
          {
            quotationId: q._id,
            quoteCode: q.quoteCode,
            requestId: requestDoc._id,
            requestVersionId: requestDoc.currentRequestVersionId || null,
            clientId: requestDoc.clientId,
            versionNumber: nextVersionNumber,
            state,
            catalogVersionId: latestCatSnap?._id || null,
            pricingSnapshot: calc,
            termsVersion: d.termsVersion,
            termsSummary:
              d.termsSummary ||
              "Draft pre-payment terms placeholder. Admin must configure approved cancellation, refund, and scope terms before production use.",
            adminNotes: d.adminNotes,
            validUntil,
            issuedAt: d.issueImmediately ? now : null,
            issuedBy: d.issueImmediately
              ? new Types.ObjectId(admin.userId)
              : null,
            checksum: computeSnapshotChecksum({
              requestId: String(requestDoc._id),
              versionNumber: nextVersionNumber,
              calc,
              termsVersion: d.termsVersion,
              validUntil: validUntil.toISOString(),
            }),
          },
        ],
        sessionOpt
      );

      // Supersede any prior unaccepted ISSUED versions and release their reserved coupons
      if (d.issueImmediately) {
        const priorIssued = await QuoteVersion.find({
          quotationId: q._id,
          _id: { $ne: qv._id },
          state: "ISSUED",
        }).session(session || null);
        for (const oldVer of priorIssued) {
          oldVer.state = "SUPERSEDED";
          oldVer.supersededByVersionId = qv._id;
          await oldVer.save(sessionOpt);
          await releaseReservedCouponsForQuote(String(oldVer._id), session);
        }
      }

      q.currentVersionId = qv._id;
      q.currentVersionNumber = nextVersionNumber;
      await q.save(sessionOpt);

      return { quotation: q, quoteVersion: qv };
    });

    await recordActivityEvent({
      actorId: admin.userId,
      actorRole: "admin",
      entityType: "QuoteVersion",
      entityId: String(quoteVersion._id),
      action: d.issueImmediately ? "QUOTE_ISSUED" : "QUOTE_DRAFT_CREATED",
      toState: quoteVersion.state,
      metadata: {
        quoteCode: quotation.quoteCode,
        versionNumber: quoteVersion.versionNumber,
        finalDevelopmentTotalPaise: calc.finalDevelopmentTotalPaise,
      },
    });

    return apiOk({ quotation, quoteVersion }, 201);
  } catch (err) {
    console.error("POST /api/admin/onboarding/quotes error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to issue quotation.", 500);
  }
}
