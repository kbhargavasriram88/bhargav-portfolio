import { Types } from "mongoose";
import WebsiteRequest from "@/models/WebsiteRequest";
import { DevelopmentClient } from "@/models/onboarding/core";
import { Quotation, QuoteVersion } from "@/models/onboarding/quotes";
import { PaymentEvidence } from "@/models/onboarding/payments";
import {
  DocumentApproval,
  DocumentVersion,
  ProjectDocument,
} from "@/models/onboarding/documents";
import { DevelopmentProject, ProjectMilestone } from "@/models/onboarding/projects";
import {
  buildDefaultProjectMilestones,
  evaluateProjectActivationEligibility,
} from "@/lib/onboarding/activation-service";
import { computeVerifiedAdvanceSummary } from "@/lib/onboarding/payment-service";
import { enqueueNotification } from "@/lib/onboarding/notification-service";
import { runInTransaction } from "@/lib/onboarding/transactions";
import { generateProjectCode } from "@/lib/onboarding/codes";
import { recordActivityEvent } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

export interface AtomicActivationResult {
  ok: boolean;
  status: number;
  alreadyActive?: boolean;
  project?: Record<string, unknown> | null;
  errorCode?: string;
  errorMessage?: string;
  blockers?: Array<{ code: string; message: string }>;
}

/**
 * Shared atomic, transactional project activation executor (SRS §5.3).
 * Invoked automatically after eligible client document approval AND
 * available to admins as an authorized manual recovery action.
 */
export async function executeAtomicProjectActivation(params: {
  requestId: string;
  actorId: string;
  actorRole: "admin" | "development_client" | "system";
}): Promise<AtomicActivationResult> {
  if (!Types.ObjectId.isValid(params.requestId)) {
    return {
      ok: false,
      status: 404,
      errorCode: ONBOARDING_ERROR_CODES.NOT_FOUND,
      errorMessage: "Request not found.",
    };
  }

  const requestDoc = await WebsiteRequest.findById(params.requestId).lean();
  if (!requestDoc || !requestDoc.clientId) {
    return {
      ok: false,
      status: 404,
      errorCode: ONBOARDING_ERROR_CODES.NOT_FOUND,
      errorMessage: "Request not found.",
    };
  }

  const [existingProject, quotation, projectDoc, clientProfile] = await Promise.all([
    DevelopmentProject.findOne({ requestId: requestDoc._id }).lean(),
    Quotation.findOne({ requestId: requestDoc._id }).lean(),
    ProjectDocument.findOne({ requestId: requestDoc._id }).sort({ updatedAt: -1 }).lean(),
    DevelopmentClient.findById(requestDoc.clientId).lean(),
  ]);

  if (existingProject) {
    return {
      ok: true,
      status: 200,
      alreadyActive: true,
      project: existingProject as unknown as Record<string, unknown>,
    };
  }

  const currentQuote = quotation?.currentVersionId
    ? await QuoteVersion.findById(quotation.currentVersionId).lean()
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

  const currentDocVer = projectDoc?.currentVersionId
    ? await DocumentVersion.findById(projectDoc.currentVersionId).lean()
    : null;

  const approvalRecord = currentDocVer
    ? await DocumentApproval.findOne({
        documentVersionId: currentDocVer._id,
        outcome: "APPROVED",
      }).lean()
    : null;

  const check = evaluateProjectActivationEligibility({
    requestWorkflowState: requestDoc.workflowState || "SUBMITTED",
    quoteVersionId: currentQuote ? String(currentQuote._id) : null,
    quoteState: currentQuote?.state || null,
    quoteSuperseded: Boolean(currentQuote?.supersededByVersionId),
    quoteRequiresCustomQuote: Boolean(
      currentQuote?.pricingSnapshot?.requiresCustomQuote
    ),
    advanceDuePaise: currentQuote?.pricingSnapshot?.advanceDuePaise ?? 1,
    verifiedAdvancePaise: advanceSummary?.verifiedTotalPaise ?? 0,
    documentReleasedByAdmin: Boolean(projectDoc?.releasedByAdminAt),
    documentVersionId: currentDocVer ? String(currentDocVer._id) : null,
    documentState: currentDocVer?.state || null,
    documentIsCurrentVersion:
      Boolean(projectDoc?.currentVersionId) &&
      Boolean(currentDocVer) &&
      String(projectDoc?.currentVersionId) === String(currentDocVer?._id),
    documentSuperseded: Boolean(currentDocVer?.supersededByVersionId),
    documentQuoteVersionId: currentDocVer
      ? String(currentDocVer.quoteVersionId)
      : null,
    approvalExistsOnCurrentVersion: Boolean(approvalRecord),
    existingProjectId: null,
  });

  if (!check.eligible) {
    return {
      ok: false,
      status: 409,
      errorCode: check.blockers[0]?.code || ONBOARDING_ERROR_CODES.CONFLICT,
      errorMessage: check.blockers.map((b) => b.message).join(" "),
      blockers: check.blockers,
    };
  }

  const now = new Date();
  const actorObjId = Types.ObjectId.isValid(params.actorId)
    ? new Types.ObjectId(params.actorId)
    : null;

  let project: Record<string, unknown> | null = null;
  let racedAlreadyActive = false;

  try {
    project = (await runInTransaction(async (session) => {
      const sessionOpt = session ? { session } : {};
      const [txExisting, txPayments, txDocVer] = await Promise.all([
        DevelopmentProject.findOne({ requestId: requestDoc._id })
          .session(session || null)
          .lean(),
        PaymentEvidence.find({ quoteVersionId: currentQuote!._id })
          .session(session || null)
          .lean(),
        DocumentVersion.findById(currentDocVer!._id)
          .session(session || null)
          .lean(),
      ]);

      if (txExisting) {
        racedAlreadyActive = true;
        return txExisting;
      }

      const txAdvance = computeVerifiedAdvanceSummary(
        currentQuote!.pricingSnapshot.advanceDuePaise,
        currentQuote!.pricingSnapshot.finalDevelopmentTotalPaise,
        txPayments.map((p) => ({
          state: p.state,
          reportedAmountPaise: p.reportedAmountPaise,
          verifiedAmountPaise: p.verifiedAmountPaise ?? null,
        }))
      );

      if (!txAdvance.advanceMet) {
        throw new Error("TX_CONFLICT:ADVANCE_NOT_VERIFIED");
      }
      if (!txDocVer || txDocVer.state !== "APPROVED" || txDocVer.supersededByVersionId) {
        throw new Error("TX_CONFLICT:DOCUMENT_STALE");
      }

      const [created] = await DevelopmentProject.create(
        [
          {
            projectCode: generateProjectCode(now),
            requestId: requestDoc._id,
            clientId: requestDoc.clientId,
            quoteVersionId: currentQuote!._id,
            documentVersionId: currentDocVer!._id,
            title: requestDoc.project_title || "Custom Website Project",
            businessName:
              requestDoc.business_name ||
              clientProfile?.organizationName ||
              "Client",
            status: "ACTIVE",
            kickoffDate: now,
            activatedAt: now,
            activatedBy: actorObjId,
            activationAudit: {
              verifiedAdvancePaise: txAdvance.verifiedTotalPaise,
              advanceDuePaise: currentQuote!.pricingSnapshot.advanceDuePaise,
              documentHash: txDocVer.contentHash,
              quoteChecksum: currentQuote!.checksum,
            },
          },
        ],
        sessionOpt
      );

      const defaults = buildDefaultProjectMilestones(now).map((m) => ({
        ...m,
        projectId: created._id,
      }));
      await ProjectMilestone.insertMany(defaults, sessionOpt);

      if (clientProfile) {
        await enqueueNotification({
          dedupKey: `project-activated-email:${String(created._id)}`,
          recipientClientId: String(clientProfile._id),
          recipientEmail: clientProfile.email,
          channel: "EMAIL",
          eventType: "PROJECT_ACTIVATED",
          subject: `Project Activated: ${created.projectCode}`,
          bodyText: `Your project "${created.title}" is now active. Track milestones in your client portal.`,
          actionUrl: `/client-portal/dashboard`,
          session,
        });
        await enqueueNotification({
          dedupKey: `project-activated-inapp:${String(created._id)}`,
          recipientClientId: String(clientProfile._id),
          channel: "IN_APP",
          eventType: "PROJECT_ACTIVATED",
          subject: `Project Activated: ${created.projectCode}`,
          bodyText: `Your project "${created.title}" is now active with initial milestones.`,
          actionUrl: `/client-portal/dashboard`,
          session,
        });
      }

      return created;
    })) as unknown as Record<string, unknown>;
  } catch (err: unknown) {
    if (err instanceof Error && err.message.startsWith("TX_CONFLICT:")) {
      const code = err.message.split(":")[1] || ONBOARDING_ERROR_CODES.CONFLICT;
      return {
        ok: false,
        status: 409,
        errorCode: code,
        errorMessage:
          "Concurrent state change invalidated project activation prerequisites.",
      };
    }
    if ((err as { code?: number })?.code === 11000) {
      const raced = await DevelopmentProject.findOne({
        requestId: requestDoc._id,
      }).lean();
      return {
        ok: true,
        status: 200,
        alreadyActive: true,
        project: raced as unknown as Record<string, unknown>,
      };
    }
    throw err;
  }

  if (racedAlreadyActive) {
    return {
      ok: true,
      status: 200,
      alreadyActive: true,
      project,
    };
  }

  await recordActivityEvent({
    actorId: params.actorId,
    actorRole: params.actorRole,
    entityType: "DevelopmentProject",
    entityId: String(project?._id || ""),
    action: "PROJECT_ACTIVATED",
    fromState: "READY",
    toState: "ACTIVE",
    metadata: {
      projectCode: project?.projectCode,
      requestId: String(requestDoc._id),
      trigger: params.actorRole === "development_client" ? "AUTO_ON_DOC_APPROVAL" : "ADMIN_RECOVERY",
    },
  });

  return {
    ok: true,
    status: 201,
    alreadyActive: false,
    project,
  };
}
