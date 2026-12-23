import { NextRequest } from "next/server";
import { Types } from "mongoose";
import dbConnect from "@/lib/mongodb";
import { QuoteVersion } from "@/models/onboarding/quotes";
import { DevelopmentClient } from "@/models/onboarding/core";
import {
  InstallmentPlan,
  PaymentConfigVersion,
  PaymentEvidence,
} from "@/models/onboarding/payments";
import {
  canAccessClientRequest,
  resolveOnboardingActor,
} from "@/lib/onboarding/auth";
import { canDisplayPaymentInstructions } from "@/lib/onboarding/quote-service";
import { computeVerifiedAdvanceSummary } from "@/lib/onboarding/payment-service";
import { apiFail, apiOk } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ versionId: string }> }
) {
  try {
    const { versionId } = await context.params;
    if (!Types.ObjectId.isValid(versionId)) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Quote version not found.", 404);
    }

    await dbConnect();
    const actor = await resolveOnboardingActor();
    if (actor.role === "guest") {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Sign in required.", 401);
    }

    const version = await QuoteVersion.findById(versionId).lean();
    if (!version) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Quote version not found.", 404);
    }

    if (!canAccessClientRequest({ clientId: version.clientId }, actor)) {
      return apiFail(ONBOARDING_ERROR_CODES.FORBIDDEN, "Access denied.", 403);
    }

    const gate = canDisplayPaymentInstructions({
      state: version.state,
      validUntil: new Date(version.validUntil),
      requiresCustomQuote: Boolean(version.pricingSnapshot?.requiresCustomQuote),
      supersededByVersionId: version.supersededByVersionId
        ? String(version.supersededByVersionId)
        : null,
    });

    if (!gate.allowed) {
      return apiFail(
        ONBOARDING_ERROR_CODES.FORBIDDEN,
        gate.reason || "Payment instructions are not available for this quotation.",
        409
      );
    }

    const [clientProfile, activeConfig, payments, installmentPlan] =
      await Promise.all([
        DevelopmentClient.findById(version.clientId)
          .select("clientCode fullName")
          .lean(),
        PaymentConfigVersion.findOne({ enabled: true })
          .sort({ versionNumber: -1 })
          .lean(),
        PaymentEvidence.find({ quoteVersionId: version._id })
          .select("-proofAssetId")
          .sort({ createdAt: -1 })
          .lean(),
        InstallmentPlan.findOne({
          quoteVersionId: version._id,
          state: "ACTIVE",
        }).lean(),
      ]);

    const summary = computeVerifiedAdvanceSummary(
      version.pricingSnapshot.advanceDuePaise,
      version.pricingSnapshot.finalDevelopmentTotalPaise,
      payments.map((p) => ({
        state: p.state,
        reportedAmountPaise: p.reportedAmountPaise,
        verifiedAmountPaise: p.verifiedAmountPaise ?? null,
      }))
    );

    return apiOk({
      clientCode: clientProfile?.clientCode || "",
      requestId: String(version.requestId),
      quoteCode: version.quoteCode,
      quoteVersionNumber: version.versionNumber,
      developmentTotalPaise: version.pricingSnapshot.finalDevelopmentTotalPaise,
      couponDiscountTotalPaise: version.pricingSnapshot.couponDiscountTotalPaise,
      manualDiscountPaise: version.pricingSnapshot.manualDiscountPaise,
      advancePercentage: version.pricingSnapshot.advancePercentage,
      advanceDuePaise: version.pricingSnapshot.advanceDuePaise,
      remainingBalancePaise: summary.remainingBalancePaise,
      recurringTotals: version.pricingSnapshot.recurringTotals || [],
      passThroughTotalPaise: version.pricingSnapshot.passThroughTotalPaise || 0,
      reconciliation: summary,
      installmentPlan: installmentPlan || null,
      paymentConfig: activeConfig
        ? {
            versionNumber: activeConfig.versionNumber,
            payeeLabel: activeConfig.payeeLabel,
            upiHandleOrAccountLabel: activeConfig.upiHandleOrAccountLabel,
            instructionsEn: activeConfig.instructionsEn,
            instructionsTe: activeConfig.instructionsTe,
            isPlaceholderTestConfig: activeConfig.isPlaceholderTestConfig,
            qrAssetUrl: activeConfig.qrAssetId
              ? `/api/onboarding/assets/${String(activeConfig.qrAssetId)}`
              : null,
          }
        : null,
    });
  } catch (err) {
    console.error("GET /api/onboarding/quotes/versions/[versionId]/payment-instructions error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to load payment instructions.",
      500
    );
  }
}
