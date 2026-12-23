import { NextRequest } from "next/server";
import { Types } from "mongoose";
import dbConnect from "@/lib/mongodb";
import {
  DocumentApproval,
  DocumentVersion,
  ProjectDocument,
} from "@/models/onboarding/documents";
import {
  canAccessClientRequest,
  resolveOnboardingActor,
} from "@/lib/onboarding/auth";
import { apiFail, apiOk } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Document not found.", 404);
    }

    await dbConnect();
    const actor = await resolveOnboardingActor();
    if (actor.role === "guest") {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Authentication required.", 401);
    }

    const doc =
      (await ProjectDocument.findById(id).lean()) ||
      (await ProjectDocument.findOne({ requestId: id }).lean());

    if (!doc) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Document not found.", 404);
    }

    if (!canAccessClientRequest({ clientId: doc.clientId }, actor)) {
      return apiFail(ONBOARDING_ERROR_CODES.FORBIDDEN, "Access denied.", 403);
    }

    const [versions, approvals] = await Promise.all([
      DocumentVersion.find({ projectDocumentId: doc._id })
        .sort({ versionNumber: -1 })
        .lean(),
      DocumentApproval.find({ projectDocumentId: doc._id })
        .sort({ actedAt: -1 })
        .lean(),
    ]);

    const visibleVersions = versions
      .filter((v) => actor.role === "admin" || v.state !== "DRAFT")
      .map((v) => ({
        id: String(v._id),
        documentCode: v.documentCode,
        versionNumber: v.versionNumber,
        templateKey: v.templateKey,
        language: v.language,
        state: v.state,
        contentHash: v.contentHash,
        pdfSha256: v.pdfSha256,
        issueDateIso: v.issueDateIso,
        publishedAt: v.publishedAt,
        isCurrent: String(v._id) === String(doc.currentVersionId),
        downloadUrl: `/api/onboarding/documents/versions/${String(v._id)}/download`,
        renderedBlocks: v.renderedBlocks,
      }));

    return apiOk({
      document: {
        id: String(doc._id),
        documentCode: doc.documentCode,
        requestId: String(doc.requestId),
        quoteVersionId: String(doc.quoteVersionId),
        templateKey: doc.templateKey,
        currentVersionNumber: doc.currentVersionNumber,
      },
      versions: visibleVersions,
      approvals: approvals.map((a) => ({
        id: String(a._id),
        documentVersionId: String(a.documentVersionId),
        outcome: a.outcome,
        typedName: a.typedName,
        typedRole: a.typedRole,
        note: a.note,
        actedAt: a.actedAt,
      })),
    });
  } catch (err) {
    console.error("GET /api/onboarding/documents/[id] error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to load document.", 500);
  }
}
