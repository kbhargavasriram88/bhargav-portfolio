import { NextRequest } from "next/server";
import { Types } from "mongoose";
import { z } from "zod";
import dbConnect from "@/lib/mongodb";
import WebsiteRequest from "@/models/WebsiteRequest";
import { DevelopmentClient, OnboardingDraft } from "@/models/onboarding/core";
import { PricingDisclosure } from "@/models/onboarding/commercial";
import { Quotation, QuoteVersion } from "@/models/onboarding/quotes";
import { PaymentEvidence, Receipt } from "@/models/onboarding/payments";
import { DocumentVersion, ProjectDocument } from "@/models/onboarding/documents";
import {
  DevelopmentProject,
  NotificationOutbox,
  ProjectChangeRequest,
  ProjectCommunication,
  ProjectMilestone,
} from "@/models/onboarding/projects";
import { getActiveDevClientSession } from "@/lib/onboarding/auth";
import {
  resolvePricingAudience,
  serializePricingForAudience,
} from "@/lib/onboarding/redaction";
import { apiFail, apiOk, recordActivityEvent } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

const portalPostSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update_profile"),
    fullName: z.string().trim().min(2).max(150).optional(),
    authorizedRepresentative: z.string().trim().max(150).optional(),
    organizationName: z.string().trim().max(200).optional(),
    phone: z.string().trim().max(30).optional(),
    whatsapp: z.string().trim().max(30).optional(),
    location: z.string().trim().max(250).optional(),
    preferredLanguage: z.enum(["en", "te"]).optional(),
    themePreference: z.enum(["system", "light", "dark"]).optional(),
    emailUpdates: z.boolean().optional(),
    whatsappOptIn: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("create_change_request"),
    projectId: z.string(),
    title: z.string().trim().min(3).max(200),
    description: z.string().trim().min(10).max(3000),
  }),
  z.object({
    action: z.literal("send_support_message"),
    projectId: z.string().optional(),
    requestId: z.string().optional(),
    message: z.string().trim().min(2).max(4000),
  }),
]);

export async function GET() {
  try {
    const client = await getActiveDevClientSession();
    if (!client) {
      return apiFail(
        ONBOARDING_ERROR_CODES.UNAUTHORIZED,
        "Verified development client sign-in is required.",
        401
      );
    }

    await dbConnect();
    const clientObjId = new Types.ObjectId(client.clientId);

    const [
      profile,
      drafts,
      requests,
      disclosures,
      quotations,
      quoteVersions,
      payments,
      receipts,
      documents,
      docVersions,
      projects,
      changeRequests,
      communications,
      notifications,
    ] = await Promise.all([
      DevelopmentClient.findById(clientObjId).lean(),
      OnboardingDraft.find({ clientId: clientObjId, status: "ACTIVE" })
        .select("-guestSessionHash")
        .sort({ updatedAt: -1 })
        .lean(),
      WebsiteRequest.find({ clientId: clientObjId }).sort({ createdAt: -1 }).lean(),
      PricingDisclosure.find({ clientId: clientObjId }).lean(),
      Quotation.find({ clientId: clientObjId }).sort({ updatedAt: -1 }).lean(),
      QuoteVersion.find({ clientId: clientObjId, state: { $ne: "DRAFT" } })
        .sort({ versionNumber: -1 })
        .lean(),
      PaymentEvidence.find({ clientId: clientObjId }).sort({ createdAt: -1 }).lean(),
      Receipt.find({ clientId: clientObjId }).sort({ createdAt: -1 }).lean(),
      ProjectDocument.find({ clientId: clientObjId }).sort({ updatedAt: -1 }).lean(),
      DocumentVersion.find({ clientId: clientObjId, state: { $ne: "DRAFT" } })
        .sort({ versionNumber: -1 })
        .lean(),
      DevelopmentProject.find({ clientId: clientObjId }).sort({ createdAt: -1 }).lean(),
      ProjectChangeRequest.find({ clientId: clientObjId }).sort({ createdAt: -1 }).lean(),
      ProjectCommunication.find({ clientId: clientObjId }).sort({ createdAt: -1 }).limit(100).lean(),
      NotificationOutbox.find({ recipientClientId: clientObjId })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
    ]);

    const projectIds = projects.map((p) => p._id);
    const milestones = projectIds.length
      ? await ProjectMilestone.find({ projectId: { $in: projectIds } })
          .sort({ sequence: 1 })
          .lean()
      : [];

    const disclosureByRequest = new Map(
      disclosures.map((d) => [String(d.requestId), d.state])
    );

    const redactedQuoteVersions = quoteVersions.map((qv) => {
      const discState = disclosureByRequest.get(String(qv.requestId)) ?? null;
      const audience = resolvePricingAudience({
        actorRole: "development_client",
        actorClientId: client.clientId,
        requestClientId: String(qv.clientId),
        disclosureState: discState,
      });
      return {
        id: String(qv._id),
        quotationId: String(qv.quotationId),
        requestId: String(qv.requestId),
        quoteCode: qv.quoteCode,
        versionNumber: qv.versionNumber,
        state: qv.state,
        validUntil: qv.validUntil,
        issuedAt: qv.issuedAt,
        acceptedAt: qv.acceptedAt,
        termsVersion: qv.termsVersion,
        termsSummary: qv.termsSummary,
        acceptUrl: `/api/onboarding/quotes/versions/${String(qv._id)}/accept`,
        paymentInstructionsUrl: `/api/onboarding/quotes/versions/${String(qv._id)}/payment-instructions`,
        pricing: serializePricingForAudience(
          qv.pricingSnapshot,
          audience,
          discState ?? "NOT_REQUESTED"
        ),
      };
    });

    return apiOk({
      profile,
      drafts,
      requests,
      disclosures,
      quotations,
      quoteVersions: redactedQuoteVersions,
      payments,
      receipts,
      documents,
      docVersions: docVersions.map((dv) => ({
        id: String(dv._id),
        projectDocumentId: String(dv.projectDocumentId),
        documentCode: dv.documentCode,
        versionNumber: dv.versionNumber,
        state: dv.state,
        contentHash: dv.contentHash,
        downloadUrl: `/api/onboarding/documents/versions/${String(dv._id)}/download`,
        reviewUrl: `/client-portal/documents/${String(dv.projectDocumentId)}`,
      })),
      projects,
      milestones,
      changeRequests,
      communications,
      notifications,
    });
  } catch (err) {
    console.error("GET /api/onboarding/portal error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to load client portal.", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const client = await getActiveDevClientSession();
    if (!client) {
      return apiFail(
        ONBOARDING_ERROR_CODES.UNAUTHORIZED,
        "Verified development client sign-in is required.",
        401
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = portalPostSchema.safeParse(body);
    if (!parsed.success) {
      return apiFail(ONBOARDING_ERROR_CODES.VALIDATION_ERROR, "Invalid portal action.", 400);
    }

    await dbConnect();
    const clientObjId = new Types.ObjectId(client.clientId);
    const userObjId = new Types.ObjectId(client.userId);
    const payload = parsed.data;

    if (payload.action === "update_profile") {
      const setFields: Record<string, unknown> = {};
      if (payload.fullName !== undefined) setFields.fullName = payload.fullName;
      if (payload.authorizedRepresentative !== undefined)
        setFields.authorizedRepresentative = payload.authorizedRepresentative;
      if (payload.organizationName !== undefined)
        setFields.organizationName = payload.organizationName;
      if (payload.phone !== undefined) setFields.phone = payload.phone;
      if (payload.whatsapp !== undefined) setFields.whatsapp = payload.whatsapp;
      if (payload.location !== undefined) setFields.location = payload.location;
      if (payload.preferredLanguage !== undefined)
        setFields.preferredLanguage = payload.preferredLanguage;
      if (payload.themePreference !== undefined)
        setFields.themePreference = payload.themePreference;
      if (payload.emailUpdates !== undefined)
        setFields["notificationPrefs.emailUpdates"] = payload.emailUpdates;
      if (payload.whatsappOptIn !== undefined)
        setFields["notificationPrefs.whatsappOptIn"] = payload.whatsappOptIn;

      const updated = await DevelopmentClient.findByIdAndUpdate(
        clientObjId,
        { $set: setFields },
        { returnDocument: "after" }
      ).lean();
      return apiOk({ profile: updated });
    }

    if (payload.action === "create_change_request") {
      if (!Types.ObjectId.isValid(payload.projectId)) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Project not found.", 404);
      }
      const project = await DevelopmentProject.findOne({
        _id: payload.projectId,
        clientId: clientObjId,
      }).lean();
      if (!project) {
        return apiFail(ONBOARDING_ERROR_CODES.FORBIDDEN, "Project not found or access denied.", 403);
      }
      const cr = await ProjectChangeRequest.create({
        projectId: project._id,
        requestId: project.requestId,
        clientId: clientObjId,
        title: payload.title,
        description: payload.description,
        requestedByRole: "development_client",
        requestedByUserId: userObjId,
        state: "SUBMITTED",
      });
      await recordActivityEvent({
        actorId: client.userId,
        actorRole: "development_client",
        entityType: "ProjectChangeRequest",
        entityId: String(cr._id),
        action: "CHANGE_REQUEST_SUBMITTED",
        toState: "SUBMITTED",
      });
      return apiOk({ changeRequest: cr }, 201);
    }

    // send_support_message
    const comm = await ProjectCommunication.create({
      clientId: clientObjId,
      projectId:
        payload.projectId && Types.ObjectId.isValid(payload.projectId)
          ? new Types.ObjectId(payload.projectId)
          : null,
      requestId:
        payload.requestId && Types.ObjectId.isValid(payload.requestId)
          ? new Types.ObjectId(payload.requestId)
          : null,
      senderRole: "development_client",
      senderUserId: userObjId,
      senderName: client.fullName,
      message: payload.message,
      readByClient: true,
      readByAdmin: false,
    });
    return apiOk({ communication: comm }, 201);
  } catch (err) {
    console.error("POST /api/onboarding/portal error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to save portal action.", 500);
  }
}
