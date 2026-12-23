import { NextRequest } from "next/server";
import { Types } from "mongoose";
import dbConnect from "@/lib/mongodb";
import { PaymentConfigVersion } from "@/models/onboarding/payments";
import { QuoteVersion } from "@/models/onboarding/quotes";
import { resolveOnboardingActor } from "@/lib/onboarding/auth";
import { apiFail, apiOk } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

/**
 * Read-only endpoint returning active published payment QR config for Step 7.
 * Never exposes admin metadata or mutates configuration.
 */
export async function GET(req: NextRequest) {
  try {
    const requestId = req.nextUrl.searchParams.get("requestId")?.trim() || null;
    const referenceCode =
      req.nextUrl.searchParams.get("referenceCode")?.trim() || null;

    await dbConnect();
    const activeConfig = await PaymentConfigVersion.findOne({ enabled: true })
      .sort({ versionNumber: -1 })
      .lean();

    if (
      !activeConfig ||
      activeConfig.qrEnabled === false ||
      !activeConfig.qrAssetId
    ) {
      return apiOk({
        enabled: false,
        gatedByQuotation: false,
        imageUrl: null,
        upiId: null,
        merchantLabel: null,
        referenceCode,
        updatedAt: null,
      });
    }

    if (activeConfig.requireAcceptedQuotation) {
      const actor = await resolveOnboardingActor();
      let hasAcceptedQuotation = actor.role === "admin";
      if (
        !hasAcceptedQuotation &&
        actor.role === "development_client" &&
        requestId &&
        Types.ObjectId.isValid(requestId)
      ) {
        hasAcceptedQuotation = Boolean(
          await QuoteVersion.exists({
            requestId: new Types.ObjectId(requestId),
            clientId: new Types.ObjectId(actor.clientId),
            state: "ACCEPTED",
          })
        );
      }

      if (!hasAcceptedQuotation) {
        return apiOk({
          enabled: false,
          gatedByQuotation: true,
          imageUrl: null,
          upiId: null,
          merchantLabel: null,
          referenceCode,
          updatedAt: null,
        });
      }
    }

    const rawUpdated =
      activeConfig.qrUpdatedAt ||
      activeConfig.updatedAt ||
      activeConfig.createdAt;
    const ts = rawUpdated ? new Date(rawUpdated).getTime() : Date.now();
    const updatedAtIso = rawUpdated ? new Date(rawUpdated).toISOString() : null;

    return apiOk({
      enabled: true,
      gatedByQuotation: false,
      imageUrl: `/api/onboarding/assets/${String(activeConfig.qrAssetId)}?v=${Number.isFinite(ts) ? ts : Date.now()}`,
      upiId: activeConfig.upiHandleOrAccountLabel,
      merchantLabel: activeConfig.payeeLabel,
      referenceCode,
      updatedAt: updatedAtIso,
    });
  } catch (err) {
    console.error("GET /api/onboarding/payment-qr error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to load payment QR configuration.",
      500
    );
  }
}
