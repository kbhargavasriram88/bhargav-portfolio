import { NextRequest } from "next/server";
import { z } from "zod";
import { hash, compare } from "bcryptjs";
import { Resend } from "resend";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import {
  DevelopmentClient,
  OnboardingEmailVerification,
} from "@/models/onboarding/core";
import {
  generateClientCode,
  generateNumericOtp,
  generateOpaqueToken,
  hashSecretToken,
} from "@/lib/onboarding/codes";
import { ONBOARDING_DEFAULTS } from "@/lib/onboarding/feature-flags";
import { apiFail, apiOk, recordActivityEvent } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";
import {
  enforceCreativeRateLimit,
  extractTrustedClientKey,
} from "@/lib/creative/rate-limit";

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(200),
  password: z.string().min(8).max(128),
  phone: z.string().trim().max(30).optional().default(""),
  organizationName: z.string().trim().max(200).optional().default(""),
  preferredLanguage: z.enum(["en", "te"]).optional().default("en"),
});

async function allocateUniqueClientCode(): Promise<string> {
  for (let i = 0; i < 6; i++) {
    const candidate = generateClientCode();
    const exists = await DevelopmentClient.exists({ clientCode: candidate });
    if (!exists) return candidate;
  }
  throw new Error("Failed to allocate unique client code");
}

export async function POST(req: NextRequest) {
  try {
    await dbConnect();

    const rateKey = extractTrustedClientKey(req.headers);
    const rate = await enforceCreativeRateLimit(
      rateKey,
      "onboarding-register",
      8,
      15 * 60 * 1000
    );
    if (!rate.allowed) {
      return apiFail(
        ONBOARDING_ERROR_CODES.RATE_LIMITED,
        "Too many registration attempts. Please try again later.",
        429
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const k = issue.path.join(".");
        if (!fieldErrors[k]) fieldErrors[k] = issue.message;
      });
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "Invalid registration details.",
        400,
        fieldErrors
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existingClient = await DevelopmentClient.findOne({ email }).lean();

    if (existingClient && existingClient.emailVerifiedAt) {
      // Never auto-merge or overwrite an already verified development client
      return apiFail(
        ONBOARDING_ERROR_CODES.CONFLICT,
        "An account with this verified email already exists. Please sign in to resume.",
        409
      );
    }

    let user = await User.findOne({ email }).select("+password");
    if (user) {
      // If User already exists (e.g., creative client or unverified dev client), require password match
      // so we never silently hijack another account by email alone
      if (user.password) {
        const matches = await compare(parsed.data.password, user.password);
        if (!matches) {
          return apiFail(
            ONBOARDING_ERROR_CODES.CONFLICT,
            "This email is already registered. Please sign in with your existing password.",
            409
          );
        }
      } else {
        user.password = await hash(parsed.data.password, 12);
        await user.save();
      }
    } else {
      const hashedPassword = await hash(parsed.data.password, 12);
      user = await User.create({
        name: parsed.data.fullName,
        email,
        password: hashedPassword,
        role: "user",
      });
    }

    let client = existingClient
      ? await DevelopmentClient.findById(existingClient._id)
      : null;

    if (!client) {
      const clientCode = await allocateUniqueClientCode();
      client = await DevelopmentClient.create({
        clientCode,
        userId: user._id,
        fullName: parsed.data.fullName,
        organizationName: parsed.data.organizationName,
        email,
        phone: parsed.data.phone,
        accountStatus: "PENDING_VERIFICATION",
        preferredLanguage: parsed.data.preferredLanguage,
        source: "SELF_REGISTERED",
      });
    } else {
      client.fullName = parsed.data.fullName;
      client.organizationName = parsed.data.organizationName;
      client.phone = parsed.data.phone;
      client.preferredLanguage = parsed.data.preferredLanguage;
      await client.save();
    }

    const rawToken = generateOpaqueToken(24);
    const otpCode = generateNumericOtp(6);
    const expiresAt = new Date(
      Date.now() + ONBOARDING_DEFAULTS.emailVerificationTtlMinutes * 60 * 1000
    );

    await OnboardingEmailVerification.create({
      email,
      userId: user._id,
      clientId: client._id,
      tokenHash: hashSecretToken(rawToken),
      codeHash: hashSecretToken(otpCode),
      purpose: "VERIFY_EMAIL",
      expiresAt,
    });

    if (process.env.RESEND_API_KEY) {
      try {
        const resend = new Resend(process.env.RESEND_API_KEY);
        await resend.emails.send({
          from: "Bhargav Workspace <onboarding@resend.dev>",
          to: email,
          subject: "Verify your email — Bhargav Workspace",
          html: `<p>Hello ${parsed.data.fullName},</p><p>Your verification code is <strong>${otpCode}</strong>. It expires in ${ONBOARDING_DEFAULTS.emailVerificationTtlMinutes} minutes.</p>`,
        });
      } catch (mailErr) {
        console.warn("Verification email dispatch failed:", mailErr);
      }
    }

    await recordActivityEvent({
      actorId: String(user._id),
      actorRole: "guest",
      entityType: "DevelopmentClient",
      entityId: String(client._id),
      action: "CLIENT_REGISTRATION_INITIATED",
      toState: "PENDING_VERIFICATION",
    });

    return apiOk(
      {
        clientCode: client.clientCode,
        email,
        verificationRequired: true,
        expiresAt: expiresAt.toISOString(),
        // Only expose dev test code in non-production when Resend is not configured
        ...(process.env.NODE_ENV !== "production" && !process.env.RESEND_API_KEY
          ? { devVerificationCode: otpCode }
          : {}),
      },
      201
    );
  } catch (err) {
    console.error("POST /api/onboarding/auth/register error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to register client account.",
      500
    );
  }
}
