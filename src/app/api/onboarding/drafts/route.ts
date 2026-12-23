import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { z } from "zod";
import dbConnect from "@/lib/mongodb";
import { OnboardingDraft } from "@/models/onboarding/core";
import {
  GUEST_DRAFT_COOKIE_NAME,
  createGuestDraftSessionCookieValue,
  readGuestDraftSessionHash,
  resolveOnboardingActor,
} from "@/lib/onboarding/auth";
import { generateDraftCode } from "@/lib/onboarding/codes";
import { ONBOARDING_DEFAULTS } from "@/lib/onboarding/feature-flags";
import { apiFail, apiOk, recordActivityEvent } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";
import {
  enforceCreativeRateLimit,
  extractTrustedClientKey,
} from "@/lib/creative/rate-limit";

const createDraftSchema = z.object({
  language: z.enum(["en", "te"]).optional().default("en"),
  categoryId: z.string().optional(),
  businessTypeId: z.string().optional(),
  stepData: z.record(z.string(), z.unknown()).optional().default({}),
  answers: z.record(z.string(), z.unknown()).optional().default({}),
});

export async function GET() {
  try {
    const actor = await resolveOnboardingActor();
    await dbConnect();

    if (actor.role === "development_client") {
      const [drafts, guestHash] = await Promise.all([
        OnboardingDraft.find({
          clientId: new Types.ObjectId(actor.clientId),
          status: "ACTIVE",
        })
          .select("-guestSessionHash")
          .sort({ updatedAt: -1 })
          .limit(20)
          .lean(),
        readGuestDraftSessionHash(),
      ]);

      const unclaimedGuestDrafts = guestHash
        ? await OnboardingDraft.find({
            ownerType: "GUEST",
            guestSessionHash: guestHash,
            status: "ACTIVE",
          })
            .select("_id draftCode currentStep")
            .sort({ updatedAt: -1 })
            .limit(5)
            .lean()
        : [];

      return apiOk({ drafts, unclaimedGuestDrafts });
    }

    const guestSessionHash =
      actor.role === "guest"
        ? actor.guestSessionHash
        : await readGuestDraftSessionHash();

    if (guestSessionHash) {
      const drafts = await OnboardingDraft.find({
        ownerType: "GUEST",
        guestSessionHash,
        status: "ACTIVE",
      })
        .select("-guestSessionHash")
        .sort({ updatedAt: -1 })
        .limit(5)
        .lean();
      return apiOk({ drafts });
    }

    return apiOk({ drafts: [] });
  } catch (err) {
    console.error("GET /api/onboarding/drafts error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to load drafts.",
      500
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    await dbConnect();

    const rateKey = extractTrustedClientKey(req.headers);
    const rate = await enforceCreativeRateLimit(
      rateKey,
      "onboarding-draft-create",
      20,
      15 * 60 * 1000
    );
    if (!rate.allowed) {
      return apiFail(
        ONBOARDING_ERROR_CODES.RATE_LIMITED,
        "Too many draft creation requests. Please wait a moment.",
        429
      );
    }

    const body = await req.json().catch(() => ({}));
    const parsed = createDraftSchema.safeParse(body);
    if (!parsed.success) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "Invalid draft payload.",
        400
      );
    }

    const actor = await resolveOnboardingActor();
    const draftCode = generateDraftCode();
    const categoryId =
      parsed.data.categoryId && Types.ObjectId.isValid(parsed.data.categoryId)
        ? new Types.ObjectId(parsed.data.categoryId)
        : null;
    const businessTypeId =
      parsed.data.businessTypeId &&
      Types.ObjectId.isValid(parsed.data.businessTypeId)
        ? new Types.ObjectId(parsed.data.businessTypeId)
        : null;

    if (actor.role === "development_client") {
      const draft = await OnboardingDraft.create({
        draftCode,
        ownerType: "CLIENT",
        clientId: new Types.ObjectId(actor.clientId),
        userId: new Types.ObjectId(actor.userId),
        language: parsed.data.language,
        categoryId,
        businessTypeId,
        stepData: parsed.data.stepData,
        answers: parsed.data.answers,
        revision: 1,
        status: "ACTIVE",
        expiresAt: null, // Verified client drafts persist across devices
      });

      await recordActivityEvent({
        actorId: actor.userId,
        actorRole: "development_client",
        entityType: "OnboardingDraft",
        entityId: String(draft._id),
        action: "DRAFT_CREATED",
        toState: "ACTIVE",
      });

      return apiOk(
        {
          id: String(draft._id),
          draftCode: draft.draftCode,
          ownerType: draft.ownerType,
          revision: draft.revision,
          currentStep: draft.currentStep,
          status: draft.status,
        },
        201
      );
    }

    // Guest draft: reuse existing guest cookie hash if present, otherwise mint one
    let rawCookieToSet: string | null = null;
    let guestSessionHash =
      actor.role === "guest"
        ? actor.guestSessionHash
        : await readGuestDraftSessionHash();

    if (!guestSessionHash) {
      const minted = createGuestDraftSessionCookieValue();
      rawCookieToSet = minted.rawToken;
      guestSessionHash = minted.tokenHash;
    }

    const expiresAt = new Date(
      Date.now() + ONBOARDING_DEFAULTS.guestDraftTtlHours * 60 * 60 * 1000
    );

    const draft = await OnboardingDraft.create({
      draftCode,
      ownerType: "GUEST",
      guestSessionHash,
      language: parsed.data.language,
      categoryId,
      businessTypeId,
      stepData: parsed.data.stepData,
      answers: parsed.data.answers,
      revision: 1,
      status: "ACTIVE",
      expiresAt,
    });

    await recordActivityEvent({
      actorRole: "guest",
      entityType: "OnboardingDraft",
      entityId: String(draft._id),
      action: "GUEST_DRAFT_CREATED",
      toState: "ACTIVE",
    });

    const response = NextResponse.json(
      {
        success: true,
        data: {
          id: String(draft._id),
          draftCode: draft.draftCode,
          ownerType: draft.ownerType,
          revision: draft.revision,
          currentStep: draft.currentStep,
          status: draft.status,
          expiresAt: expiresAt.toISOString(),
        },
      },
      { status: 201 }
    );

    if (rawCookieToSet) {
      response.cookies.set(GUEST_DRAFT_COOKIE_NAME, rawCookieToSet, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: ONBOARDING_DEFAULTS.guestDraftTtlHours * 60 * 60,
      });
    }

    return response;
  } catch (err) {
    console.error("POST /api/onboarding/drafts error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to create draft.",
      500
    );
  }
}
