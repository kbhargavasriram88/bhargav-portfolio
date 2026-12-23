import { NextRequest } from "next/server";
import { Types } from "mongoose";
import { z } from "zod";
import dbConnect from "@/lib/mongodb";
import {
  DocumentApproval,
  DocumentVersion,
} from "@/models/onboarding/documents";
import {
  canAccessClientRequest,
  getActiveDevClientSession,
} from "@/lib/onboarding/auth";
import { apiFail, apiOk, recordActivityEvent } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

const revisionSchema = z.object({
  note: z.string().trim().min(5).max(2000),
  typedName: z.string().trim().min(2).max(150),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ versionId: string }> }
) {
  try {
    const { versionId } = await context.params;
    if (!Types.ObjectId.isValid(versionId)) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Document version not found.", 404);
    }

    const client = await getActiveDevClientSession();
    if (!client) {
      return apiFail(
        ONBOARDING_ERROR_CODES.UNAUTHORIZED,
        "Verified development client sign-in is required.",
        401
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = revisionSchema.safeParse(body);
    if (!parsed.success) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "Please provide your name and a clear revision note (at least 5 characters).",
        400
      );
    }

    await dbConnect();
    const version = await DocumentVersion.findById(versionId);
    if (!version) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Document version not found.", 404);
    }

    if (!canAccessClientRequest({ clientId: version.clientId }, client)) {
      return apiFail(ONBOARDING_ERROR_CODES.FORBIDDEN, "Access denied.", 403);
    }

    if (version.state !== "PUBLISHED") {
      return apiFail(
        ONBOARDING_ERROR_CODES.DOCUMENT_STALE,
        `Revisions can only be requested on PUBLISHED document versions (current: ${version.state}).`,
        409
      );
    }

    const prev = version.state;
    version.state = "REVISION_REQUESTED";
    await version.save();

    const approval = await DocumentApproval.create({
      documentVersionId: version._id,
      projectDocumentId: version.projectDocumentId,
      quoteVersionId: version.quoteVersionId,
      requestId: version.requestId,
      clientId: new Types.ObjectId(client.clientId),
      userId: new Types.ObjectId(client.userId),
      outcome: "REVISION_REQUESTED",
      declarationVersion: "revision-request-v1",
      consentChecked: true,
      typedName: parsed.data.typedName,
      typedRole: "Client Representative",
      documentHashAtAction: version.contentHash,
      note: parsed.data.note,
      actedAt: new Date(),
    });

    await recordActivityEvent({
      actorId: client.userId,
      actorRole: "development_client",
      entityType: "DocumentVersion",
      entityId: String(version._id),
      action: "DOCUMENT_REVISION_REQUESTED",
      fromState: prev,
      toState: "REVISION_REQUESTED",
      reason: parsed.data.note,
    });

    return apiOk({
      documentVersionId: String(version._id),
      state: "REVISION_REQUESTED",
      approvalId: String(approval._id),
    });
  } catch (err) {
    console.error("POST /api/onboarding/documents/versions/[versionId]/request-revision error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to submit revision request.",
      500
    );
  }
}
