import { NextRequest } from "next/server";
import { Types } from "mongoose";
import { z } from "zod";
import dbConnect from "@/lib/mongodb";
import WebsiteRequest from "@/models/WebsiteRequest";
import { QuoteVersion } from "@/models/onboarding/quotes";
import {
  canAccessClientRequest,
  getActiveDevClientSession,
} from "@/lib/onboarding/auth";
import { canAcceptQuoteVersion } from "@/lib/onboarding/quote-service";
import {
  releaseReservedCouponsForQuote,
  reserveCouponAtomically,
} from "@/lib/onboarding/coupon-service";
import { runInTransaction } from "@/lib/onboarding/transactions";
import {
  apiFail,
  executeIdempotent,
  recordActivityEvent,
} from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

const acceptSchema = z.object({
  scopeReviewed: z.literal(true),
  termsAccepted: z.literal(true),
  advanceAcknowledged: z.literal(true),
  typedName: z.string().trim().min(2).max(150),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ versionId: string }> }
) {
  try {
    const { versionId } = await context.params;
    if (!Types.ObjectId.isValid(versionId)) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Quote version not found.", 404);
    }

    const client = await getActiveDevClientSession();
    if (!client) {
      return apiFail(
        ONBOARDING_ERROR_CODES.UNAUTHORIZED,
        "Verified development client sign-in is required to accept a quotation.",
        401
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = acceptSchema.safeParse(body);
    if (!parsed.success) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "You must review scope, accept terms, acknowledge advance payment, and enter your full name.",
        400
      );
    }

    await dbConnect();
    const idempotencyKey = req.headers.get("idempotency-key");

    return executeIdempotent({
      idempotencyKey,
      scope: `accept-quote:${versionId}`,
      actorKey: client.clientId,
      requestPayload: { versionId, ...parsed.data },
      handler: async () => {
        const version = await QuoteVersion.findById(versionId);
        if (!version) {
          return {
            status: 404,
            body: {
              success: false,
              error: {
                code: ONBOARDING_ERROR_CODES.NOT_FOUND,
                message: "Quote version not found.",
              },
            },
          };
        }

        if (!canAccessClientRequest({ clientId: version.clientId }, client)) {
          return {
            status: 403,
            body: {
              success: false,
              error: {
                code: ONBOARDING_ERROR_CODES.FORBIDDEN,
                message: "You do not have access to this quotation.",
              },
            },
          };
        }

        if (version.state === "ACCEPTED") {
          return {
            status: 200,
            body: {
              success: true,
              data: {
                quoteVersionId: String(version._id),
                state: "ACCEPTED",
                acceptedAt: version.acceptedAt,
                alreadyAccepted: true,
              },
            },
          };
        }

        const check = canAcceptQuoteVersion({
          state: version.state,
          validUntil: new Date(version.validUntil),
          requiresCustomQuote: Boolean(version.pricingSnapshot?.requiresCustomQuote),
          supersededByVersionId: version.supersededByVersionId
            ? String(version.supersededByVersionId)
            : null,
        });

        if (!check.allowed) {
          if (check.code === "QUOTE_EXPIRED" && version.state === "ISSUED") {
            version.state = "EXPIRED";
            await version.save();
          }
          return {
            status: 409,
            body: {
              success: false,
              error: {
                code: check.code || ONBOARDING_ERROR_CODES.CONFLICT,
                message: check.message || "Quote cannot be accepted.",
              },
            },
          };
        }

        const now = new Date();
        const txAccept = await runInTransaction(async (session) => {
          const sessionOpt = session ? { session } : {};
          const couponAllocations =
            version.pricingSnapshot?.couponAllocations || [];
          for (const alloc of couponAllocations) {
            const res = await reserveCouponAtomically({
              couponId: alloc.couponId,
              couponCode: alloc.code,
              clientId: client.clientId,
              requestId: String(version.requestId),
              quoteVersionId: String(version._id),
              discountPaise: alloc.discountPaise,
              session,
            });
            if (!res.ok) {
              if (!session) {
                await releaseReservedCouponsForQuote(String(version._id));
              }
              return {
                ok: false as const,
                code: ONBOARDING_ERROR_CODES.COUPON_INVALID,
                message: res.errorMessage || "Coupon is no longer available.",
              };
            }
          }

          const accepted = await QuoteVersion.findOneAndUpdate(
            { _id: version._id, state: "ISSUED" },
            {
              $set: {
                state: "ACCEPTED",
                acceptedAt: now,
                acceptedByUserId: new Types.ObjectId(client.userId),
                acceptanceDeclaration: parsed.data,
              },
            },
            { returnDocument: "after", ...sessionOpt }
          );

          if (!accepted) {
            if (!session) {
              await releaseReservedCouponsForQuote(String(version._id));
            }
            return {
              ok: false as const,
              code: ONBOARDING_ERROR_CODES.CONFLICT,
              message: "Quote state changed concurrently. Please reload.",
            };
          }

          await WebsiteRequest.findByIdAndUpdate(
            version.requestId,
            { $set: { workflowState: "ACCEPTED" } },
            sessionOpt
          );

          return { ok: true as const, accepted };
        });

        if (!txAccept.ok) {
          return {
            status: 409,
            body: {
              success: false,
              error: {
                code: txAccept.code,
                message: txAccept.message,
              },
            },
          };
        }

        const accepted = txAccept.accepted;

        await recordActivityEvent({
          actorId: client.userId,
          actorRole: "development_client",
          entityType: "QuoteVersion",
          entityId: String(accepted._id),
          action: "QUOTE_ACCEPTED",
          fromState: "ISSUED",
          toState: "ACCEPTED",
          metadata: {
            quoteCode: accepted.quoteCode,
            versionNumber: accepted.versionNumber,
            finalDevelopmentTotalPaise:
              accepted.pricingSnapshot.finalDevelopmentTotalPaise,
          },
        });

        return {
          status: 200,
          body: {
            success: true,
            data: {
              quoteVersionId: String(accepted._id),
              quoteCode: accepted.quoteCode,
              versionNumber: accepted.versionNumber,
              state: "ACCEPTED",
              acceptedAt: now.toISOString(),
            },
          },
        };
      },
    });
  } catch (err) {
    console.error("POST /api/onboarding/quotes/versions/[versionId]/accept error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to accept quotation.",
      500
    );
  }
}
