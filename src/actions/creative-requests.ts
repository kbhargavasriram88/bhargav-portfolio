"use server";

import crypto from "crypto";
import { headers } from "next/headers";
import { getServerSession } from "next-auth/next";
import { revalidatePath } from "next/cache";
import { Resend } from "resend";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import CreativeRequest, {
  CREATIVE_REQUEST_STATUSES,
  type CreativeRequestStatus,
} from "@/models/creative/CreativeRequest";
import {
  CREATIVE_REQUEST_SERVICES,
  creativeRequestSchema,
  pickServiceRequirements,
} from "@/lib/creative/request-validation";
import { enforceCreativeRateLimit, extractTrustedClientKey } from "@/lib/creative/rate-limit";
import { sanitizeStringInput } from "@/lib/creative/media-security";

export interface SubmitCreativeRequestResult {
  success: boolean;
  errorCode?:
    | "VALIDATION_ERROR"
    | "RATE_LIMITED"
    | "PAYLOAD_TOO_LARGE"
    | "DUPLICATE_CONFLICT"
    | "DATABASE_UNAVAILABLE"
    | "SPAM_DETECTED"
    | "SERVER_ERROR";
  error?: string;
  fieldErrors?: Record<string, string>;
  retryAfterSeconds?: number;
  referenceId?: string;
  primaryService?: string;
  emailSent?: boolean;
}

function generateRequestReference(): string {
  return `VE-REQ-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

function computePayloadHash(data: Record<string, unknown>): string {
  const { idempotencyKey: _ik, formStartedAt: _fs, ...rest } = data;
  void _ik;
  void _fs;
  return crypto.createHash("sha256").update(JSON.stringify(rest)).digest("hex");
}

export async function submitCreativeRequest(
  rawData: unknown
): Promise<SubmitCreativeRequestResult> {
  try {
    const serializedSize = Buffer.byteLength(JSON.stringify(rawData ?? {}), "utf8");
    if (serializedSize > 48 * 1024) {
      return {
        success: false,
        errorCode: "PAYLOAD_TOO_LARGE",
        error: "Request payload exceeds the maximum allowed size.",
      };
    }

    const parsed = creativeRequestSchema.safeParse(rawData);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".");
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      return {
        success: false,
        errorCode: "VALIDATION_ERROR",
        error: "Please check the highlighted fields.",
        fieldErrors,
      };
    }

    const data = parsed.data;

    // Honeypot and timing check
    if (data.honeypot && data.honeypot.trim().length > 0) {
      return {
        success: false,
        errorCode: "SPAM_DETECTED",
        error: "Submission rejected.",
      };
    }

    if (Date.now() - data.formStartedAt < 1500) {
      return {
        success: false,
        errorCode: "SPAM_DETECTED",
        error: "Please review your details before submitting.",
      };
    }

    // Calendar date check (date-only YYYY-MM-DD not in past)
    if (data.expectedDeliveryDate) {
      const todayUtc = new Date().toISOString().slice(0, 10);
      if (data.expectedDeliveryDate < todayUtc) {
        return {
          success: false,
          errorCode: "VALIDATION_ERROR",
          error: "Expected delivery date cannot be in the past.",
          fieldErrors: { expectedDeliveryDate: "Expected delivery date cannot be in the past." },
        };
      }
    }

    try {
      await dbConnect();
    } catch {
      return {
        success: false,
        errorCode: "DATABASE_UNAVAILABLE",
        error: "The request service is temporarily unable to connect to the database. Please try again shortly.",
      };
    }

    // Persistent MongoDB-backed rate limiting
    const hdrs = await headers();
    const clientKey = extractTrustedClientKey(hdrs);
    const rate = await enforceCreativeRateLimit(clientKey, "creative-request", 5, 15 * 60 * 1000);
    if (!rate.allowed) {
      return {
        success: false,
        errorCode: "RATE_LIMITED",
        error: `Too many requests submitted. Please wait ${rate.retryAfterSeconds} seconds before trying again.`,
        retryAfterSeconds: rate.retryAfterSeconds,
      };
    }

    const payloadHash = computePayloadHash(data as unknown as Record<string, unknown>);

    // Idempotency check
    const existingByToken = await CreativeRequest.findOne({
      idempotencyKey: data.idempotencyKey,
    })
      .select("referenceId payloadHash project.primaryService")
      .lean();

    if (existingByToken) {
      if (existingByToken.payloadHash === payloadHash) {
        return {
          success: true,
          referenceId: String(existingByToken.referenceId),
          primaryService: String(existingByToken.project?.primaryService || data.primaryService),
          emailSent: false,
        };
      }
      return {
        success: false,
        errorCode: "DUPLICATE_CONFLICT",
        error: "A conflicting submission was detected for this session token. Please refresh and submit again.",
      };
    }

    // Generate unique referenceId with collision handling
    let referenceId = generateRequestReference();
    for (let attempt = 0; attempt < 4; attempt++) {
      const exists = await CreativeRequest.exists({ referenceId });
      if (!exists) break;
      referenceId = generateRequestReference();
    }

    const filteredServiceReqs = pickServiceRequirements(
      data.primaryService,
      (data.serviceRequirements || {}) as Record<string, unknown>
    );

    const created = await CreativeRequest.create({
      referenceId,
      idempotencyKey: data.idempotencyKey,
      payloadHash,
      submissionSource: "web-creative-form",
      preferredLanguage: data.preferredLanguage,
      client: {
        fullName: data.fullName,
        email: data.email.toLowerCase(),
        phone: data.phone || "",
        businessName: data.businessName || "",
        channelName: data.channelName || "",
        preferredContactMethod: data.preferredContactMethod,
      },
      project: {
        primaryService: data.primaryService,
        additionalServices: data.additionalServices.filter((s) => s !== data.primaryService),
        projectTitle: data.projectTitle,
        projectDescription: data.projectDescription,
        targetAudience: data.targetAudience || "",
        contentPlatform: data.contentPlatform || "",
        editingStyle: data.editingStyle || "",
        creativeObjectives: data.creativeObjectives || "",
        additionalRequirements: data.additionalRequirements || "",
        serviceRequirements: filteredServiceReqs,
      },
      assets: {
        referenceVideoLinks: data.referenceVideoLinks.filter(Boolean),
        referenceDesignLinks: data.referenceDesignLinks.filter(Boolean),
        hasScript: data.hasScript,
        hasRawFootage: data.hasRawFootage,
        hasLogo: data.hasLogo,
        hasBrandGuidelines: data.hasBrandGuidelines,
        hasExistingThumbnail: data.hasExistingThumbnail,
        assetNotes: data.assetNotes || "",
      },
      commercial: {
        estimatedBudget: data.budgetUndecided ? null : data.estimatedBudget,
        currency: data.currency,
        budgetUndecided: data.budgetUndecided,
        expectedDeliveryDate: data.flexibleDeadline ? "" : data.expectedDeliveryDate || "",
        flexibleDeadline: data.flexibleDeadline,
        priority: data.priority,
        projectFrequency: data.projectFrequency,
        additionalNotes: data.commercialNotes || "",
      },
      workflow: {
        status: "SUBMITTED",
        statusHistory: [{ status: "SUBMITTED", changedAt: new Date() }],
      },
      privacy: {
        submissionAcknowledged: true,
        privacyNoticeVersion: "2026-v1",
        acknowledgedAt: new Date(),
      },
      notification: {
        adminEmailStatus: "skipped",
        clientEmailStatus: "skipped",
      },
    });

    // Optional Resend notifications (non-blocking after persistence)
    let clientEmailSent = false;
    if (process.env.RESEND_API_KEY) {
      const resend = new Resend(process.env.RESEND_API_KEY);
      let adminStatus: "sent" | "failed" = "failed";
      let clientStatus: "sent" | "failed" = "failed";

      if (process.env.ADMIN_EMAIL) {
        try {
          await resend.emails.send({
            from: "Creative Studio <onboarding@resend.dev>",
            to: process.env.ADMIN_EMAIL,
            subject: `New Video Editing Request [${referenceId}] — ${data.primaryService}`,
            html: `<p>A new video editing request (<strong>${referenceId}</strong>) for <strong>${data.primaryService}</strong> was submitted on ${new Date().toISOString()} and is awaiting review in Bhargav Workspace.</p>`,
          });
          adminStatus = "sent";
        } catch {
          adminStatus = "failed";
        }
      }

      try {
        await resend.emails.send({
          from: "Bhargava Sri Ram — Video Editor <onboarding@resend.dev>",
          to: data.email,
          subject: `Editing Request Received [${referenceId}]`,
          html: `<p>Thank you for your request. Your reference ID is <strong>${referenceId}</strong> for <strong>${data.primaryService}</strong>. Your requirements are awaiting review before a quotation or project invitation is provided.</p>`,
        });
        clientStatus = "sent";
        clientEmailSent = true;
      } catch {
        clientStatus = "failed";
      }

      await CreativeRequest.findByIdAndUpdate(created._id, {
        $set: {
          "notification.adminEmailStatus": process.env.ADMIN_EMAIL ? adminStatus : "skipped",
          "notification.clientEmailStatus": clientStatus,
        },
      });
    }

    revalidatePath("/admin/requests");

    return {
      success: true,
      referenceId,
      primaryService: data.primaryService,
      emailSent: clientEmailSent,
    };
  } catch (err) {
    console.error("Creative request submission failed:", err);
    return {
      success: false,
      errorCode: "SERVER_ERROR",
      error: "An unexpected error occurred while saving your request. Please try again.",
    };
  }
}

// ── Server-Only Admin Review Foundation (Bhargav Workspace Phase 8) ─────────

async function requireAdminSession() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session || role !== "admin") {
    throw new Error("Unauthorized: Admin access required");
  }
  return session;
}

export async function listCreativeRequestsAdmin(params?: {
  status?: CreativeRequestStatus;
  service?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  await requireAdminSession();
  await dbConnect();

  const filter: Record<string, unknown> = {};
  if (params?.status && CREATIVE_REQUEST_STATUSES.includes(params.status)) {
    filter["workflow.status"] = params.status;
  }
  if (
    params?.service &&
    (CREATIVE_REQUEST_SERVICES as readonly string[]).includes(params.service)
  ) {
    filter["project.primaryService"] = params.service;
  }
  const safeSearch = sanitizeStringInput(params?.search, 100);
  if (safeSearch) {
    const escaped = safeSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { referenceId: { $regex: escaped, $options: "i" } },
      { "project.projectTitle": { $regex: escaped, $options: "i" } },
      { "client.fullName": { $regex: escaped, $options: "i" } },
    ];
  }

  const page = Math.max(1, params?.page || 1);
  const limit = Math.min(50, Math.max(1, params?.limit || 20));
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    CreativeRequest.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select(
        "referenceId client.fullName client.email project.primaryService project.projectTitle workflow.status commercial.priority createdAt"
      )
      .lean(),
    CreativeRequest.countDocuments(filter),
  ]);

  return {
    items: JSON.parse(JSON.stringify(items)),
    total,
    page,
    limit,
  };
}

export async function getCreativeRequestDetailAdmin(requestId: string) {
  await requireAdminSession();
  const safeId = sanitizeStringInput(requestId, 64);
  if (!safeId) return null;

  await dbConnect();
  const doc = await CreativeRequest.findById(safeId).lean();
  return doc ? JSON.parse(JSON.stringify(doc)) : null;
}

export async function updateCreativeRequestStatusAdmin(
  requestId: string,
  nextStatus: CreativeRequestStatus,
  internalNote?: string
) {
  await requireAdminSession();
  const safeId = sanitizeStringInput(requestId, 64);
  if (!safeId || !CREATIVE_REQUEST_STATUSES.includes(nextStatus)) {
    return { success: false, error: "Invalid request ID or status" };
  }

  const safeNote = sanitizeStringInput(internalNote, 500) || "";

  await dbConnect();
  const updated = await CreativeRequest.findByIdAndUpdate(
    safeId,
    {
      $set: {
        "workflow.status": nextStatus,
        "workflow.reviewedAt": new Date(),
        ...(safeNote ? { "workflow.internalNotes": safeNote } : {}),
      },
      $push: {
        "workflow.statusHistory": {
          status: nextStatus,
          changedAt: new Date(),
          ...(safeNote ? { note: safeNote } : {}),
        },
      },
    },
    { new: true }
  );

  if (!updated) {
    return { success: false, error: "Request not found" };
  }

  revalidatePath("/admin/requests");
  return { success: true };
}
