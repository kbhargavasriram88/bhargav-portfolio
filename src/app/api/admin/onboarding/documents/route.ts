import { NextRequest } from "next/server";
import { Types } from "mongoose";
import { z } from "zod";
import dbConnect from "@/lib/mongodb";
import WebsiteRequest from "@/models/WebsiteRequest";
import { DevelopmentClient } from "@/models/onboarding/core";
import { QuoteVersion } from "@/models/onboarding/quotes";
import { OnboardingAsset, PaymentEvidence } from "@/models/onboarding/payments";
import {
  DOCUMENT_TEMPLATE_KEYS,
  DocumentApproval,
  DocumentTemplateVersion,
  DocumentVersion,
  ProjectDocument,
} from "@/models/onboarding/documents";
import { getAdminSession } from "@/lib/onboarding/auth";
import {
  canReleaseDocumentForQuote,
  formatPaiseToINR,
  formatSingleSourceDate,
  renderTemplateBlocks,
  type DocumentRenderContext,
} from "@/lib/onboarding/document-service";
import { computeVerifiedAdvanceSummary } from "@/lib/onboarding/payment-service";
import { generateBrandedProposalPdf } from "@/lib/onboarding/pdf-generator";
import { getPrivateAssetStorage } from "@/lib/onboarding/storage";
import { runInTransaction } from "@/lib/onboarding/transactions";
import {
  computeSnapshotChecksum,
  generateDocumentCode,
} from "@/lib/onboarding/codes";
import { apiFail, apiOk, recordActivityEvent } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

const adminDocActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("generate_draft"),
    requestId: z.string(),
    quoteVersionId: z.string(),
    templateKey: z.enum(DOCUMENT_TEMPLATE_KEYS),
    language: z.enum(["en", "te", "bilingual"]).optional().default("en"),
    agencyName: z.string().trim().min(2).max(150).optional().default("Bhargav Tech Solutions"),
    agencyRepresentative: z
      .string()
      .trim()
      .min(2)
      .max(150)
      .optional()
      .default("Kadali Bhargava Sri Ram"),
    phasesSummary: z.string().trim().max(4000).optional().default(""),
    adminEditNote: z.string().trim().max(1000).optional().default(""),
  }),
  z.object({
    action: z.literal("publish_version"),
    documentVersionId: z.string(),
  }),
  z.object({
    action: z.literal("void_version"),
    documentVersionId: z.string(),
    reason: z.string().trim().min(3).max(500),
  }),
]);

export async function GET(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Admin access required.", 401);
    }

    await dbConnect();
    const requestId = req.nextUrl.searchParams.get("requestId");
    const filter: Record<string, unknown> = {};
    if (requestId && Types.ObjectId.isValid(requestId)) {
      filter.requestId = new Types.ObjectId(requestId);
    }

    const [documents, versions, approvals, acceptedQuotes, reqs] = await Promise.all([
      ProjectDocument.find(filter).sort({ updatedAt: -1 }).limit(100).lean(),
      DocumentVersion.find(filter).sort({ createdAt: -1 }).limit(150).lean(),
      DocumentApproval.find(filter).sort({ actedAt: -1 }).limit(150).lean(),
      QuoteVersion.find({ state: "ACCEPTED" }).sort({ createdAt: -1 }).limit(50).lean(),
      WebsiteRequest.find({ onboardingMode: "DYNAMIC_V2" })
        .select("_id requestCode reference_id business_name project_title workflowState")
        .lean(),
    ]);

    const reqMap = new Map(reqs.map((r) => [String(r._id), r]));
    const eligibleQuotes = await Promise.all(
      acceptedQuotes.map(async (qv) => {
        const payments = await PaymentEvidence.find({ quoteVersionId: qv._id }).lean();
        const recon = computeVerifiedAdvanceSummary(
          qv.pricingSnapshot.advanceDuePaise,
          qv.pricingSnapshot.finalDevelopmentTotalPaise,
          payments.map((p) => ({
            state: p.state,
            reportedAmountPaise: p.reportedAmountPaise,
            verifiedAmountPaise: p.verifiedAmountPaise ?? null,
          }))
        );
        const r = reqMap.get(String(qv.requestId));
        return {
          quoteVersionId: String(qv._id),
          requestId: String(qv.requestId),
          requestCode: r?.requestCode || r?.reference_id || String(qv.requestId),
          businessName: r?.business_name || "",
          projectTitle: r?.project_title || "Website Project",
          quoteCode: qv.quoteCode,
          versionNumber: qv.versionNumber,
          advanceDuePaise: qv.pricingSnapshot.advanceDuePaise,
          verifiedTotalPaise: recon.verifiedTotalPaise,
          advanceMet: recon.advanceMet,
        };
      })
    );

    return apiOk({ documents, versions, approvals, eligibleQuotes });
  } catch (err) {
    console.error("GET /api/admin/onboarding/documents error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to load documents.", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Admin access required.", 401);
    }

    const body = await req.json().catch(() => null);
    const parsed = adminDocActionSchema.safeParse(body);
    if (!parsed.success) {
      return apiFail(ONBOARDING_ERROR_CODES.VALIDATION_ERROR, "Invalid document action payload.", 400);
    }

    await dbConnect();
    const adminObjId = new Types.ObjectId(admin.userId);
    const payload = parsed.data;

    if (payload.action === "generate_draft") {
      if (
        !Types.ObjectId.isValid(payload.requestId) ||
        !Types.ObjectId.isValid(payload.quoteVersionId)
      ) {
        return apiFail(ONBOARDING_ERROR_CODES.VALIDATION_ERROR, "Invalid requestId or quoteVersionId.", 400);
      }

      const [requestDoc, quoteVer, payments, template] = await Promise.all([
        WebsiteRequest.findById(payload.requestId).lean(),
        QuoteVersion.findById(payload.quoteVersionId).lean(),
        PaymentEvidence.find({ quoteVersionId: payload.quoteVersionId }).lean(),
        DocumentTemplateVersion.findOne({
          templateKey: payload.templateKey,
          status: "PUBLISHED",
        })
          .sort({ versionNumber: -1 })
          .lean(),
      ]);

      if (!requestDoc || !quoteVer) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Request or quote version not found.", 404);
      }
      if (!template) {
        return apiFail(
          ONBOARDING_ERROR_CODES.NOT_FOUND,
          `No PUBLISHED template found for '${payload.templateKey}'. Publish a template version first.`,
          404
        );
      }

      const summary = computeVerifiedAdvanceSummary(
        quoteVer.pricingSnapshot.advanceDuePaise,
        quoteVer.pricingSnapshot.finalDevelopmentTotalPaise,
        payments.map((p) => ({
          state: p.state,
          reportedAmountPaise: p.reportedAmountPaise,
          verifiedAmountPaise: p.verifiedAmountPaise ?? null,
        }))
      );

      // STRICT GATE: verified advance MUST meet required advance before releasing documents
      const releaseCheck = canReleaseDocumentForQuote({
        requestWorkflowState: requestDoc.workflowState || "SUBMITTED",
        quoteState: quoteVer.state,
        quoteRequiresCustomQuote: Boolean(quoteVer.pricingSnapshot?.requiresCustomQuote),
        quoteSupersededByVersionId: quoteVer.supersededByVersionId
          ? String(quoteVer.supersededByVersionId)
          : null,
        advanceMet: summary.advanceMet,
      });

      if (!releaseCheck.allowed) {
        return apiFail(
          (releaseCheck.code as (typeof ONBOARDING_ERROR_CODES)[keyof typeof ONBOARDING_ERROR_CODES]) ||
            ONBOARDING_ERROR_CODES.ADVANCE_NOT_VERIFIED,
          releaseCheck.message || "Document release gate not satisfied.",
          409
        );
      }

      const clientProfile = await DevelopmentClient.findById(quoteVer.clientId).lean();
      if (!clientProfile) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Client profile not found.", 404);
      }

      let projectDoc = await ProjectDocument.findOne({
        requestId: requestDoc._id,
        templateKey: payload.templateKey,
      });
      if (!projectDoc) {
        projectDoc = await ProjectDocument.create({
          documentCode: generateDocumentCode(),
          requestId: requestDoc._id,
          quoteVersionId: quoteVer._id,
          clientId: quoteVer.clientId,
          templateKey: payload.templateKey,
          currentVersionNumber: 0,
          releasedByAdminAt: new Date(),
          releasedByAdminId: adminObjId,
        });
      }

      const nextVersion = (projectDoc.currentVersionNumber || 0) + 1;
      const issueDateIso = new Date().toISOString();
      const verifiedRefs = payments
        .filter((p) => p.state === "VERIFIED")
        .map((p) => p.verifiedBankReference || p.normalizedReference)
        .join(", ");
      const recurringList = quoteVer.pricingSnapshot.recurringTotals || [];
      const recurringSummary =
        recurringList.length > 0
          ? recurringList
              .map(
                (r: { billingGroup: string; period: string; totalPaise: number }) =>
                  `${r.billingGroup} (${r.period}): ${formatPaiseToINR(r.totalPaise)}`
              )
              .join("; ")
          : "None";

      const renderCtx: DocumentRenderContext = {
        document_code: projectDoc.documentCode,
        document_version: String(nextVersion),
        issue_date: formatSingleSourceDate(issueDateIso),
        quote_code: quoteVer.quoteCode,
        quote_version: String(quoteVer.versionNumber),
        client_name: requestDoc.client_name || clientProfile.fullName,
        client_code: clientProfile.clientCode,
        business_name: requestDoc.business_name || clientProfile.organizationName || clientProfile.fullName,
        client_representative:
          requestDoc.contact_person || clientProfile.authorizedRepresentative || clientProfile.fullName,
        client_email: clientProfile.email,
        client_phone: requestDoc.phone || clientProfile.phone || "Not provided",
        agency_name: payload.agencyName,
        agency_representative: payload.agencyRepresentative,
        project_title: requestDoc.project_title || "Custom Website Project",
        development_total_inr: formatPaiseToINR(quoteVer.pricingSnapshot.finalDevelopmentTotalPaise),
        coupon_discount_inr: formatPaiseToINR(quoteVer.pricingSnapshot.couponDiscountTotalPaise),
        manual_discount_inr: formatPaiseToINR(quoteVer.pricingSnapshot.manualDiscountPaise),
        advance_percentage: String(quoteVer.pricingSnapshot.advancePercentage),
        advance_due_inr: formatPaiseToINR(quoteVer.pricingSnapshot.advanceDuePaise),
        verified_paid_inr: formatPaiseToINR(summary.verifiedTotalPaise),
        remaining_balance_inr: formatPaiseToINR(summary.remainingBalancePaise),
        recurring_summary: recurringSummary,
        verified_payment_refs: verifiedRefs || "Verified",
        terms_version: quoteVer.termsVersion,
        terms_summary: quoteVer.termsSummary,
        phases_summary: payload.phasesSummary || "Phase details defined in approved quotation scope.",
        notice_banner: template.isPlaceholderTerms
          ? "DRAFT / PLACEHOLDER TERMS — Subject to review by authorized business parties."
          : "Prepared from verified quotation and payment snapshots.",
      };

      const rendered = renderTemplateBlocks({
        blocks: template.blocks || [],
        context: renderCtx,
        language: payload.language,
        flags: {
          hasRecurring: recurringList.length > 0,
          hasDiscount:
            quoteVer.pricingSnapshot.couponDiscountTotalPaise > 0 ||
            quoteVer.pricingSnapshot.manualDiscountPaise > 0,
          hasPhases: payload.templateKey === "DETAILED_PHASED_PROPOSAL",
        },
      });

      if (!rendered.ok) {
        return apiFail(
          ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
          rendered.errors.join("; "),
          400
        );
      }

      const contentHash = computeSnapshotChecksum({
        documentCode: projectDoc.documentCode,
        versionNumber: nextVersion,
        renderCtx,
        renderedBlocks: rendered.renderedBlocks,
      });

      const pdfResult = await generateBrandedProposalPdf({
        documentCode: projectDoc.documentCode,
        versionNumber: nextVersion,
        templateTitle: template.name.en,
        issueDateFormatted: renderCtx.issue_date,
        statusLabel: "DRAFT",
        clientName: renderCtx.client_name,
        clientCode: renderCtx.client_code,
        businessName: renderCtx.business_name,
        clientRepresentative: renderCtx.client_representative,
        agencyName: renderCtx.agency_name,
        agencyRepresentative: renderCtx.agency_representative,
        quoteCode: renderCtx.quote_code,
        quoteVersionNumber: quoteVer.versionNumber,
        blocks: rendered.renderedBlocks,
        contentHash,
        isDraftOrPlaceholderTerms: Boolean(template.isPlaceholderTerms),
      });

      const storage = getPrivateAssetStorage();
      const stored = await storage.putPrivateAsset({
        folder: "documents",
        extension: "pdf",
        buffer: pdfResult.buffer,
      });

      const asset = await OnboardingAsset.create({
        ownerClientId: quoteVer.clientId,
        uploadedBy: adminObjId,
        purpose: "DOCUMENT_PDF",
        storageProvider: stored.provider,
        storageKey: stored.storageKey,
        originalName: `${projectDoc.documentCode}-v${nextVersion}.pdf`,
        mimeType: "application/pdf",
        sizeBytes: pdfResult.buffer.length,
        sha256: pdfResult.sha256,
        visibility: "PRIVATE",
      });

      const version = await DocumentVersion.create({
        projectDocumentId: projectDoc._id,
        documentCode: projectDoc.documentCode,
        requestId: requestDoc._id,
        requestVersionId: requestDoc.currentRequestVersionId || null,
        quoteVersionId: quoteVer._id,
        clientId: quoteVer.clientId,
        templateVersionId: template._id,
        templateKey: payload.templateKey,
        versionNumber: nextVersion,
        language: payload.language,
        state: "DRAFT",
        renderSnapshot: { ctx: renderCtx, quoteChecksum: quoteVer.checksum },
        renderedBlocks: rendered.renderedBlocks,
        pdfAssetId: asset._id,
        contentHash,
        pdfSha256: pdfResult.sha256,
        issueDateIso,
        adminEditNote: payload.adminEditNote,
        createdBy: adminObjId,
      });

      projectDoc.currentVersionId = version._id;
      projectDoc.currentVersionNumber = nextVersion;
      await projectDoc.save();

      await recordActivityEvent({
        actorId: admin.userId,
        actorRole: "admin",
        entityType: "DocumentVersion",
        entityId: String(version._id),
        action: "DOCUMENT_DRAFT_GENERATED",
        toState: "DRAFT",
        metadata: {
          documentCode: projectDoc.documentCode,
          versionNumber: nextVersion,
          pdfSha256: pdfResult.sha256,
        },
      });

      return apiOk(
        {
          document: projectDoc,
          version,
          fontEngine: pdfResult.fontEngine,
        },
        201
      );
    }

    if (payload.action === "publish_version") {
      if (!Types.ObjectId.isValid(payload.documentVersionId)) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Document version not found.", 404);
      }
      const ver = await DocumentVersion.findById(payload.documentVersionId);
      if (!ver) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Document version not found.", 404);
      }
      if (ver.state !== "DRAFT") {
        return apiFail(
          ONBOARDING_ERROR_CODES.CONFLICT,
          `Only DRAFT document versions can be published (current: ${ver.state}).`,
          409
        );
      }

      await runInTransaction(async (session) => {
        const sessionOpt = session ? { session } : {};
        // Supersede prior PUBLISHED / REVISION_REQUESTED versions atomically
        await DocumentVersion.updateMany(
          {
            projectDocumentId: ver.projectDocumentId,
            _id: { $ne: ver._id },
            state: { $in: ["PUBLISHED", "REVISION_REQUESTED"] },
          },
          {
            $set: {
              state: "SUPERSEDED",
              supersededByVersionId: ver._id,
            },
          },
          sessionOpt
        );

        ver.state = "PUBLISHED";
        ver.publishedAt = new Date();
        ver.publishedBy = adminObjId;
        await ver.save(sessionOpt);

        await ProjectDocument.findByIdAndUpdate(
          ver.projectDocumentId,
          { $set: { currentVersionId: ver._id, currentVersionNumber: ver.versionNumber } },
          sessionOpt
        );
      });

      await recordActivityEvent({
        actorId: admin.userId,
        actorRole: "admin",
        entityType: "DocumentVersion",
        entityId: String(ver._id),
        action: "DOCUMENT_PUBLISHED",
        fromState: "DRAFT",
        toState: "PUBLISHED",
      });

      return apiOk({ version: ver });
    }

    // void_version
    if (!Types.ObjectId.isValid(payload.documentVersionId)) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Document version not found.", 404);
    }
    const ver = await DocumentVersion.findByIdAndUpdate(
      payload.documentVersionId,
      { $set: { state: "VOID", adminEditNote: payload.reason } },
      { returnDocument: "after" }
    );
    if (!ver) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Document version not found.", 404);
    }
    return apiOk({ version: ver });
  } catch (err) {
    console.error("POST /api/admin/onboarding/documents error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to process document action.",
      500
    );
  }
}
