import { NextRequest } from "next/server";
import { Types } from "mongoose";
import { z } from "zod";
import dbConnect from "@/lib/mongodb";
import WebsiteRequest from "@/models/WebsiteRequest";
import { PricingDisclosure } from "@/models/onboarding/commercial";
import {
  canAccessClientRequest,
  resolveOnboardingActor,
} from "@/lib/onboarding/auth";
import { apiFail, apiOk, recordActivityEvent } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";
import {
  enforceCreativeRateLimit,
  extractTrustedClientKey,
} from "@/lib/creative/rate-limit";

const requestDisclosureSchema = z.object({
  reason: z.string().trim().max(500).optional().default(""),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: requestId } = await context.params;
    if (!Types.ObjectId.isValid(requestId)) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Request not found.", 404);
    }

    await dbConnect();
    const actor = await resolveOnboardingActor();
    if (actor.role === "guest") {
      return apiFail(
        ONBOARDING_ERROR_CODES.UNAUTHORIZED,
        "Sign in with a verified client account to check pricing disclosure.",
        401
      );
    }

    const requestDoc = await WebsiteRequest.findById(requestId)
      .select("_id clientId")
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

    const disclosure = await PricingDisclosure.findOne({ requestId }).lean();
    return apiOk({
      disclosureState: disclosure ? disclosure.state : "NOT_REQUESTED",
      requestedAt: disclosure?.requestedAt || null,
      reviewedAt: disclosure?.reviewedAt || null,
      adminNote: disclosure?.adminNote || "",
    });
  } catch (err) {
    console.error("GET /api/onboarding/requests/[id]/disclosure error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to load disclosure status.",
      500
    );
  }
}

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
      "onboarding-disclosure-request",
      10,
      15 * 60 * 1000
    );
    if (!rate.allowed) {
      return apiFail(
        ONBOARDING_ERROR_CODES.RATE_LIMITED,
        "Too many pricing disclosure requests. Please wait.",
        429
      );
    }

    const actor = await resolveOnboardingActor();
    if (actor.role !== "development_client") {
      return apiFail(
        ONBOARDING_ERROR_CODES.UNAUTHORIZED,
        "Verified development client account is required to request feature pricing.",
        401
      );
    }

    const requestDoc = await WebsiteRequest.findById(requestId)
      .select("_id clientId")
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
    const parsed = requestDisclosureSchema.safeParse(body);
    if (!parsed.success) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "Invalid disclosure request payload.",
        400
      );
    }

    const existing = await PricingDisclosure.findOne({ requestId });
    if (existing) {
      if (existing.state === "APPROVED" || existing.state === "PENDING") {
        return apiOk({
          disclosureState: existing.state,
          requestedAt: existing.requestedAt,
        });
      }
      // Allow re-requesting after REJECTED or REVOKED
      const prev = existing.state;
      existing.state = "PENDING";
      existing.clientReason = parsed.data.reason;
      existing.requestedAt = new Date();
      existing.reviewedAt = null;
      existing.reviewedBy = null;
      await existing.save();

      await recordActivityEvent({
        actorId: actor.userId,
        actorRole: "development_client",
        entityType: "PricingDisclosure",
        entityId: String(existing._id),
        action: "DISCLOSURE_RE_REQUESTED",
        fromState: prev,
        toState: "PENDING",
      });

      return apiOk({ disclosureState: "PENDING", requestedAt: existing.requestedAt });
    }

    const created = await PricingDisclosure.create({
      requestId: new Types.ObjectId(requestId),
      clientId: new Types.ObjectId(actor.clientId),
      state: "PENDING",
      clientReason: parsed.data.reason,
      requestedAt: new Date(),
    });

    await recordActivityEvent({
      actorId: actor.userId,
      actorRole: "development_client",
      entityType: "PricingDisclosure",
      entityId: String(created._id),
      action: "DISCLOSURE_REQUESTED",
      toState: "PENDING",
    });

    return apiOk(
      { disclosureState: "PENDING", requestedAt: created.requestedAt },
      201
    );
  } catch (err) {
    console.error("POST /api/onboarding/requests/[id]/disclosure error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to submit disclosure request.",
      500
    );
  }
}
