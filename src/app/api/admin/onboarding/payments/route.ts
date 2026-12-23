import { NextRequest } from "next/server";
import { Types } from "mongoose";
import { z } from "zod";
import dbConnect from "@/lib/mongodb";
import WebsiteRequest from "@/models/WebsiteRequest";
import { DevelopmentClient } from "@/models/onboarding/core";
import { QuoteVersion } from "@/models/onboarding/quotes";
import { PaymentEvidence, Receipt } from "@/models/onboarding/payments";
import { DevelopmentProject } from "@/models/onboarding/projects";
import { getAdminSession } from "@/lib/onboarding/auth";
import { evaluatePostActivationHold } from "@/lib/onboarding/activation-service";
import { runInTransaction } from "@/lib/onboarding/transactions";
import {
  canAdminReverseEvidence,
  canAdminVerifyEvidence,
  computeVerifiedAdvanceSummary,
} from "@/lib/onboarding/payment-service";
import { consumeReservedCouponsForQuote } from "@/lib/onboarding/coupon-service";
import {
  computeSnapshotChecksum,
  generateReceiptCode,
} from "@/lib/onboarding/codes";
import { apiFail, apiOk, recordActivityEvent } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

const paymentActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("verify"),
    evidenceId: z.string(),
    verifiedAmountPaise: z.number().int().min(1),
    verifiedBankReference: z.string().trim().min(3).max(120),
    decisionReason: z.string().trim().max(500).optional().default(""),
  }),
  z.object({
    action: z.literal("reject"),
    evidenceId: z.string(),
    decisionReason: z.string().trim().min(3).max(500),
  }),
  z.object({
    action: z.literal("mark_under_review"),
    evidenceId: z.string(),
    decisionReason: z.string().trim().max(500).optional().default(""),
  }),
  z.object({
    action: z.literal("reverse"),
    evidenceId: z.string(),
    reversalReason: z.string().trim().min(5).max(500),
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

    const [evidences, receipts, reqs, clients, quotes] = await Promise.all([
      PaymentEvidence.find(filter).sort({ createdAt: -1 }).limit(100).lean(),
      Receipt.find(filter).sort({ createdAt: -1 }).limit(100).lean(),
      WebsiteRequest.find({ onboardingMode: "DYNAMIC_V2" })
        .select("_id requestCode reference_id business_name project_title")
        .lean(),
      DevelopmentClient.find().select("_id clientCode fullName").lean(),
      QuoteVersion.find().select("_id quoteCode versionNumber").lean(),
    ]);

    const reqMap = new Map(reqs.map((r) => [String(r._id), r]));
    const clientMap = new Map(clients.map((c) => [String(c._id), c]));
    const quoteMap = new Map(quotes.map((q) => [String(q._id), q]));

    const enrichedEvidences = evidences.map((e) => {
      const r = reqMap.get(String(e.requestId));
      const c = clientMap.get(String(e.clientId));
      const q = quoteMap.get(String(e.quoteVersionId));
      return {
        ...e,
        requestCode: r?.requestCode || r?.reference_id || String(e.requestId),
        businessName: r?.business_name || "",
        clientCode: c?.clientCode || "",
        clientName: c?.fullName || "",
        quoteCode: q?.quoteCode || "",
        quoteVersionNumber: q?.versionNumber || 1,
      };
    });

    return apiOk({ evidences: enrichedEvidences, receipts });
  } catch (err) {
    console.error("GET /api/admin/onboarding/payments error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to load payment queue.", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Admin access required.", 401);
    }

    const body = await req.json().catch(() => null);
    const parsed = paymentActionSchema.safeParse(body);
    if (!parsed.success || !Types.ObjectId.isValid(parsed.data.evidenceId)) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "Invalid payment verification payload.",
        400
      );
    }

    await dbConnect();
    const adminObjId = new Types.ObjectId(admin.userId);
    const payload = parsed.data;
    const evidence = await PaymentEvidence.findById(payload.evidenceId);
    if (!evidence) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Payment evidence not found.", 404);
    }

    if (payload.action === "verify") {
      if (evidence.state === "VERIFIED" && evidence.receiptId) {
        const existingReceipt = await Receipt.findById(evidence.receiptId).lean();
        return apiOk({ evidence, receipt: existingReceipt, alreadyVerified: true });
      }
      if (!canAdminVerifyEvidence(evidence.state)) {
        return apiFail(
          ONBOARDING_ERROR_CODES.CONFLICT,
          `Payment evidence in state '${evidence.state}' cannot be verified.`,
          409
        );
      }

      const now = new Date();
      const txResult = await runInTransaction(async (session) => {
        const sessionOpt = session ? { session } : {};
        const updated = await PaymentEvidence.findOneAndUpdate(
          { _id: evidence._id, state: { $in: ["SUBMITTED", "UNDER_REVIEW"] } },
          {
            $set: {
              state: "VERIFIED",
              verifiedAmountPaise: payload.verifiedAmountPaise,
              verifiedAt: now,
              verifiedBy: adminObjId,
              verifiedBankReference: payload.verifiedBankReference,
              decisionReason: payload.decisionReason,
            },
          },
          { returnDocument: "after", ...sessionOpt }
        );

        if (!updated) {
          return { conflict: true as const };
        }

        const receiptCode = generateReceiptCode(now);
        const snapshot = {
          receiptCode,
          paymentCode: updated.paymentCode,
          requestId: String(updated.requestId),
          quoteVersionId: String(updated.quoteVersionId),
          clientId: String(updated.clientId),
          verifiedAmountPaise: payload.verifiedAmountPaise,
          verifiedBankReference: payload.verifiedBankReference,
          verifiedAt: now.toISOString(),
          verifiedBy: admin.userId,
        };
        const [receipt] = await Receipt.create(
          [
            {
              receiptCode,
              paymentEvidenceId: updated._id,
              requestId: updated.requestId,
              quoteVersionId: updated.quoteVersionId,
              clientId: updated.clientId,
              verifiedAmountPaise: payload.verifiedAmountPaise,
              verifiedAt: now,
              verifiedBy: adminObjId,
              snapshot,
              checksum: computeSnapshotChecksum(snapshot),
            },
          ],
          sessionOpt
        );

        updated.receiptId = receipt._id;
        await updated.save(sessionOpt);

        const [quoteVer, allPayments] = await Promise.all([
          QuoteVersion.findById(updated.quoteVersionId).session(session || null).lean(),
          PaymentEvidence.find({ quoteVersionId: updated.quoteVersionId })
            .session(session || null)
            .lean(),
        ]);

        let summary = null;
        if (quoteVer) {
          summary = computeVerifiedAdvanceSummary(
            quoteVer.pricingSnapshot.advanceDuePaise,
            quoteVer.pricingSnapshot.finalDevelopmentTotalPaise,
            allPayments.map((p) => ({
              state: p.state,
              reportedAmountPaise: p.reportedAmountPaise,
              verifiedAmountPaise: p.verifiedAmountPaise ?? null,
            }))
          );
          if (summary.advanceMet) {
            await consumeReservedCouponsForQuote(String(updated.quoteVersionId), session);
          }
        }

        return { conflict: false as const, updated, receipt, receiptCode, summary };
      });

      if (txResult.conflict) {
        return apiFail(
          ONBOARDING_ERROR_CODES.CONFLICT,
          "Payment evidence was already processed concurrently.",
          409
        );
      }

      await recordActivityEvent({
        actorId: admin.userId,
        actorRole: "admin",
        entityType: "PaymentEvidence",
        entityId: String(txResult.updated._id),
        action: "PAYMENT_VERIFIED",
        fromState: evidence.state,
        toState: "VERIFIED",
        metadata: {
          paymentCode: txResult.updated.paymentCode,
          receiptCode: txResult.receiptCode,
          verifiedAmountPaise: payload.verifiedAmountPaise,
        },
      });

      return apiOk({
        evidence: txResult.updated,
        receipt: txResult.receipt,
        reconciliation: txResult.summary,
      });
    }

    if (payload.action === "reject") {
      if (!canAdminVerifyEvidence(evidence.state)) {
        return apiFail(
          ONBOARDING_ERROR_CODES.CONFLICT,
          `Payment evidence in state '${evidence.state}' cannot be rejected.`,
          409
        );
      }
      const prev = evidence.state;
      evidence.state = "REJECTED";
      evidence.decisionReason = payload.decisionReason;
      evidence.verifiedBy = adminObjId;
      await evidence.save();

      await recordActivityEvent({
        actorId: admin.userId,
        actorRole: "admin",
        entityType: "PaymentEvidence",
        entityId: String(evidence._id),
        action: "PAYMENT_REJECTED",
        fromState: prev,
        toState: "REJECTED",
        reason: payload.decisionReason,
      });

      return apiOk({ evidence });
    }

    if (payload.action === "mark_under_review") {
      if (evidence.state !== "SUBMITTED") {
        return apiFail(
          ONBOARDING_ERROR_CODES.CONFLICT,
          "Only SUBMITTED evidence can be moved to UNDER_REVIEW.",
          409
        );
      }
      evidence.state = "UNDER_REVIEW";
      evidence.decisionReason = payload.decisionReason;
      await evidence.save();
      return apiOk({ evidence });
    }

    // reverse (audited correction preserving full financial history + automatic project ON_HOLD)
    if (!canAdminReverseEvidence(evidence.state)) {
      return apiFail(
        ONBOARDING_ERROR_CODES.CONFLICT,
        "Only VERIFIED payments can be reversed.",
        409
      );
    }

    const revResult = await runInTransaction(async (session) => {
      const sessionOpt = session ? { session } : {};
      const reversedDoc = await PaymentEvidence.findOneAndUpdate(
        { _id: evidence._id, state: "VERIFIED" },
        {
          $set: {
            state: "REVERSED",
            reversedAt: new Date(),
            reversalReason: payload.reversalReason,
          },
        },
        { returnDocument: "after", ...sessionOpt }
      );
      if (!reversedDoc) return { conflict: true as const };

      // Check if an activated project must be placed ON_HOLD (never deleted!)
      const [project, quoteVer, remainingPayments] = await Promise.all([
        DevelopmentProject.findOne({ requestId: reversedDoc.requestId }).session(
          session || null
        ),
        QuoteVersion.findById(reversedDoc.quoteVersionId).session(session || null).lean(),
        PaymentEvidence.find({ quoteVersionId: reversedDoc.quoteVersionId })
          .session(session || null)
          .lean(),
      ]);

      let projectPlacedOnHold = false;
      if (project && quoteVer) {
        const recon = computeVerifiedAdvanceSummary(
          quoteVer.pricingSnapshot.advanceDuePaise,
          quoteVer.pricingSnapshot.finalDevelopmentTotalPaise,
          remainingPayments.map((p) => ({
            state: p.state,
            reportedAmountPaise: p.reportedAmountPaise,
            verifiedAmountPaise: p.verifiedAmountPaise ?? null,
          }))
        );
        const holdDecision = evaluatePostActivationHold({
          currentProjectStatus: project.status,
          verifiedAdvancePaise: recon.verifiedTotalPaise,
          advanceDuePaise: quoteVer.pricingSnapshot.advanceDuePaise,
          hasOpenRevisionOnApprovedDoc: false,
        });
        if (holdDecision.shouldHold) {
          project.status = "ON_HOLD";
          project.holdReason = holdDecision.reason || payload.reversalReason;
          await project.save(sessionOpt);
          projectPlacedOnHold = true;
        }
      }

      return { conflict: false as const, reversedDoc, projectPlacedOnHold };
    });

    if (revResult.conflict) {
      return apiFail(
        ONBOARDING_ERROR_CODES.CONFLICT,
        "Payment evidence was already reversed concurrently.",
        409
      );
    }

    await recordActivityEvent({
      actorId: admin.userId,
      actorRole: "admin",
      entityType: "PaymentEvidence",
      entityId: String(revResult.reversedDoc._id),
      action: "PAYMENT_REVERSED",
      fromState: "VERIFIED",
      toState: "REVERSED",
      reason: payload.reversalReason,
      metadata: { projectPlacedOnHold: revResult.projectPlacedOnHold },
    });

    return apiOk({
      evidence: revResult.reversedDoc,
      projectPlacedOnHold: revResult.projectPlacedOnHold,
    });
  } catch (err) {
    console.error("POST /api/admin/onboarding/payments error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to process payment action.", 500);
  }
}
