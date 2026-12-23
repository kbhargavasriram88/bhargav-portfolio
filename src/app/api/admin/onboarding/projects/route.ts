import { NextRequest } from "next/server";
import { Types } from "mongoose";
import { z } from "zod";
import dbConnect from "@/lib/mongodb";
import WebsiteRequest from "@/models/WebsiteRequest";
import {
  DevelopmentClient,
  OnboardingActivityEvent,
} from "@/models/onboarding/core";
import { Quotation, QuoteVersion } from "@/models/onboarding/quotes";
import { PaymentEvidence } from "@/models/onboarding/payments";
import {
  DocumentApproval,
  DocumentVersion,
  ProjectDocument,
} from "@/models/onboarding/documents";
import {
  DevelopmentProject,
  NotificationOutbox,
  PROJECT_MILESTONE_STATUSES,
  ProjectChangeRequest,
  ProjectCommunication,
  ProjectMilestone,
} from "@/models/onboarding/projects";
import { getAdminSession } from "@/lib/onboarding/auth";
import { evaluateProjectActivationEligibility } from "@/lib/onboarding/activation-service";
import { executeAtomicProjectActivation } from "@/lib/onboarding/activation-executor";
import { computeVerifiedAdvanceSummary } from "@/lib/onboarding/payment-service";
import { dispatchPendingOutbox } from "@/lib/onboarding/notification-service";
import {
  apiFail,
  apiOk,
  executeIdempotent,
  recordActivityEvent,
} from "@/lib/onboarding/api-helpers";
import { DEV_PROJECT_STATES, ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

const adminProjectActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("activate"),
    requestId: z.string(),
  }),
  z.object({
    action: z.literal("update_project_status"),
    projectId: z.string(),
    status: z.enum(DEV_PROJECT_STATES),
    holdReason: z.string().trim().max(1000).optional().default(""),
  }),
  z.object({
    action: z.literal("upsert_milestone"),
    projectId: z.string(),
    milestoneId: z.string().optional(),
    sequence: z.number().int().min(1),
    title: z.string().trim().min(2).max(200),
    description: z.string().trim().max(1500).optional().default(""),
    targetDate: z.string().datetime().nullable().optional().default(null),
    acceptanceCriteria: z.string().trim().max(1000).optional().default(""),
    status: z.enum(PROJECT_MILESTONE_STATUSES).optional().default("PENDING"),
    progressPercent: z.number().int().min(0).max(100).optional().default(0),
  }),
  z.object({
    action: z.literal("decide_change_request"),
    changeRequestId: z.string(),
    state: z.enum(["UNDER_REVIEW", "APPROVED", "REJECTED"]),
    adminNote: z.string().trim().max(1000).optional().default(""),
  }),
  z.object({
    action: z.literal("send_client_message"),
    clientId: z.string(),
    projectId: z.string().optional(),
    requestId: z.string().optional(),
    message: z.string().trim().min(1).max(4000),
  }),
  z.object({
    action: z.literal("dispatch_outbox"),
  }),
]);

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Admin access required.", 401);
    }

    await dbConnect();
    const [
      clients,
      projects,
      milestones,
      changeRequests,
      communications,
      notifications,
      activity,
      dynamicRequests,
      quotations,
      projectDocs,
    ] = await Promise.all([
      DevelopmentClient.find().sort({ createdAt: -1 }).limit(100).lean(),
      DevelopmentProject.find().sort({ createdAt: -1 }).limit(100).lean(),
      ProjectMilestone.find().sort({ projectId: 1, sequence: 1 }).limit(300).lean(),
      ProjectChangeRequest.find().sort({ createdAt: -1 }).limit(100).lean(),
      ProjectCommunication.find().sort({ createdAt: -1 }).limit(100).lean(),
      NotificationOutbox.find().sort({ createdAt: -1 }).limit(100).lean(),
      OnboardingActivityEvent.find().sort({ createdAt: -1 }).limit(100).lean(),
      WebsiteRequest.find({ onboardingMode: "DYNAMIC_V2" })
        .sort({ createdAt: -1 })
        .limit(100)
        .select("_id requestCode reference_id clientId business_name project_title workflowState createdAt")
        .lean(),
      Quotation.find().lean(),
      ProjectDocument.find().sort({ updatedAt: -1 }).lean(),
    ]);

    const activeProjectRequestIds = new Set(projects.map((p) => String(p.requestId)));
    const clientMap = new Map(clients.map((c) => [String(c._id), c]));
    const quoteByReq = new Map(quotations.map((q) => [String(q.requestId), q]));
    const docByReq = new Map<string, (typeof projectDocs)[number]>();
    for (const d of projectDocs) {
      const k = String(d.requestId);
      if (!docByReq.has(k)) docByReq.set(k, d);
    }

    const activationCandidates = await Promise.all(
      dynamicRequests
        .filter((r) => !activeProjectRequestIds.has(String(r._id)))
        .slice(0, 50)
        .map(async (r) => {
          const reqId = String(r._id);
          const q = quoteByReq.get(reqId);
          const d = docByReq.get(reqId);
          const currentQuote = q?.currentVersionId
            ? await QuoteVersion.findById(q.currentVersionId).lean()
            : null;
          const payments = currentQuote
            ? await PaymentEvidence.find({ quoteVersionId: currentQuote._id }).lean()
            : [];
          const advanceSummary = currentQuote
            ? computeVerifiedAdvanceSummary(
                currentQuote.pricingSnapshot.advanceDuePaise,
                currentQuote.pricingSnapshot.finalDevelopmentTotalPaise,
                payments.map((p) => ({
                  state: p.state,
                  reportedAmountPaise: p.reportedAmountPaise,
                  verifiedAmountPaise: p.verifiedAmountPaise ?? null,
                }))
              )
            : null;
          const currentDocVer = d?.currentVersionId
            ? await DocumentVersion.findById(d.currentVersionId).lean()
            : null;
          const approval = currentDocVer
            ? await DocumentApproval.findOne({
                documentVersionId: currentDocVer._id,
                outcome: "APPROVED",
              }).lean()
            : null;

          const check = evaluateProjectActivationEligibility({
            requestWorkflowState: r.workflowState || "SUBMITTED",
            quoteVersionId: currentQuote ? String(currentQuote._id) : null,
            quoteState: currentQuote?.state || null,
            quoteSuperseded: Boolean(currentQuote?.supersededByVersionId),
            quoteRequiresCustomQuote: Boolean(
              currentQuote?.pricingSnapshot?.requiresCustomQuote
            ),
            advanceDuePaise: currentQuote?.pricingSnapshot?.advanceDuePaise ?? 1,
            verifiedAdvancePaise: advanceSummary?.verifiedTotalPaise ?? 0,
            documentReleasedByAdmin: Boolean(d?.releasedByAdminAt),
            documentVersionId: currentDocVer ? String(currentDocVer._id) : null,
            documentState: currentDocVer?.state || null,
            documentIsCurrentVersion:
              Boolean(d?.currentVersionId) &&
              Boolean(currentDocVer) &&
              String(d?.currentVersionId) === String(currentDocVer?._id),
            documentSuperseded: Boolean(currentDocVer?.supersededByVersionId),
            documentQuoteVersionId: currentDocVer
              ? String(currentDocVer.quoteVersionId)
              : null,
            approvalExistsOnCurrentVersion: Boolean(approval),
            existingProjectId: null,
          });

          const cli = r.clientId ? clientMap.get(String(r.clientId)) : null;
          return {
            requestId: reqId,
            requestCode: r.requestCode || r.reference_id || reqId,
            clientCode: cli?.clientCode || "",
            clientName: cli?.fullName || "",
            businessName: r.business_name || "",
            projectTitle: r.project_title || "Website Request",
            workflowState: r.workflowState || "SUBMITTED",
            quoteCode: currentQuote?.quoteCode || null,
            quoteState: currentQuote?.state || null,
            advanceMet: Boolean(advanceSummary?.advanceMet),
            documentCode: currentDocVer?.documentCode || null,
            documentState: currentDocVer?.state || null,
            eligible: check.eligible,
            blockers: check.blockers,
          };
        })
    );

    return apiOk({
      clients,
      projects,
      milestones,
      changeRequests,
      communications,
      notifications,
      activity,
      activationCandidates,
    });
  } catch (err) {
    console.error("GET /api/admin/onboarding/projects error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to load project workspace.", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Admin access required.", 401);
    }

    const body = await req.json().catch(() => null);
    const parsed = adminProjectActionSchema.safeParse(body);
    if (!parsed.success) {
      return apiFail(ONBOARDING_ERROR_CODES.VALIDATION_ERROR, "Invalid project action payload.", 400);
    }

    await dbConnect();
    const adminObjId = new Types.ObjectId(admin.userId);
    const payload = parsed.data;

    if (payload.action === "activate") {
      if (!Types.ObjectId.isValid(payload.requestId)) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Request not found.", 404);
      }

      const idempotencyKey = req.headers.get("idempotency-key");
      return executeIdempotent({
        idempotencyKey,
        scope: `activate-project:${payload.requestId}`,
        actorKey: admin.userId,
        requestPayload: payload,
        handler: async () => {
          const result = await executeAtomicProjectActivation({
            requestId: payload.requestId,
            actorId: admin.userId,
            actorRole: "admin",
          });
          if (!result.ok) {
            return {
              status: result.status,
              body: {
                success: false,
                error: {
                  code: result.errorCode || ONBOARDING_ERROR_CODES.CONFLICT,
                  message: result.errorMessage || "Activation blocked.",
                },
              },
            };
          }
          return {
            status: result.status,
            body: {
              success: true,
              data: {
                project: result.project,
                alreadyActive: Boolean(result.alreadyActive),
              },
            },
          };
        },
      });
    }

    if (payload.action === "update_project_status") {
      if (!Types.ObjectId.isValid(payload.projectId)) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Project not found.", 404);
      }
      const existing = await DevelopmentProject.findById(payload.projectId);
      if (!existing) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Project not found.", 404);
      }
      const prev = existing.status;
      existing.status = payload.status;
      existing.holdReason = payload.holdReason;
      await existing.save();

      await recordActivityEvent({
        actorId: admin.userId,
        actorRole: "admin",
        entityType: "DevelopmentProject",
        entityId: String(existing._id),
        action: "PROJECT_STATUS_UPDATED",
        fromState: prev,
        toState: payload.status,
        reason: payload.holdReason,
      });

      return apiOk({ project: existing });
    }

    if (payload.action === "upsert_milestone") {
      if (!Types.ObjectId.isValid(payload.projectId)) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Project not found.", 404);
      }
      const milestone =
        payload.milestoneId && Types.ObjectId.isValid(payload.milestoneId)
          ? await ProjectMilestone.findByIdAndUpdate(
              payload.milestoneId,
              {
                $set: {
                  sequence: payload.sequence,
                  title: payload.title,
                  description: payload.description,
                  targetDate: payload.targetDate ? new Date(payload.targetDate) : null,
                  acceptanceCriteria: payload.acceptanceCriteria,
                  status: payload.status,
                  progressPercent: payload.progressPercent,
                },
              },
              { returnDocument: "after" }
            )
          : await ProjectMilestone.create({
              projectId: new Types.ObjectId(payload.projectId),
              sequence: payload.sequence,
              title: payload.title,
              description: payload.description,
              targetDate: payload.targetDate ? new Date(payload.targetDate) : null,
              acceptanceCriteria: payload.acceptanceCriteria,
              status: payload.status,
              progressPercent: payload.progressPercent,
            });

      return apiOk({ milestone }, payload.milestoneId ? 200 : 201);
    }

    if (payload.action === "decide_change_request") {
      if (!Types.ObjectId.isValid(payload.changeRequestId)) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Change request not found.", 404);
      }
      const cr = await ProjectChangeRequest.findByIdAndUpdate(
        payload.changeRequestId,
        {
          $set: {
            state: payload.state,
            adminNote: payload.adminNote,
            decidedBy: adminObjId,
            decidedAt: new Date(),
          },
        },
        { returnDocument: "after" }
      );
      if (!cr) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Change request not found.", 404);
      }
      await recordActivityEvent({
        actorId: admin.userId,
        actorRole: "admin",
        entityType: "ProjectChangeRequest",
        entityId: String(cr._id),
        action: `CHANGE_REQUEST_${payload.state}`,
        toState: payload.state,
        reason: payload.adminNote,
      });
      return apiOk({ changeRequest: cr });
    }

    if (payload.action === "send_client_message") {
      if (!Types.ObjectId.isValid(payload.clientId)) {
        return apiFail(ONBOARDING_ERROR_CODES.VALIDATION_ERROR, "Valid clientId required.", 400);
      }
      const comm = await ProjectCommunication.create({
        clientId: new Types.ObjectId(payload.clientId),
        projectId:
          payload.projectId && Types.ObjectId.isValid(payload.projectId)
            ? new Types.ObjectId(payload.projectId)
            : null,
        requestId:
          payload.requestId && Types.ObjectId.isValid(payload.requestId)
            ? new Types.ObjectId(payload.requestId)
            : null,
        senderRole: "admin",
        senderUserId: adminObjId,
        senderName: admin.name,
        message: payload.message,
        readByAdmin: true,
        readByClient: false,
      });
      return apiOk({ communication: comm }, 201);
    }

    // dispatch_outbox
    const result = await dispatchPendingOutbox(25);
    return apiOk(result);
  } catch (err) {
    console.error("POST /api/admin/onboarding/projects error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to process project action.", 500);
  }
}
