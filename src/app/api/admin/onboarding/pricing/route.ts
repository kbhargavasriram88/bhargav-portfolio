import { NextRequest } from "next/server";
import { Types } from "mongoose";
import { z } from "zod";
import dbConnect from "@/lib/mongodb";
import {
  PricingRuleVersion,
  PRICING_MODES,
  RECURRING_PERIODS,
} from "@/models/onboarding/commercial";
import { getAdminSession } from "@/lib/onboarding/auth";
import { apiFail, apiOk, recordActivityEvent } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";
import { SAMPLE_TEST_PRICING_DRAFTS } from "@/lib/onboarding/seed-draft-catalog";

const pricingActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_draft_rule"),
    featureKey: z.string().trim().toLowerCase().min(1).max(120),
    mode: z.enum(PRICING_MODES),
    scope: z.enum(["GLOBAL", "BUSINESS_TYPE"]).default("GLOBAL"),
    businessTypeKey: z.string().trim().toLowerCase().nullable().optional().default(null),
    tierKey: z.string().trim().toLowerCase().nullable().optional().default(null),
    amountPaise: z.number().int().min(0).nullable().optional().default(null),
    recurringPeriod: z.enum(RECURRING_PERIODS).optional().default("NONE"),
    discountEligible: z.boolean().optional().default(true),
    includedInBase: z.boolean().optional().default(false),
    effectiveFrom: z.string().datetime().optional(),
    effectiveTo: z.string().datetime().nullable().optional().default(null),
  }),
  z.object({
    action: z.literal("publish_rule"),
    id: z.string(),
  }),
  z.object({
    action: z.literal("archive_rule"),
    id: z.string(),
  }),
  z.object({
    action: z.literal("seed_test_pricing_drafts"),
  }),
]);

export async function GET(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Admin access required.", 401);
    }

    await dbConnect();
    const featureKey = req.nextUrl.searchParams.get("featureKey")?.trim().toLowerCase();
    const filter: Record<string, unknown> = {};
    if (featureKey) filter.featureKey = featureKey;

    const rules = await PricingRuleVersion.find(filter)
      .sort({ featureKey: 1, scope: 1, versionNumber: -1 })
      .lean();

    return apiOk({ rules });
  } catch (err) {
    console.error("GET /api/admin/onboarding/pricing error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to load pricing rules.", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Admin access required.", 401);
    }

    const body = await req.json().catch(() => null);
    const parsed = pricingActionSchema.safeParse(body);
    if (!parsed.success) {
      return apiFail(ONBOARDING_ERROR_CODES.VALIDATION_ERROR, "Invalid pricing rule payload.", 400);
    }

    await dbConnect();
    const adminObjId = new Types.ObjectId(admin.userId);
    const payload = parsed.data;

    if (payload.action === "create_draft_rule") {
      if (payload.scope === "BUSINESS_TYPE" && !payload.businessTypeKey) {
        return apiFail(
          ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
          "businessTypeKey is required for BUSINESS_TYPE pricing rules.",
          400
        );
      }
      if (
        payload.mode !== "CUSTOM" &&
        payload.mode !== "FREE" &&
        !payload.includedInBase &&
        (payload.amountPaise === null || payload.amountPaise === undefined)
      ) {
        return apiFail(
          ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
          "Integer amountPaise is required for non-CUSTOM, non-FREE pricing rules.",
          400
        );
      }

      const latest = await PricingRuleVersion.findOne({
        featureKey: payload.featureKey,
        scope: payload.scope,
        businessTypeKey: payload.businessTypeKey,
        tierKey: payload.tierKey,
      })
        .sort({ versionNumber: -1 })
        .lean();

      const rule = await PricingRuleVersion.create({
        featureKey: payload.featureKey,
        currency: "INR",
        mode: payload.mode,
        scope: payload.scope,
        businessTypeKey: payload.businessTypeKey,
        tierKey: payload.tierKey,
        amountPaise:
          payload.mode === "CUSTOM"
            ? null
            : payload.mode === "FREE" || payload.includedInBase
            ? 0
            : payload.amountPaise,
        recurringPeriod: payload.recurringPeriod,
        discountEligible: payload.discountEligible,
        includedInBase: payload.includedInBase,
        effectiveFrom: payload.effectiveFrom ? new Date(payload.effectiveFrom) : new Date(),
        effectiveTo: payload.effectiveTo ? new Date(payload.effectiveTo) : null,
        versionNumber: (latest?.versionNumber || 0) + 1,
        status: "DRAFT",
        createdBy: adminObjId,
      });

      await recordActivityEvent({
        actorId: admin.userId,
        actorRole: "admin",
        entityType: "PricingRuleVersion",
        entityId: String(rule._id),
        action: "PRICING_RULE_DRAFT_CREATED",
        toState: "DRAFT",
      });

      return apiOk({ rule }, 201);
    }

    if (payload.action === "publish_rule") {
      if (!Types.ObjectId.isValid(payload.id)) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Pricing rule not found.", 404);
      }
      const rule = await PricingRuleVersion.findById(payload.id);
      if (!rule) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Pricing rule not found.", 404);
      }

      // Archive previously published rule at the exact same scope/precedence to prevent ambiguity
      await PricingRuleVersion.updateMany(
        {
          _id: { $ne: rule._id },
          featureKey: rule.featureKey,
          scope: rule.scope,
          businessTypeKey: rule.businessTypeKey,
          tierKey: rule.tierKey,
          status: "PUBLISHED",
        },
        { $set: { status: "ARCHIVED" } }
      );

      rule.status = "PUBLISHED";
      rule.publishedAt = new Date();
      rule.publishedBy = adminObjId;
      await rule.save();

      await recordActivityEvent({
        actorId: admin.userId,
        actorRole: "admin",
        entityType: "PricingRuleVersion",
        entityId: String(rule._id),
        action: "PRICING_RULE_PUBLISHED",
        toState: "PUBLISHED",
      });

      return apiOk({ rule });
    }

    if (payload.action === "seed_test_pricing_drafts") {
      let created = 0;
      for (const item of SAMPLE_TEST_PRICING_DRAFTS) {
        const exists = await PricingRuleVersion.exists({
          featureKey: item.featureKey,
          scope: item.scope,
          businessTypeKey: item.businessTypeKey ?? null,
          tierKey: item.tierKey ?? null,
        });
        if (!exists) {
          await PricingRuleVersion.create({
            featureKey: item.featureKey,
            currency: "INR",
            mode: item.mode,
            scope: item.scope,
            businessTypeKey: item.businessTypeKey ?? null,
            tierKey: item.tierKey ?? null,
            amountPaise: item.amountPaise,
            recurringPeriod: item.recurringPeriod,
            discountEligible: item.discountEligible,
            includedInBase: item.includedInBase,
            effectiveFrom: new Date(),
            effectiveTo: null,
            versionNumber: 1,
            status: "DRAFT",
            createdBy: adminObjId,
          });
          created++;
        }
      }
      return apiOk({ seeded: true, created });
    }

    // archive_rule
    if (!Types.ObjectId.isValid(payload.id)) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Pricing rule not found.", 404);
    }
    const archived = await PricingRuleVersion.findByIdAndUpdate(
      payload.id,
      { $set: { status: "ARCHIVED" } },
      { returnDocument: "after" }
    );
    if (!archived) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Pricing rule not found.", 404);
    }
    return apiOk({ rule: archived });
  } catch (err) {
    console.error("POST /api/admin/onboarding/pricing error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to save pricing rule.", 500);
  }
}
