import { Types, type ClientSession } from "mongoose";
import { CouponRedemption, CouponVersion } from "@/models/onboarding/commercial";

export interface ReserveCouponResult {
  ok: boolean;
  redemptionId?: string;
  errorCode?: "COUPON_NOT_FOUND" | "COUPON_EXHAUSTED" | "CLIENT_LIMIT_REACHED";
  errorMessage?: string;
}

/**
 * Atomically reserves a coupon for a quote acceptance using conditional MongoDB `$inc`
 * so concurrent requests cannot exceed `globalUsageLimit` or `perClientUsageLimit`.
 */
export async function reserveCouponAtomically(params: {
  couponId: string;
  couponCode: string;
  clientId: string;
  requestId: string;
  quoteVersionId: string;
  discountPaise: number;
  session?: ClientSession | null;
}): Promise<ReserveCouponResult> {
  const couponObjId = new Types.ObjectId(params.couponId);
  const clientObjId = new Types.ObjectId(params.clientId);
  const requestObjId = new Types.ObjectId(params.requestId);
  const quoteVerObjId = new Types.ObjectId(params.quoteVersionId);
  const sessionOpt = params.session ? { session: params.session } : {};

  const coupon = await CouponVersion.findOne({
    _id: couponObjId,
    status: "PUBLISHED",
  })
    .session(params.session || null)
    .lean();

  if (!coupon) {
    return {
      ok: false,
      errorCode: "COUPON_NOT_FOUND",
      errorMessage: "Coupon is no longer active.",
    };
  }

  // Check per-client active/consumed redemptions first
  const clientCount = await CouponRedemption.countDocuments({
    couponId: couponObjId,
    clientId: clientObjId,
    state: { $in: ["RESERVED", "CONSUMED"] },
  }).session(params.session || null);

  if (clientCount >= (coupon.perClientUsageLimit || 1)) {
    return {
      ok: false,
      errorCode: "CLIENT_LIMIT_REACHED",
      errorMessage: "Coupon usage limit reached for this client.",
    };
  }

  // Atomic conditional increment guarding globalUsageLimit
  const globalFilter: Record<string, unknown> = {
    _id: couponObjId,
    status: "PUBLISHED",
  };
  if (
    coupon.globalUsageLimit !== null &&
    coupon.globalUsageLimit !== undefined
  ) {
    globalFilter.currentUsageCount = { $lt: coupon.globalUsageLimit };
  }

  const incremented = await CouponVersion.findOneAndUpdate(
    globalFilter,
    { $inc: { currentUsageCount: 1 } },
    { returnDocument: "after", ...sessionOpt }
  );

  if (!incremented) {
    return {
      ok: false,
      errorCode: "COUPON_EXHAUSTED",
      errorMessage: "Coupon global usage limit has been reached.",
    };
  }

  try {
    const [redemption] = await CouponRedemption.create(
      [
        {
          couponId: couponObjId,
          couponCode: params.couponCode,
          clientId: clientObjId,
          requestId: requestObjId,
          quoteVersionId: quoteVerObjId,
          state: "RESERVED",
          discountPaise: params.discountPaise,
          reservedAt: new Date(),
        },
      ],
      sessionOpt
    );

    return { ok: true, redemptionId: String(redemption._id) };
  } catch (err) {
    // Compensate atomic increment if outside a transaction
    if (!params.session) {
      await CouponVersion.findByIdAndUpdate(couponObjId, {
        $inc: { currentUsageCount: -1 },
      });
    }
    throw err;
  }
}

/**
 * Transitions a RESERVED coupon redemption to CONSUMED upon verified qualifying advance payment.
 * Rejected payment evidence NEVER calls this.
 */
export async function consumeReservedCouponsForQuote(
  quoteVersionId: string,
  session?: ClientSession | null
) {
  if (!Types.ObjectId.isValid(quoteVersionId)) return 0;
  const res = await CouponRedemption.updateMany(
    {
      quoteVersionId: new Types.ObjectId(quoteVersionId),
      state: "RESERVED",
    },
    {
      $set: {
        state: "CONSUMED",
        consumedAt: new Date(),
      },
    },
    session ? { session } : {}
  );
  return res.modifiedCount;
}

/**
 * Releases RESERVED coupon redemptions (e.g., when a quote is voided/superseded before payment)
 * and decrements the global counter safely (never below 0).
 */
export async function releaseReservedCouponsForQuote(
  quoteVersionId: string,
  session?: ClientSession | null
) {
  if (!Types.ObjectId.isValid(quoteVersionId)) return 0;
  const sessionOpt = session ? { session } : {};
  const reserved = await CouponRedemption.find({
    quoteVersionId: new Types.ObjectId(quoteVersionId),
    state: "RESERVED",
  }).session(session || null);

  let releasedCount = 0;
  for (const r of reserved) {
    const updated = await CouponRedemption.findOneAndUpdate(
      { _id: r._id, state: "RESERVED" },
      { $set: { state: "RELEASED", releasedAt: new Date() } },
      sessionOpt
    );
    if (updated) {
      await CouponVersion.findOneAndUpdate(
        { _id: r.couponId, currentUsageCount: { $gt: 0 } },
        { $inc: { currentUsageCount: -1 } },
        sessionOpt
      );
      releasedCount++;
    }
  }
  return releasedCount;
}
