import { NextRequest } from "next/server";
import { Types } from "mongoose";
import dbConnect from "@/lib/mongodb";
import { QuoteVersion } from "@/models/onboarding/quotes";
import { OnboardingAsset, PaymentEvidence } from "@/models/onboarding/payments";
import {
  canAccessClientRequest,
  getActiveDevClientSession,
} from "@/lib/onboarding/auth";
import { canDisplayPaymentInstructions } from "@/lib/onboarding/quote-service";
import { normalizePaymentReference } from "@/lib/onboarding/payment-service";
import {
  getPrivateAssetStorage,
  validatePrivateAssetBuffer,
} from "@/lib/onboarding/storage";
import { generatePaymentCode } from "@/lib/onboarding/codes";
import {
  apiFail,
  executeIdempotent,
  recordActivityEvent,
} from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";
import {
  enforceCreativeRateLimit,
  extractTrustedClientKey,
} from "@/lib/creative/rate-limit";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ quoteVersionId: string }> }
) {
  try {
    const { quoteVersionId } = await context.params;
    if (!Types.ObjectId.isValid(quoteVersionId)) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Quote version not found.", 404);
    }

    await dbConnect();
    const rateKey = extractTrustedClientKey(req.headers);
    const rate = await enforceCreativeRateLimit(
      rateKey,
      "onboarding-payment-evidence",
      10,
      15 * 60 * 1000
    );
    if (!rate.allowed) {
      return apiFail(
        ONBOARDING_ERROR_CODES.RATE_LIMITED,
        "Too many payment evidence uploads. Please wait.",
        429
      );
    }

    const client = await getActiveDevClientSession();
    if (!client) {
      return apiFail(
        ONBOARDING_ERROR_CODES.UNAUTHORIZED,
        "Verified development client sign-in is required.",
        401
      );
    }

    const formData = await req.formData().catch(() => null);
    if (!formData) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "Multipart form data with proof file, amountPaise, and transactionReference is required.",
        400
      );
    }

    const file = formData.get("proofFile");
    const rawRef = String(formData.get("transactionReference") || "").trim();
    const rawAmount = Number(formData.get("reportedAmountPaise"));
    const methodRaw = String(formData.get("method") || "UPI_QR").toUpperCase();
    const paidAtRaw = String(formData.get("reportedPaidAt") || "");

    if (!(file instanceof File)) {
      return apiFail(ONBOARDING_ERROR_CODES.VALIDATION_ERROR, "Proof file is required.", 400);
    }
    if (!rawRef || rawRef.length < 4 || rawRef.length > 120) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "Valid transaction / UTR reference (4–120 chars) is required.",
        400
      );
    }
    if (!Number.isInteger(rawAmount) || rawAmount <= 0) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "reportedAmountPaise must be a positive integer.",
        400
      );
    }

    const method =
      methodRaw === "BANK_TRANSFER" || methodRaw === "OTHER"
        ? methodRaw
        : "UPI_QR";
    const reportedPaidAt = paidAtRaw && !Number.isNaN(Date.parse(paidAtRaw))
      ? new Date(paidAtRaw)
      : new Date();

    const buffer = Buffer.from(await file.arrayBuffer());
    const validatedFile = validatePrivateAssetBuffer(buffer, file.type);
    if (!validatedFile.ok || !validatedFile.extension || !validatedFile.sha256) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        validatedFile.error || "Invalid payment proof file.",
        400
      );
    }

    const idempotencyKey = req.headers.get("idempotency-key");
    const normalizedRef = normalizePaymentReference(rawRef);

    return executeIdempotent({
      idempotencyKey,
      scope: `payment-evidence:${quoteVersionId}`,
      actorKey: client.clientId,
      requestPayload: {
        quoteVersionId,
        normalizedRef,
        rawAmount,
        sha256: validatedFile.sha256,
      },
      handler: async () => {
        const version = await QuoteVersion.findById(quoteVersionId).lean();
        if (!version) {
          return {
            status: 404,
            body: {
              success: false,
              error: {
                code: ONBOARDING_ERROR_CODES.NOT_FOUND,
                message: "Quote version not found.",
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
                message: "You do not have access to this quotation.",
              },
            },
          };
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
          return {
            status: 409,
            body: {
              success: false,
              error: {
                code: ONBOARDING_ERROR_CODES.CONFLICT,
                message: gate.reason || "Quotation must be accepted before submitting payment evidence.",
              },
            },
          };
        }

        // Check for duplicate normalized reference across existing evidence
        const duplicateExists = await PaymentEvidence.exists({
          normalizedReference: normalizedRef,
          state: { $nin: ["REJECTED", "VOID"] },
        });

        const storage = getPrivateAssetStorage();
        const stored = await storage.putPrivateAsset({
          folder: "proofs",
          extension: validatedFile.extension!,
          buffer,
        });

        const asset = await OnboardingAsset.create({
          ownerClientId: new Types.ObjectId(client.clientId),
          uploadedBy: new Types.ObjectId(client.userId),
          purpose: "PAYMENT_PROOF",
          storageProvider: stored.provider,
          storageKey: stored.storageKey,
          originalName: file.name.slice(0, 200),
          mimeType: file.type,
          sizeBytes: buffer.length,
          sha256: validatedFile.sha256!,
          visibility: "PRIVATE",
        });

        const paymentCode = generatePaymentCode();
        const evidence = await PaymentEvidence.create({
          paymentCode,
          requestId: version.requestId,
          quoteVersionId: version._id,
          clientId: new Types.ObjectId(client.clientId),
          reportedAmountPaise: rawAmount,
          rawReference: rawRef,
          normalizedReference: normalizedRef,
          reportedPaidAt,
          method,
          proofAssetId: asset._id,
          state: "SUBMITTED", // NEVER auto-verified from client upload
          duplicateWarning: Boolean(duplicateExists),
        });

        await recordActivityEvent({
          actorId: client.userId,
          actorRole: "development_client",
          entityType: "PaymentEvidence",
          entityId: String(evidence._id),
          action: "PAYMENT_EVIDENCE_SUBMITTED",
          toState: "SUBMITTED",
          metadata: {
            paymentCode,
            reportedAmountPaise: rawAmount,
            duplicateWarning: Boolean(duplicateExists),
          },
        });

        return {
          status: 201,
          body: {
            success: true,
            data: {
              id: String(evidence._id),
              paymentCode,
              state: "SUBMITTED",
              duplicateWarning: Boolean(duplicateExists),
              message:
                "Payment evidence submitted for manual administrator verification against actual bank/UPI receipt records.",
            },
          },
        };
      },
    });
  } catch (err) {
    console.error("POST /api/onboarding/payments/[quoteVersionId]/evidence error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to submit payment evidence.",
      500
    );
  }
}
