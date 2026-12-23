import * as z from "zod";

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

export const reviewCommentSchema = z
  .object({
    projectId: z.string().regex(objectIdRegex, "Invalid project ID"),
    draftId: z.string().regex(objectIdRegex, "Invalid draft ID"),
    draftVersionId: z.string().regex(objectIdRegex, "Invalid draft version ID"),
    timestampMs: z
      .union([z.number().int().min(0).max(12 * 60 * 60 * 1000), z.null()])
      .default(null),
    content: z.string().trim().min(1, "Comment cannot be empty").max(2000),
    parentCommentId: z
      .string()
      .regex(objectIdRegex, "Invalid parent comment ID")
      .optional()
      .nullable(),
  })
  .strict();

export const revisionRequestSchema = z
  .object({
    projectId: z.string().regex(objectIdRegex, "Invalid project ID"),
    draftId: z.string().regex(objectIdRegex, "Invalid draft ID"),
    sourceVersionId: z.string().regex(objectIdRegex, "Invalid draft version ID"),
    summary: z.string().trim().min(5, "Please provide a brief revision summary").max(2000),
    associatedCommentIds: z
      .array(z.string().regex(objectIdRegex))
      .max(50)
      .default([]),
  })
  .strict();

export const draftApprovalSchema = z
  .object({
    projectId: z.string().regex(objectIdRegex, "Invalid project ID"),
    draftId: z.string().regex(objectIdRegex, "Invalid draft ID"),
    draftVersionId: z.string().regex(objectIdRegex, "Invalid draft version ID"),
    decision: z.enum(["APPROVED", "CHANGES_REQUESTED"]),
    feedback: z.string().trim().max(2000).optional().default(""),
  })
  .strict();

export const finalApprovalSchema = z
  .object({
    projectId: z.string().regex(objectIdRegex, "Invalid project ID"),
    feedback: z.string().trim().max(2000).optional().default(""),
  })
  .strict();

export function validateTimestampAgainstDuration(
  timestampMs: number | null,
  durationMs: number | null | undefined
): { valid: boolean; error?: string } {
  if (timestampMs === null) {
    return { valid: true };
  }
  if (typeof durationMs !== "number" || !Number.isFinite(durationMs) || durationMs <= 0) {
    return {
      valid: false,
      error: "Video duration metadata is not verified; timestamp comments require verified duration.",
    };
  }
  if (!Number.isInteger(timestampMs) || timestampMs < 0 || timestampMs > durationMs) {
    return {
      valid: false,
      error: "Timestamp must be within the video duration.",
    };
  }
  return { valid: true };
}

export function formatTimestampMs(ms: number | null | undefined): string {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms < 0) return "General";
  const totalSec = Math.floor(ms / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}
