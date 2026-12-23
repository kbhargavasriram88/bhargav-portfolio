import { NextRequest } from "next/server";
import { Types } from "mongoose";
import { z } from "zod";
import dbConnect from "@/lib/mongodb";
import {
  DocumentApproval,
  DocumentVersion,
  ProjectDocument,
} from "@/models/onboarding/documents";
import { QuoteVersion } from "@/models/onboarding/quotes";
import {
  canAccessClientRequest,
  getActiveDevClientSession,
} from "@/lib/onboarding/auth";
import { canClientApproveDocumentVersion } from "@/lib/onboarding/document-service";
import { executeAtomicProjectActivation } from "@/lib/onboarding/activation-executor";
import { runInTransaction } from "@/lib/onboarding/transactions";
import {
  apiFail,
  executeIdempotent,
  recordActivityEvent,
} from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

const approveSchema = z.object({
  consentChecked: z.literal(true),
  typedName: z.string().trim().min(2).max(150),
  typedRole: z.string().trim().min(2).max(100).default("Authorized Representative"),
  typedSignatureText: z.string().trim().max(150).optional().default(""),
  declarationVersion: z.string().trim().min(1).max(60).default("approval-v1"),
  expectedContentHash: z.string().trim().min(8).max(128).optional(),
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
    const parsed = approveSchema.safeParse(body);
    if (!parsed.success) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "Explicit consent checkbox, typed name, and role are required to approve.",
        400
      );
    }

    await dbConnect();
    const idempotencyKey = req.headers.get("idempotency-key");

    return executeIdempotent({
      idempotencyKey,
      scope: `approve-document:${versionId}`,
      actorKey: client.clientId,
      requestPayload: { versionId, ...parsed.data },
      handler: async () => {
        const version = await DocumentVersion.findById(versionId);
        if (!version) {
          return {
            status: 404,
            body: {
              success: false,
              error: {
                code: ONBOARDING_ERROR_CODES.NOT_FOUND,
                message: "Document version not found.",
              },
            },
          };
        }

        if (!canAccessClientRequest({ clientId: version.clientId }, client)) {
          return {
            status: 403,
            body: {
              success: false,
              error: {
                code: ONBOARDING_ERROR_CODES.FORBIDDEN,
                message: "Access denied.",
              },
            },
          };
        }

        // Idempotent replay when already approved
        if (version.state === "APPROVED") {
          const existing = await DocumentApproval.findOne({
            documentVersionId: version._id,
            outcome: "APPROVED",
          }).lean();
          return {
            status: 200,
            body: {
              success: true,
              data: {
                alreadyApproved: true,
                documentVersionId: String(version._id),
                state: "APPROVED",
                approvalId: existing ? String(existing._id) : null,
                actedAt: existing?.actedAt || null,
              },
            },
          };
        }

        const [projectDoc, quoteVer] = await Promise.all([
          ProjectDocument.findById(version.projectDocumentId).lean(),
          QuoteVersion.findById(version.quoteVersionId).lean(),
        ]);

        const check = canClientApproveDocumentVersion({
          state: version.state,
          supersededByVersionId: version.supersededByVersionId
            ? String(version.supersededByVersionId)
            : null,
          isCurrentVersion:
            Boolean(projectDoc) && String(projectDoc?.currentVersionId) === String(version._id),
          quoteState: quoteVer?.state || "VOID",
          quoteSupersededByVersionId: quoteVer?.supersededByVersionId
            ? String(quoteVer.supersededByVersionId)
            : null,
          expectedHash: parsed.data.expectedContentHash,
          actualHash: version.contentHash,
        });

        if (!check.allowed) {
          return {
            status: 409,
            body: {
              success: false,
              error: {
                code: check.code || ONBOARDING_ERROR_CODES.DOCUMENT_STALE,
                message: check.message || "Document version cannot be approved.",
              },
            },
          };
        }

        const now = new Date();
        const txApprove = await runInTransaction(async (session) => {
          const sessionOpt = session ? { session } : {};
          const updated = await DocumentVersion.findOneAndUpdate(
            { _id: version._id, state: "PUBLISHED" },
            { $set: { state: "APPROVED" } },
            { returnDocument: "after", ...sessionOpt }
          );
          if (!updated) {
            return { conflict: true as const };
          }

          const [approval] = await DocumentApproval.create(
            [
              {
                documentVersionId: updated._id,
                projectDocumentId: updated.projectDocumentId,
                quoteVersionId: updated.quoteVersionId,
                requestId: updated.requestId,
                clientId: new Types.ObjectId(client.clientId),
                userId: new Types.ObjectId(client.userId),
                outcome: "APPROVED",
                declarationVersion: parsed.data.declarationVersion,
                consentChecked: true,
                typedName: parsed.data.typedName,
                typedRole: parsed.data.typedRole,
                typedSignatureText:
                  parsed.data.typedSignatureText || parsed.data.typedName,
                documentHashAtAction: updated.contentHash,
                actedAt: now,
              },
            ],
            sessionOpt
          );

          return { conflict: false as const, updated, approval };
        });

        if (txApprove.conflict) {
          return {
            status: 409,
            body: {
              success: false,
              error: {
                code: ONBOARDING_ERROR_CODES.CONFLICT,
                message: "Document state changed concurrently. Reload and retry.",
              },
            },
          };
        }

        const { updated, approval } = txApprove;

        await recordActivityEvent({
          actorId: client.userId,
          actorRole: "development_client",
          entityType: "DocumentVersion",
          entityId: String(updated._id),
          action: "DOCUMENT_APPROVED",
          fromState: "PUBLISHED",
          toState: "APPROVED",
          metadata: {
            documentCode: updated.documentCode,
            versionNumber: updated.versionNumber,
            contentHash: updated.contentHash,
          },
        });

        // SRS §5.3: Eligible verified document approval automatically triggers idempotent project activation
        let autoActivation: {
          activated: boolean;
          projectCode?: string;
          alreadyActive?: boolean;
          blockers?: Array<{ code: string; message: string }>;
        } = { activated: false };

        try {
          const act = await executeAtomicProjectActivation({
            requestId: String(updated.requestId),
            actorId: client.userId,
            actorRole: "development_client",
          });
          if (act.ok && act.project) {
            autoActivation = {
              activated: true,
              projectCode: String(act.project.projectCode || ""),
              alreadyActive: Boolean(act.alreadyActive),
            };
          } else if (act.blockers) {
            autoActivation = { activated: false, blockers: act.blockers };
          }
        } catch (actErr) {
          console.error("Auto-activation after document approval failed (recoverable by admin):", actErr);
        }

        return {
          status: 200,
          body: {
            success: true,
            data: {
              documentVersionId: String(updated._id),
              approvalId: String(approval._id),
              state: "APPROVED",
              documentHashAtAction: updated.contentHash,
              actedAt: now.toISOString(),
              autoActivation,
            },
          },
        };
      },
    });
  } catch (err) {
    console.error("POST /api/onboarding/documents/versions/[versionId]/approve error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to record document approval.",
      500
    );
  }
}
