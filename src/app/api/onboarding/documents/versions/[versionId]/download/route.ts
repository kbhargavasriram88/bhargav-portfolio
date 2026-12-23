import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import dbConnect from "@/lib/mongodb";
import { DocumentVersion } from "@/models/onboarding/documents";
import { OnboardingAsset } from "@/models/onboarding/payments";
import {
  canAccessClientRequest,
  resolveOnboardingActor,
} from "@/lib/onboarding/auth";
import { getPrivateAssetStorage } from "@/lib/onboarding/storage";
import { apiFail } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ versionId: string }> }
) {
  try {
    const { versionId } = await context.params;
    if (!Types.ObjectId.isValid(versionId)) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Document version not found.", 404);
    }

    await dbConnect();
    const actor = await resolveOnboardingActor();
    if (actor.role === "guest") {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Authentication required.", 401);
    }

    const version = await DocumentVersion.findById(versionId).lean();
    if (!version || !version.pdfAssetId) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Document PDF not found.", 404);
    }

    if (!canAccessClientRequest({ clientId: version.clientId }, actor)) {
      return apiFail(ONBOARDING_ERROR_CODES.FORBIDDEN, "Access denied.", 403);
    }

    if (actor.role !== "admin" && version.state === "DRAFT") {
      return apiFail(
        ONBOARDING_ERROR_CODES.FORBIDDEN,
        "Draft documents are not available for client download.",
        403
      );
    }

    const asset = await OnboardingAsset.findById(version.pdfAssetId).lean();
    if (!asset) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "PDF asset record missing.", 404);
    }

    const storage = getPrivateAssetStorage();
    const buffer = await storage.readPrivateAsset(asset.storageKey);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${version.documentCode}-v${version.versionNumber}.pdf"`,
        "Content-Length": String(buffer.length),
        "Cache-Control": "private, no-store, max-age=0",
        "X-Robots-Tag": "noindex, nofollow",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("GET /api/onboarding/documents/versions/[versionId]/download error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to download PDF.", 500);
  }
}
