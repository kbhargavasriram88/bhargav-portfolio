import { NextRequest } from "next/server";
import { Types } from "mongoose";
import dbConnect from "@/lib/mongodb";
import WebsiteRequest from "@/models/WebsiteRequest";
import {
  DevelopmentClient,
  OnboardingDraft,
  RequestVersion,
} from "@/models/onboarding/core";
import {
  canAccessDraft,
  getActiveDevClientSession,
} from "@/lib/onboarding/auth";
import {
  computeSnapshotChecksum,
  generateRequestCode,
} from "@/lib/onboarding/codes";
import {
  apiFail,
  executeIdempotent,
  recordActivityEvent,
} from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: draftId } = await context.params;
    if (!Types.ObjectId.isValid(draftId)) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Draft not found.", 404);
    }

    const client = await getActiveDevClientSession();
    if (!client) {
      return apiFail(
        ONBOARDING_ERROR_CODES.UNAUTHORIZED,
        "Verified development client account is required to submit a request.",
        401
      );
    }

    await dbConnect();
    const idempotencyKey = req.headers.get("idempotency-key");
    const body = await req.json().catch(() => ({}));

    return executeIdempotent({
      idempotencyKey,
      scope: `submit-draft:${draftId}`,
      actorKey: client.clientId,
      requestPayload: { draftId, body },
      handler: async () => {
        const draft = await OnboardingDraft.findById(draftId);
        if (!draft) {
          return {
            status: 404,
            body: {
              success: false,
              error: {
                code: ONBOARDING_ERROR_CODES.NOT_FOUND,
                message: "Draft not found.",
              },
            },
          };
        }

        if (!canAccessDraft(draft, client)) {
          return {
            status: 403,
            body: {
              success: false,
              error: {
                code: ONBOARDING_ERROR_CODES.FORBIDDEN,
                message: "You do not have access to submit this draft.",
              },
            },
          };
        }

        if (draft.status === "SUBMITTED" && draft.submittedRequestId) {
          return {
            status: 200,
            body: {
              success: true,
              data: {
                requestId: String(draft.submittedRequestId),
                alreadySubmitted: true,
              },
            },
          };
        }

        if (draft.status !== "ACTIVE") {
          return {
            status: 409,
            body: {
              success: false,
              error: {
                code: ONBOARDING_ERROR_CODES.DRAFT_ALREADY_SUBMITTED,
                message: "Draft is not in an active state.",
              },
            },
          };
        }

        const profile = await DevelopmentClient.findById(client.clientId).lean();
        const stepData = (draft.stepData || {}) as Record<string, unknown>;
        const today = new Date().toISOString().split("T")[0];
        const requestCode = generateRequestCode();

        const clientName =
          String(stepData.client_name || profile?.fullName || client.fullName).trim();
        const contactPerson =
          String(
            stepData.authorized_representative ||
              stepData.contact_person ||
              profile?.authorizedRepresentative ||
              clientName
          ).trim();
        const businessName =
          String(
            stepData.business_name ||
              profile?.organizationName ||
              clientName
          ).trim();
        const projectTitle =
          String(stepData.project_title || `${businessName} Website`).trim();
        const businessDescription =
          String(
            stepData.business_description || "Dynamic onboarding submission"
          ).trim();

        const newRequest = await WebsiteRequest.create({
          onboardingMode: "DYNAMIC_V2",
          requestCode,
          reference_id: requestCode,
          clientId: new Types.ObjectId(client.clientId),
          userId: new Types.ObjectId(client.userId),
          source: "CLIENT_FORM",
          createdBy: new Types.ObjectId(client.userId),
          categoryId: draft.categoryId || null,
          businessTypeId: draft.businessTypeId || null,
          schemaVersionId: draft.questionnaireVersionId || null,
          currentVersionNumber: 1,
          workflowState: "SUBMITTED",
          status: "pending",
          // Legacy-compatible summary fields populated cleanly
          client_name: clientName,
          contact_person: contactPerson,
          email: client.email,
          phone: String(stepData.phone || profile?.phone || "Not provided"),
          whatsapp: String(stepData.whatsapp || profile?.whatsapp || ""),
          address: String(stepData.location || profile?.location || ""),
          business_type: String(stepData.business_type_label || "Dynamic"),
          business_name: businessName,
          project_title: projectTitle,
          purpose_of_website: String(stepData.purpose_of_website || "Business Growth"),
          business_description: businessDescription,
          website_type: Array.isArray(stepData.website_type)
            ? (stepData.website_type as string[])
            : ["Business Website"],
          features: (draft.selectedFeatures || []).map(
            (f: { featureKey: string }) => f.featureKey
          ),
          design_preference: String(
            stepData.design_preference || "Custom Proposal"
          ),
          start_date: String(stepData.start_date || today),
          expected_deadline: String(stepData.expected_deadline || today),
          budget_range: String(stepData.budget_range || "Quote Pending"),
          authorization_date: today,
          terms_and_conditions: true,
        });

        const snapshotPayload = {
          language: draft.language,
          categoryId: draft.categoryId ? String(draft.categoryId) : null,
          businessTypeId: draft.businessTypeId
            ? String(draft.businessTypeId)
            : null,
          questionnaireVersionId: draft.questionnaireVersionId
            ? String(draft.questionnaireVersionId)
            : null,
          catalogVersionId: draft.catalogVersionId
            ? String(draft.catalogVersionId)
            : null,
          stepData: draft.stepData || {},
          answers: draft.answers || {},
          selectedFeatures: draft.selectedFeatures || [],
        };

        const version = await RequestVersion.create({
          requestId: newRequest._id,
          requestCode,
          versionNumber: 1,
          clientId: new Types.ObjectId(client.clientId),
          categoryId: draft.categoryId || null,
          businessTypeId: draft.businessTypeId || null,
          questionnaireVersionId: draft.questionnaireVersionId || null,
          catalogVersionId: draft.catalogVersionId || null,
          snapshot: snapshotPayload,
          checksum: computeSnapshotChecksum(snapshotPayload),
          source: "CLIENT_SUBMIT",
          createdBy: new Types.ObjectId(client.userId),
        });

        newRequest.currentRequestVersionId = version._id;
        await newRequest.save();

        draft.status = "SUBMITTED";
        draft.submittedRequestId = newRequest._id;
        await draft.save();

        await recordActivityEvent({
          actorId: client.userId,
          actorRole: "development_client",
          entityType: "WebsiteRequest",
          entityId: String(newRequest._id),
          action: "REQUEST_SUBMITTED",
          fromState: "DRAFT",
          toState: "SUBMITTED",
          metadata: {
            requestCode,
            versionNumber: 1,
            checksum: version.checksum,
          },
        });

        return {
          status: 201,
          body: {
            success: true,
            data: {
              requestId: String(newRequest._id),
              requestCode,
              versionId: String(version._id),
              versionNumber: 1,
              workflowState: "SUBMITTED",
            },
          },
        };
      },
    });
  } catch (err) {
    console.error("POST /api/onboarding/requests/[id]/submit error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to submit request.",
      500
    );
  }
}
