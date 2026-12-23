import { NextRequest } from "next/server";
import { z } from "zod";
import dbConnect from "@/lib/mongodb";
import {
  DevelopmentClient,
  OnboardingEmailVerification,
} from "@/models/onboarding/core";
import { ServiceMembership } from "@/models/creative/CreativeClient";
import { hashSecretToken } from "@/lib/onboarding/codes";
import { apiFail, apiOk, recordActivityEvent } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";
import {
  enforceCreativeRateLimit,
  extractTrustedClientKey,
} from "@/lib/creative/rate-limit";

const verifySchema = z.object({
  email: z.string().trim().email().max(200),
  code: z.string().trim().min(6).max(12),
});

export async function POST(req: NextRequest) {
  try {
    await dbConnect();

    const rateKey = extractTrustedClientKey(req.headers);
    const rate = await enforceCreativeRateLimit(
      rateKey,
      "onboarding-verify-email",
      10,
      15 * 60 * 1000
    );
    if (!rate.allowed) {
      return apiFail(
        ONBOARDING_ERROR_CODES.RATE_LIMITED,
        "Too many verification attempts. Please try again later.",
        429
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "Email and 6-digit verification code are required.",
        400
      );
    }

    const email = parsed.data.email.toLowerCase();
    const record = await OnboardingEmailVerification.findOne({
      email,
      consumedAt: null,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!record) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "Verification code is invalid or expired.",
        400
      );
    }

    if (record.attempts >= record.maxAttempts) {
      return apiFail(
        ONBOARDING_ERROR_CODES.RATE_LIMITED,
        "Maximum verification attempts exceeded. Request a new code.",
        429
      );
    }

    const incomingHash = hashSecretToken(parsed.data.code);
    if (incomingHash !== record.codeHash) {
      record.attempts += 1;
      await record.save();
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "Verification code is invalid or expired.",
        400
      );
    }

    const now = new Date();
    record.consumedAt = now;
    await record.save();

    const client = await DevelopmentClient.findByIdAndUpdate(
      record.clientId,
      {
        $set: {
          emailVerifiedAt: now,
          accountStatus: "ACTIVE",
        },
      },
      { returnDocument: "after" }
    );

    if (!client) {
      return apiFail(
        ONBOARDING_ERROR_CODES.NOT_FOUND,
        "Client profile not found.",
        404
      );
    }

    await ServiceMembership.findOneAndUpdate(
      { userId: client.userId, serviceCategory: "DEVELOPMENT" },
      {
        $set: {
          status: "ACTIVE",
          approvedAt: now,
        },
      },
      { upsert: true }
    );

    await recordActivityEvent({
      actorId: String(client.userId),
      actorRole: "development_client",
      entityType: "DevelopmentClient",
      entityId: String(client._id),
      action: "EMAIL_VERIFIED",
      fromState: "PENDING_VERIFICATION",
      toState: "ACTIVE",
    });

    return apiOk({
      verified: true,
      clientCode: client.clientCode,
      email: client.email,
      accountStatus: client.accountStatus,
    });
  } catch (err) {
    console.error("POST /api/onboarding/auth/verify-email error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to verify email.",
      500
    );
  }
}
