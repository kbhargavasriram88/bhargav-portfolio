import { NextRequest } from "next/server";
import { Types } from "mongoose";
import dbConnect from "@/lib/mongodb";
import { OnboardingDraft } from "@/models/onboarding/core";
import {
  canClaimGuestDraft,
  getActiveDevClientSession,
  readGuestDraftSessionHash,
} from "@/lib/onboarding/auth";
import { apiFail, apiOk, recordActivityEvent } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Draft not found.", 404);
    }

    const client = await getActiveDevClientSession();
    if (!client) {
      return apiFail(
        ONBOARDING_ERROR_CODES.UNAUTHORIZED,
        "Verified development client sign-in is required to claim a draft.",
        401
      );
    }

    await dbConnect();
    const guestSessionHash = await readGuestDraftSessionHash();
    const draft = await OnboardingDraft.findById(id).lean();
    if (!draft) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Draft not found.", 404);
    }

    const decision = canClaimGuestDraft(draft, guestSessionHash, client);
    if (!decision.allowed) {
      if (decision.reason === "ALREADY_CLAIMED_BY_OTHER") {
        return apiFail(
          ONBOARDING_ERROR_CODES.DRAFT_ALREADY_CLAIMED,
          "This draft belongs to another account.",
          403
        );
      }
      return apiFail(
        ONBOARDING_ERROR_CODES.FORBIDDEN,
        "Guest session verification failed. Open the draft from the same browser session to claim it.",
        403
      );
    }

    if (decision.reason === "ALREADY_OWNED") {
      return apiOk({
        claimed: true,
        id: String(draft._id),
        draftCode: draft.draftCode,
        revision: draft.revision,
      });
    }

    const updated = await OnboardingDraft.findOneAndUpdate(
      { _id: id, ownerType: "GUEST", guestSessionHash },
      {
        $set: {
          ownerType: "CLIENT",
          clientId: new Types.ObjectId(client.clientId),
          userId: new Types.ObjectId(client.userId),
          guestSessionHash: null,
          expiresAt: null,
          claimedAt: new Date(),
        },
        $inc: { revision: 1 },
      },
      { returnDocument: "after" }
    ).lean();

    if (!updated) {
      return apiFail(
        ONBOARDING_ERROR_CODES.DRAFT_STALE,
        "Draft claim conflicted with another update. Please retry.",
        409
      );
    }

    await recordActivityEvent({
      actorId: client.userId,
      actorRole: "development_client",
      entityType: "OnboardingDraft",
      entityId: String(updated._id),
      action: "DRAFT_CLAIMED",
      fromState: "GUEST",
      toState: "CLIENT",
    });

    return apiOk({
      claimed: true,
      id: String(updated._id),
      draftCode: updated.draftCode,
      revision: updated.revision,
    });
  } catch (err) {
    console.error("POST /api/onboarding/drafts/[id]/claim error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to claim draft.",
      500
    );
  }
}
