import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import dbConnect from "@/lib/mongodb";
import {
  OnboardingAsset,
  PaymentConfigVersion,
} from "@/models/onboarding/payments";
import { QuoteVersion } from "@/models/onboarding/quotes";
import { resolveOnboardingActor } from "@/lib/onboarding/auth";
import { getPrivateAssetStorage } from "@/lib/onboarding/storage";
import { apiFail } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

/**
 * Authenticated private asset download endpoint.
 * Enforces owner or admin RBAC; never exposes private proofs/signatures/PDFs publicly.
 */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Asset not found.", 404);
    }

    await dbConnect();
    const actor = await resolveOnboardingActor();
    if (actor.role === "guest") {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Authentication required.", 401);
    }

    const asset = await OnboardingAsset.findById(id).lean();
    if (!asset) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Asset not found.", 404);
    }

    const isAdmin = actor.role === "admin";
    let isQrForAuthenticatedClient = false;
    if (asset.purpose === "PAYMENT_QR" && actor.role === "development_client") {
      const activeConfig = await PaymentConfigVersion.findOne({
        enabled: true,
        qrAssetId: asset._id,
      })
        .sort({ versionNumber: -1 })
        .lean();

      if (activeConfig && activeConfig.qrEnabled !== false) {
        if (activeConfig.requireAcceptedQuotation) {
          isQrForAuthenticatedClient = Boolean(
            await QuoteVersion.exists({
              clientId: new Types.ObjectId(actor.clientId),
              state: "ACCEPTED",
            })
          );
        } else {
          isQrForAuthenticatedClient = true;
        }
      }
    }

    const isOwner =
      actor.role === "development_client" &&
      asset.ownerClientId &&
      String(asset.ownerClientId) === actor.clientId &&
      asset.visibility !== "ADMIN_ONLY";

    if (!isAdmin && !isOwner && !isQrForAuthenticatedClient) {
      return apiFail(ONBOARDING_ERROR_CODES.FORBIDDEN, "Access denied.", 403);
    }

    const storage = getPrivateAssetStorage();
    const buffer = await storage.readPrivateAsset(asset.storageKey);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": asset.mimeType,
        "Content-Length": String(buffer.length),
        "Cache-Control": "private, no-store, max-age=0",
        "X-Robots-Tag": "noindex, nofollow",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("GET /api/onboarding/assets/[id] error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to read asset.", 500);
  }
}
