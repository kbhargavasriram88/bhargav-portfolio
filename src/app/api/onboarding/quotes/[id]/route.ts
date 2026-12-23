import { NextRequest } from "next/server";
import { Types } from "mongoose";
import dbConnect from "@/lib/mongodb";
import { Quotation, QuoteVersion } from "@/models/onboarding/quotes";
import { PricingDisclosure } from "@/models/onboarding/commercial";
import {
  canAccessClientRequest,
  resolveOnboardingActor,
} from "@/lib/onboarding/auth";
import {
  resolvePricingAudience,
  serializePricingForAudience,
} from "@/lib/onboarding/redaction";
import { isQuoteVersionExpired } from "@/lib/onboarding/quote-service";
import { apiFail, apiOk } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Quotation not found.", 404);
    }

    await dbConnect();
    const actor = await resolveOnboardingActor();
    if (actor.role === "guest") {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Sign in required.", 401);
    }

    // Lookup by Quotation._id OR requestId for convenience
    const quotation =
      (await Quotation.findById(id).lean()) ||
      (await Quotation.findOne({ requestId: id }).lean());

    if (!quotation) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Quotation not found.", 404);
    }

    if (!canAccessClientRequest({ clientId: quotation.clientId }, actor)) {
      return apiFail(ONBOARDING_ERROR_CODES.FORBIDDEN, "Access denied.", 403);
    }

    const [versions, disclosure] = await Promise.all([
      QuoteVersion.find({ quotationId: quotation._id })
        .sort({ versionNumber: -1 })
        .lean(),
      PricingDisclosure.findOne({ requestId: quotation.requestId }).lean(),
    ]);

    const audience = resolvePricingAudience({
      actorRole: actor.role,
      actorClientId: actor.role === "development_client" ? actor.clientId : null,
      requestClientId: String(quotation.clientId),
      disclosureState: disclosure?.state ?? null,
    });

    const visibleVersions = versions
      .filter((v) => actor.role === "admin" || v.state !== "DRAFT")
      .map((v) => ({
        id: String(v._id),
        quoteCode: v.quoteCode,
        versionNumber: v.versionNumber,
        state: isQuoteVersionExpired({
          state: v.state,
          validUntil: new Date(v.validUntil),
        })
          ? "EXPIRED"
          : v.state,
        validUntil: v.validUntil,
        issuedAt: v.issuedAt,
        acceptedAt: v.acceptedAt,
        termsVersion: v.termsVersion,
        termsSummary: v.termsSummary,
        checksum: v.checksum,
        pricing: serializePricingForAudience(
          v.pricingSnapshot,
          audience,
          disclosure?.state ?? "NOT_REQUESTED"
        ),
      }));

    return apiOk({
      quotation: {
        id: String(quotation._id),
        quoteCode: quotation.quoteCode,
        requestId: String(quotation.requestId),
        currentVersionNumber: quotation.currentVersionNumber,
      },
      versions: visibleVersions,
    });
  } catch (err) {
    console.error("GET /api/onboarding/quotes/[id] error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to load quotation.", 500);
  }
}
