import { NextRequest } from "next/server";
import { Types } from "mongoose";
import { z } from "zod";
import dbConnect from "@/lib/mongodb";
import { OnboardingDraft } from "@/models/onboarding/core";
import { canAccessDraft, resolveOnboardingActor } from "@/lib/onboarding/auth";
import { apiFail, apiOk } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

const patchDraftSchema = z.object({
  expectedRevision: z.number().int().min(1),
  language: z.enum(["en", "te"]).optional(),
  currentStep: z.number().int().min(1).max(7).optional(),
  categoryId: z.string().nullable().optional(),
  businessTypeId: z.string().nullable().optional(),
  questionnaireVersionId: z.string().nullable().optional(),
  catalogVersionId: z.string().nullable().optional(),
  stepData: z.record(z.string(), z.unknown()).optional(),
  answers: z.record(z.string(), z.unknown()).optional(),
  selectedFeatures: z
    .array(
      z.object({
        featureKey: z.string().trim().min(1).max(120),
        quantity: z.number().int().min(1).max(999).optional().default(1),
        tierKey: z.string().trim().max(80).optional().default(""),
      })
    )
    .optional(),
});

function sanitizeDraftForResponse(draft: Record<string, unknown>) {
  const { guestSessionHash: _omit, ...rest } = draft;
  void _omit;
  return rest;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Draft not found.", 404);
    }

    await dbConnect();
    const actor = await resolveOnboardingActor();
    const draft = await OnboardingDraft.findById(id).lean();
    if (!draft) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Draft not found.", 404);
    }

    if (!canAccessDraft(draft, actor)) {
      return apiFail(
        ONBOARDING_ERROR_CODES.FORBIDDEN,
        "You do not have access to this draft.",
        403
      );
    }

    return apiOk({ draft: sanitizeDraftForResponse(draft as Record<string, unknown>) });
  } catch (err) {
    console.error("GET /api/onboarding/drafts/[id] error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to load draft.",
      500
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Draft not found.", 404);
    }

    const body = await req.json().catch(() => null);
    const parsed = patchDraftSchema.safeParse(body);
    if (!parsed.success) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "Invalid draft update payload.",
        400
      );
    }

    await dbConnect();
    const actor = await resolveOnboardingActor();
    const existing = await OnboardingDraft.findById(id).lean();
    if (!existing) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Draft not found.", 404);
    }

    if (!canAccessDraft(existing, actor)) {
      return apiFail(
        ONBOARDING_ERROR_CODES.FORBIDDEN,
        "You do not have access to this draft.",
        403
      );
    }

    if (existing.status !== "ACTIVE") {
      return apiFail(
        ONBOARDING_ERROR_CODES.DRAFT_ALREADY_SUBMITTED,
        "This draft is no longer editable.",
        409
      );
    }

    const updateSet: Record<string, unknown> = {
      lastSavedAt: new Date(),
    };

    const d = parsed.data;
    if (d.language !== undefined) updateSet.language = d.language;
    if (d.currentStep !== undefined) updateSet.currentStep = d.currentStep;
    if (d.categoryId !== undefined) {
      updateSet.categoryId =
        d.categoryId && Types.ObjectId.isValid(d.categoryId)
          ? new Types.ObjectId(d.categoryId)
          : null;
    }
    if (d.businessTypeId !== undefined) {
      updateSet.businessTypeId =
        d.businessTypeId && Types.ObjectId.isValid(d.businessTypeId)
          ? new Types.ObjectId(d.businessTypeId)
          : null;
    }
    if (d.questionnaireVersionId !== undefined) {
      updateSet.questionnaireVersionId =
        d.questionnaireVersionId && Types.ObjectId.isValid(d.questionnaireVersionId)
          ? new Types.ObjectId(d.questionnaireVersionId)
          : null;
    }
    if (d.catalogVersionId !== undefined) {
      updateSet.catalogVersionId =
        d.catalogVersionId && Types.ObjectId.isValid(d.catalogVersionId)
          ? new Types.ObjectId(d.catalogVersionId)
          : null;
    }
    if (d.stepData !== undefined) updateSet.stepData = d.stepData;
    if (d.answers !== undefined) updateSet.answers = d.answers;
    if (d.selectedFeatures !== undefined) {
      updateSet.selectedFeatures = d.selectedFeatures;
    }

    // Atomic optimistic concurrency update
    const updated = await OnboardingDraft.findOneAndUpdate(
      { _id: id, status: "ACTIVE", revision: d.expectedRevision },
      { $set: updateSet, $inc: { revision: 1 } },
      { returnDocument: "after" }
    ).lean();

    if (!updated) {
      return apiFail(
        ONBOARDING_ERROR_CODES.DRAFT_STALE,
        "Draft was updated elsewhere. Reload the latest version before saving.",
        409
      );
    }

    return apiOk({
      draft: sanitizeDraftForResponse(updated as Record<string, unknown>),
    });
  } catch (err) {
    console.error("PATCH /api/onboarding/drafts/[id] error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to save draft.",
      500
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Draft not found.", 404);
    }

    await dbConnect();
    const actor = await resolveOnboardingActor();
    const existing = await OnboardingDraft.findById(id).lean();
    if (!existing) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Draft not found.", 404);
    }

    if (!canAccessDraft(existing, actor)) {
      return apiFail(
        ONBOARDING_ERROR_CODES.FORBIDDEN,
        "You do not have access to this draft.",
        403
      );
    }

    if (existing.status === "SUBMITTED") {
      return apiFail(
        ONBOARDING_ERROR_CODES.DRAFT_ALREADY_SUBMITTED,
        "Submitted drafts cannot be deleted.",
        409
      );
    }

    await OnboardingDraft.findByIdAndUpdate(id, {
      $set: { status: "ABANDONED" },
    });

    return apiOk({ abandoned: true });
  } catch (err) {
    console.error("DELETE /api/onboarding/drafts/[id] error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to abandon draft.",
      500
    );
  }
}
