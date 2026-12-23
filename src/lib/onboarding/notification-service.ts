import { Types, type ClientSession } from "mongoose";
import { Resend } from "resend";
import { NotificationOutbox } from "@/models/onboarding/projects";

export interface WhatsAppAdapter {
  readonly mode: "MANUAL_LINK" | "PROVIDER_CONFIGURED";
  buildManualLink(phone: string, message: string): string;
  send?(params: {
    phone: string;
    message: string;
  }): Promise<{ ok: boolean; providerMessageId?: string; error?: string }>;
}

/**
 * Default WhatsApp adapter: builds a safe wa.me link without requiring live credentials.
 * Automated sending is disabled unless an approved provider is explicitly configured.
 */
export const defaultWhatsAppAdapter: WhatsAppAdapter = {
  mode: "MANUAL_LINK",
  buildManualLink(phone: string, message: string): string {
    const digits = phone.replace(/[^0-9]/g, "");
    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  },
};

/**
 * Enqueues a deduplicated notification in NotificationOutbox.
 * Duplicate `dedupKey` returns the existing entry idempotently without creating duplicates.
 * Never attaches unprotected private proofs or PDFs — uses authenticated action links only.
 */
export async function enqueueNotification(params: {
  dedupKey: string;
  recipientClientId?: string | null;
  recipientEmail?: string;
  recipientPhone?: string;
  channel: "EMAIL" | "WHATSAPP" | "IN_APP";
  eventType: string;
  subject: string;
  bodyText: string;
  actionUrl?: string;
  whatsappOptIn?: boolean;
  session?: ClientSession | null;
}) {
  const existing = await NotificationOutbox.findOne({
    dedupKey: params.dedupKey,
  })
    .session(params.session || null)
    .lean();
  if (existing) {
    return { deduplicated: true, notification: existing };
  }

  const isSkippedWhatsApp =
    params.channel === "WHATSAPP" && !params.whatsappOptIn;

  try {
    const [created] = await NotificationOutbox.create(
      [
        {
          dedupKey: params.dedupKey,
          recipientClientId:
            params.recipientClientId && Types.ObjectId.isValid(params.recipientClientId)
              ? new Types.ObjectId(params.recipientClientId)
              : null,
          recipientEmail: params.recipientEmail || "",
          recipientPhone: params.recipientPhone || "",
          channel: params.channel,
          eventType: params.eventType,
          subject: params.subject,
          bodyText: params.bodyText,
          actionUrl: params.actionUrl || "",
          status: isSkippedWhatsApp
            ? "SKIPPED_OPT_OUT"
            : params.channel === "IN_APP"
            ? "SENT"
            : "PENDING",
          sentAt: params.channel === "IN_APP" ? new Date() : null,
        },
      ],
      params.session ? { session: params.session } : {}
    );
    return { deduplicated: false, notification: created };
  } catch {
    // Unique index race on dedupKey
    const raced = await NotificationOutbox.findOne({
      dedupKey: params.dedupKey,
    })
      .session(params.session || null)
      .lean();
    return { deduplicated: true, notification: raced };
  }
}

/**
 * Dispatches pending EMAIL/WHATSAPP outbox items with exponential retry backoff.
 * Notification failure NEVER invalidates already-committed business transitions.
 */
export async function dispatchPendingOutbox(limit = 20) {
  const now = new Date();
  const pending = await NotificationOutbox.find({
    status: { $in: ["PENDING", "FAILED"] },
    $expr: { $lt: ["$attempts", "$maxAttempts"] },
    $or: [{ nextRetryAt: null }, { nextRetryAt: { $lte: now } }],
  })
    .sort({ createdAt: 1 })
    .limit(limit);

  let sent = 0;
  let failed = 0;

  for (const item of pending) {
    item.attempts += 1;
    try {
      if (item.channel === "EMAIL") {
        if (!item.recipientEmail) {
          throw new Error("Missing recipient email");
        }
        if (process.env.RESEND_API_KEY) {
          const resend = new Resend(process.env.RESEND_API_KEY);
          const result = await resend.emails.send({
            from: "Bhargav Workspace <onboarding@resend.dev>",
            to: item.recipientEmail,
            subject: item.subject,
            text: item.actionUrl
              ? `${item.bodyText}\n\nOpen in portal: ${item.actionUrl}`
              : item.bodyText,
          });
          item.providerMessageId =
            (result as { data?: { id?: string } })?.data?.id || "resend-ok";
        } else {
          // Sandbox / test mode: mark sent without live provider credentials
          item.providerMessageId = "sandbox-email-log";
        }
        item.status = "SENT";
        item.sentAt = new Date();
        item.lastError = "";
        sent++;
      } else if (item.channel === "WHATSAPP") {
        // Default manual link adapter: no live WhatsApp API call unless configured
        item.providerMessageId = defaultWhatsAppAdapter.buildManualLink(
          item.recipientPhone || "",
          `${item.subject}: ${item.bodyText}`
        );
        item.status = "SENT";
        item.sentAt = new Date();
        sent++;
      }
    } catch (err) {
      item.status = "FAILED";
      item.lastError = err instanceof Error ? err.message : "Dispatch failed";
      const backoffMs = Math.min(60, 2 ** item.attempts) * 60 * 1000;
      item.nextRetryAt = new Date(Date.now() + backoffMs);
      failed++;
    }
    await item.save();
  }

  return { processed: pending.length, sent, failed };
}
