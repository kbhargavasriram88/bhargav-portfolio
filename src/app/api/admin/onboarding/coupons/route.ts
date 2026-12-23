import { NextRequest } from "next/server";
import { Types } from "mongoose";
import { z } from "zod";
import dbConnect from "@/lib/mongodb";
import { CouponVersion, CouponRedemption } from "@/models/onboarding/commercial";
import { getAdminSession } from "@/lib/onboarding/auth";
import { apiFail, apiOk, recordActivityEvent } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

const couponActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("upsert_coupon"),
    id: z.string().optional(),
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9_-]{3,40}$/),
    discountType: z.enum(["FIXED_PAISE", "PERCENTAGE"]),
    value: z.number().int().min(1),
    validFrom: z.string().datetime().optional(),
    validTo: z.string().datetime().nullable().optional().default(null),
    minEligibleSubtotalPaise: z.number().int().min(0).optional().default(0),
    maxDiscountPaise: z.number().int().min(1).nullable().optional().default(null),
    globalUsageLimit: z.number().int().min(1).nullable().optional().default(null),
    perClientUsageLimit: z.number().int().min(1).optional().default(1),
    eligibleCategoryKeys: z.array(z.string()).optional().default([]),
    eligibleBusinessTypeKeys: z.array(z.string()).optional().default([]),
    eligibleClientIds: z.array(z.string()).optional().default([]),
    stackable: z.boolean().optional().default(false),
    stackGroup: z.string().trim().max(40).optional().default("DEFAULT"),
    stackPriority: z.number().int().optional().default(100),
  }),
  z.object({
    action: z.literal("set_status"),
    id: z.string(),
    status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  }),
]);

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Admin access required.", 401);
    }

    await dbConnect();
    const [coupons, recentRedemptions] = await Promise.all([
      CouponVersion.find().sort({ createdAt: -1 }).lean(),
      CouponRedemption.find().sort({ createdAt: -1 }).limit(100).lean(),
    ]);

    return apiOk({ coupons, recentRedemptions });
  } catch (err) {
    console.error("GET /api/admin/onboarding/coupons error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to load coupons.", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Admin access required.", 401);
    }

    const body = await req.json().catch(() => null);
    const parsed = couponActionSchema.safeParse(body);
    if (!parsed.success) {
      return apiFail(ONBOARDING_ERROR_CODES.VALIDATION_ERROR, "Invalid coupon payload.", 400);
    }

    await dbConnect();
    const adminObjId = new Types.ObjectId(admin.userId);
    const payload = parsed.data;

    if (payload.action === "upsert_coupon") {
      if (payload.discountType === "PERCENTAGE" && payload.value > 100) {
        return apiFail(
          ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
          "Percentage discount value must be between 1 and 100.",
          400
        );
      }

      const eligibleClientObjIds = payload.eligibleClientIds
        .filter((id) => Types.ObjectId.isValid(id))
        .map((id) => new Types.ObjectId(id));

      const coupon =
        payload.id && Types.ObjectId.isValid(payload.id)
          ? await CouponVersion.findByIdAndUpdate(
              payload.id,
              {
                $set: {
                  discountType: payload.discountType,
                  value: payload.value,
                  validFrom: payload.validFrom ? new Date(payload.validFrom) : new Date(),
                  validTo: payload.validTo ? new Date(payload.validTo) : null,
                  minEligibleSubtotalPaise: payload.minEligibleSubtotalPaise,
                  maxDiscountPaise: payload.maxDiscountPaise,
                  globalUsageLimit: payload.globalUsageLimit,
                  perClientUsageLimit: payload.perClientUsageLimit,
                  eligibleCategoryKeys: payload.eligibleCategoryKeys,
                  eligibleBusinessTypeKeys: payload.eligibleBusinessTypeKeys,
                  eligibleClientIds: eligibleClientObjIds,
                  stackable: payload.stackable,
                  stackGroup: payload.stackGroup,
                  stackPriority: payload.stackPriority,
                },
                $inc: { versionNumber: 1 },
              },
              { returnDocument: "after" }
            )
          : await CouponVersion.create({
              code: payload.code,
              versionNumber: 1,
              discountType: payload.discountType,
              value: payload.value,
              validFrom: payload.validFrom ? new Date(payload.validFrom) : new Date(),
              validTo: payload.validTo ? new Date(payload.validTo) : null,
              minEligibleSubtotalPaise: payload.minEligibleSubtotalPaise,
              maxDiscountPaise: payload.maxDiscountPaise,
              globalUsageLimit: payload.globalUsageLimit,
              perClientUsageLimit: payload.perClientUsageLimit,
              eligibleCategoryKeys: payload.eligibleCategoryKeys,
              eligibleBusinessTypeKeys: payload.eligibleBusinessTypeKeys,
              eligibleClientIds: eligibleClientObjIds,
              stackable: payload.stackable,
              stackGroup: payload.stackGroup,
              stackPriority: payload.stackPriority,
              status: "DRAFT",
              createdBy: adminObjId,
            });

      await recordActivityEvent({
        actorId: admin.userId,
        actorRole: "admin",
        entityType: "CouponVersion",
        entityId: String(coupon._id),
        action: payload.id ? "COUPON_UPDATED" : "COUPON_CREATED",
        metadata: { code: coupon.code },
      });

      return apiOk({ coupon }, payload.id ? 200 : 201);
    }

    if (!Types.ObjectId.isValid(payload.id)) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Coupon not found.", 404);
    }
    const existing = await CouponVersion.findById(payload.id);
    if (!existing) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Coupon not found.", 404);
    }
    const prev = existing.status;
    existing.status = payload.status;
    if (payload.status === "PUBLISHED") {
      existing.publishedAt = new Date();
    }
    await existing.save();

    await recordActivityEvent({
      actorId: admin.userId,
      actorRole: "admin",
      entityType: "CouponVersion",
      entityId: String(existing._id),
      action: "COUPON_STATUS_CHANGED",
      fromState: prev,
      toState: payload.status,
    });

    return apiOk({ coupon: existing });
  } catch (err) {
    console.error("POST /api/admin/onboarding/coupons error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to save coupon.", 500);
  }
}
