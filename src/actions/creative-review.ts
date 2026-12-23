"use server";

import crypto from "crypto";
import { Types } from "mongoose";
import { getServerSession } from "next-auth/next";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import {
  requireCreativeClientSession,
  requireCreativeProjectAccess,
} from "@/lib/creative/portal-auth";
import { creativeStorageAdapter, getStorageStatus } from "@/lib/creative/storage-adapter";
import { sanitizeStringInput } from "@/lib/creative/media-security";
import {
  draftApprovalSchema,
  finalApprovalSchema,
  reviewCommentSchema,
  revisionRequestSchema,
  validateTimestampAgainstDuration,
} from "@/lib/creative/review-validation";
import {
  CreativeAuditLog,
  CreativeClientProject,
  CreativeNotification,
  CreativeProjectFile,
  ProjectMembership,
} from "@/models/creative/CreativeWorkspace";
import {
  COMMENT_STATUSES,
  CreativeApproval,
  CreativeDeliverable,
  CreativeDraft,
  CreativeDraftVersion,
  CreativeReviewComment,
  CreativeRevisionRequest,
  REVISION_STATUSES,
  type CommentStatus,
  type RevisionStatus,
} from "@/models/creative/CreativeReview";

const CLIENT_VISIBLE_VERSION_STATES = [
  "READY_FOR_REVIEW",
  "UNDER_REVIEW",
  "CHANGES_REQUESTED",
  "APPROVED",
  "SUPERSEDED",
];

async function requireAdminUser() {
  const session = await getServerSession(authOptions);
  const su = session?.user as { id?: string; role?: string; name?: string } | undefined;
  if (!session || su?.role !== "admin" || !su.id) {
    throw new Error("Unauthorized: Admin access required");
  }
  return { id: su.id, name: su.name || "Admin" };
}

// ── Client Review Queries ──────────────────────────────────────────────────

export async function getClientReviewOverview() {
  const client = await requireCreativeClientSession();
  await dbConnect();

  const memberships = await ProjectMembership.find({
    userId: new Types.ObjectId(client.userId),
    status: "ACTIVE",
  })
    .select("projectId")
    .lean();

  const projectIds = memberships.map((m) => m.projectId as Types.ObjectId);
  if (projectIds.length === 0) return [];

  const [projects, drafts] = await Promise.all([
    CreativeClientProject.find({ _id: { $in: projectIds } })
      .select("title projectRef status")
      .sort({ updatedAt: -1 })
      .lean(),
    CreativeDraft.find({ projectId: { $in: projectIds }, archived: false })
      .select("projectId title currentReviewStatus")
      .lean(),
  ]);

  return projects.map((p) => {
    const pDrafts = drafts.filter((d) => String(d.projectId) === String(p._id));
    return {
      projectId: String(p._id),
      projectRef: String(p.projectRef),
      title: String(p.title),
      status: String(p.status),
      draftsCount: pDrafts.length,
      awaitingReviewCount: pDrafts.filter((d) =>
        ["READY_FOR_REVIEW", "UNDER_REVIEW"].includes(String(d.currentReviewStatus))
      ).length,
    };
  });
}

export async function getProjectReviewWorkspace(projectId: string, requestedVersionId?: string) {
  await requireCreativeProjectAccess(projectId);
  await dbConnect();

  const pId = new Types.ObjectId(projectId);
  const [project, drafts, versions, revisions, approvals] = await Promise.all([
    CreativeClientProject.findById(pId).select("title projectRef status").lean(),
    CreativeDraft.find({ projectId: pId, archived: false }).sort({ createdAt: 1 }).lean(),
    CreativeDraftVersion.find({
      projectId: pId,
      reviewState: { $in: CLIENT_VISIBLE_VERSION_STATES },
      uploadStatus: "COMPLETED",
    })
      .sort({ versionNumber: -1 })
      .lean(),
    CreativeRevisionRequest.find({ projectId: pId }).sort({ createdAt: -1 }).lean(),
    CreativeApproval.find({ projectId: pId }).sort({ createdAt: -1 }).lean(),
  ]);

  if (!project) return null;

  const selectedVersion =
    (requestedVersionId &&
      Types.ObjectId.isValid(requestedVersionId) &&
      versions.find((v) => String(v._id) === requestedVersionId)) ||
    versions[0] ||
    null;

  const comments = selectedVersion
    ? await CreativeReviewComment.find({
        projectId: pId,
        draftVersionId: selectedVersion._id,
        archived: false,
      })
        .sort({ timestampMs: 1, createdAt: 1 })
        .lean()
    : [];

  const storage = getStorageStatus();

  return {
    storageConfigured: storage.configured,
    storageReason: storage.reason,
    project: {
      id: String(project._id),
      projectRef: String(project.projectRef),
      title: String(project.title),
      status: String(project.status),
    },
    drafts: drafts.map((d) => ({
      id: String(d._id),
      title: String(d.title),
      description: String(d.description || ""),
      deliverableType: String(d.deliverableType),
      currentReviewStatus: String(d.currentReviewStatus),
    })),
    versions: versions.map((v) => ({
      id: String(v._id),
      draftId: String(v.draftId),
      versionNumber: Number(v.versionNumber),
      versionTitle: String(v.versionTitle),
      versionNotes: String(v.versionNotes || ""),
      durationMs: typeof v.durationMs === "number" ? v.durationMs : null,
      aspectRatio: String(v.aspectRatio || "16:9"),
      reviewState: String(v.reviewState),
      publishedForReviewAt: v.publishedForReviewAt
        ? new Date(v.publishedForReviewAt).toISOString()
        : "",
    })),
    selectedVersionId: selectedVersion ? String(selectedVersion._id) : null,
    comments: comments.map((c) => ({
      id: String(c._id),
      draftVersionId: String(c.draftVersionId),
      authorRole: String(c.authorRole),
      authorName: String(c.authorName),
      timestampMs: typeof c.timestampMs === "number" ? c.timestampMs : null,
      content: String(c.content),
      status: String(c.status),
      parentCommentId: c.parentCommentId ? String(c.parentCommentId) : null,
      createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : "",
    })),
    revisions: revisions.map((r) => ({
      id: String(r._id),
      sourceVersionId: String(r.sourceVersionId),
      summary: String(r.summary),
      status: String(r.status),
      adminResponse: String(r.adminResponse || ""),
      createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : "",
    })),
    approvals: approvals.map((a) => ({
      id: String(a._id),
      draftVersionId: a.draftVersionId ? String(a.draftVersionId) : null,
      approvalType: String(a.approvalType),
      decision: String(a.decision),
      feedback: String(a.feedback || ""),
      createdAt: a.createdAt ? new Date(a.createdAt).toISOString() : "",
    })),
  };
}

export async function getAuthorizedDraftPlaybackUrl(projectId: string, versionId: string) {
  await requireCreativeProjectAccess(projectId);
  if (!Types.ObjectId.isValid(versionId)) {
    return { success: false, error: "Invalid draft version ID." };
  }

  await dbConnect();
  const version = await CreativeDraftVersion.findOne({
    _id: new Types.ObjectId(versionId),
    projectId: new Types.ObjectId(projectId),
    reviewState: { $in: CLIENT_VISIBLE_VERSION_STATES },
    uploadStatus: "COMPLETED",
  }).lean();

  if (!version || !version.storageKey) {
    return { success: false, error: "Draft media is not available for playback." };
  }

  const signed = await creativeStorageAdapter.createAuthorizedDownloadUrl({
    objectKey: String(version.storageKey),
    expiresInSeconds: 900,
  });

  if (!signed.success || !signed.data) {
    return {
      success: false,
      error: signed.error || "Private media playback is not configured.",
    };
  }

  return {
    success: true,
    playbackUrl: signed.data.downloadUrl,
    expiresAt: signed.data.expiresAt,
  };
}

// ── Client Review Mutations ────────────────────────────────────────────────

export async function addReviewComment(rawInput: unknown) {
  const parsed = reviewCommentSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "Invalid comment data." };
  }

  const input = parsed.data;
  const { client } = await requireCreativeProjectAccess(input.projectId);
  await dbConnect();

  const version = await CreativeDraftVersion.findOne({
    _id: new Types.ObjectId(input.draftVersionId),
    draftId: new Types.ObjectId(input.draftId),
    projectId: new Types.ObjectId(input.projectId),
    reviewState: { $in: CLIENT_VISIBLE_VERSION_STATES },
  }).lean();

  if (!version) {
    return { success: false, error: "Draft version is not available for feedback." };
  }

  const tsCheck = validateTimestampAgainstDuration(input.timestampMs, version.durationMs);
  if (!tsCheck.valid) {
    return { success: false, error: tsCheck.error };
  }

  if (input.parentCommentId) {
    const parent = await CreativeReviewComment.findOne({
      _id: new Types.ObjectId(input.parentCommentId),
      draftVersionId: version._id,
      projectId: new Types.ObjectId(input.projectId),
    }).lean();
    if (!parent) {
      return { success: false, error: "Parent comment does not belong to this draft version." };
    }
  }

  const created = await CreativeReviewComment.create({
    projectId: new Types.ObjectId(input.projectId),
    draftId: new Types.ObjectId(input.draftId),
    draftVersionId: version._id,
    authorUserId: new Types.ObjectId(client.userId),
    authorRole: "client",
    authorName: client.fullName,
    timestampMs: input.timestampMs,
    content: input.content,
    status: "OPEN",
    parentCommentId: input.parentCommentId ? new Types.ObjectId(input.parentCommentId) : null,
  });

  await CreativeAuditLog.create({
    actorUserId: new Types.ObjectId(client.userId),
    actorRole: "client",
    action: "REVIEW_COMMENT_ADDED",
    targetType: "CreativeReviewComment",
    targetId: String(created._id),
    metadata: { projectId: input.projectId, draftVersionId: input.draftVersionId },
  });

  revalidatePath(`/video-editor/client-portal/review/${input.projectId}`);
  return {
    success: true,
    comment: {
      id: String(created._id),
      draftVersionId: String(created.draftVersionId),
      authorRole: "client",
      authorName: client.fullName,
      timestampMs: created.timestampMs,
      content: created.content,
      status: "OPEN",
      parentCommentId: created.parentCommentId ? String(created.parentCommentId) : null,
      createdAt: created.createdAt.toISOString(),
    },
  };
}

export async function reopenReviewComment(projectId: string, commentId: string) {
  const { client } = await requireCreativeProjectAccess(projectId);
  if (!Types.ObjectId.isValid(commentId)) {
    return { success: false, error: "Invalid comment ID." };
  }
  await dbConnect();

  const updated = await CreativeReviewComment.findOneAndUpdate(
    {
      _id: new Types.ObjectId(commentId),
      projectId: new Types.ObjectId(projectId),
      status: "RESOLVED",
    },
    { $set: { status: "REOPENED", reopenedAt: new Date() } },
    { new: true }
  );

  if (!updated) {
    return { success: false, error: "Comment not found or not resolved." };
  }

  await CreativeAuditLog.create({
    actorUserId: new Types.ObjectId(client.userId),
    actorRole: "client",
    action: "REVIEW_COMMENT_REOPENED",
    targetType: "CreativeReviewComment",
    targetId: commentId,
  });

  revalidatePath(`/video-editor/client-portal/review/${projectId}`);
  return { success: true };
}

export async function submitRevisionRequest(rawInput: unknown) {
  const parsed = revisionRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "Invalid revision request." };
  }
  const input = parsed.data;
  const { client } = await requireCreativeProjectAccess(input.projectId);
  await dbConnect();

  const version = await CreativeDraftVersion.findOne({
    _id: new Types.ObjectId(input.sourceVersionId),
    draftId: new Types.ObjectId(input.draftId),
    projectId: new Types.ObjectId(input.projectId),
    reviewState: { $in: ["READY_FOR_REVIEW", "UNDER_REVIEW"] },
  });

  if (!version) {
    return { success: false, error: "This draft version is not eligible for a revision request." };
  }

  const existingOpen = await CreativeRevisionRequest.exists({
    sourceVersionId: version._id,
    status: { $in: ["REQUESTED", "ACCEPTED", "IN_PROGRESS"] },
  });
  if (existingOpen) {
    return { success: false, error: "An active revision request already exists for this version." };
  }

  const revision = await CreativeRevisionRequest.create({
    projectId: new Types.ObjectId(input.projectId),
    draftId: new Types.ObjectId(input.draftId),
    sourceVersionId: version._id,
    requestedBy: new Types.ObjectId(client.userId),
    summary: input.summary,
    associatedCommentIds: input.associatedCommentIds.map((id) => new Types.ObjectId(id)),
    status: "REQUESTED",
  });

  version.reviewState = "CHANGES_REQUESTED";
  await version.save();

  await CreativeDraft.findByIdAndUpdate(input.draftId, {
    $set: { currentReviewStatus: "CHANGES_REQUESTED" },
  });
  await CreativeClientProject.findByIdAndUpdate(input.projectId, {
    $set: { status: "REVISION_REQUESTED" },
    $push: {
      statusHistory: { status: "REVISION_REQUESTED", changedAt: new Date() },
    },
  });

  await CreativeAuditLog.create({
    actorUserId: new Types.ObjectId(client.userId),
    actorRole: "client",
    action: "REVISION_REQUESTED",
    targetType: "CreativeRevisionRequest",
    targetId: String(revision._id),
    metadata: { projectId: input.projectId, sourceVersionId: input.sourceVersionId },
  });

  revalidatePath(`/video-editor/client-portal/review/${input.projectId}`);
  revalidatePath("/video-editor/client-portal/revisions");
  return { success: true, revisionId: String(revision._id) };
}

export async function submitDraftApproval(rawInput: unknown) {
  const parsed = draftApprovalSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "Invalid approval payload." };
  }
  const input = parsed.data;
  const { client } = await requireCreativeProjectAccess(input.projectId);
  await dbConnect();

  const version = await CreativeDraftVersion.findOne({
    _id: new Types.ObjectId(input.draftVersionId),
    draftId: new Types.ObjectId(input.draftId),
    projectId: new Types.ObjectId(input.projectId),
    reviewState: { $in: ["READY_FOR_REVIEW", "UNDER_REVIEW"] },
  });

  if (!version) {
    return { success: false, error: "This draft version is not eligible for approval." };
  }

  const alreadyApproved = await CreativeApproval.exists({
    draftVersionId: version._id,
    approvalType: "DRAFT_APPROVAL",
    decision: "APPROVED",
    superseded: false,
  });
  if (alreadyApproved) {
    return { success: false, error: "This draft version has already been approved." };
  }

  const approval = await CreativeApproval.create({
    projectId: new Types.ObjectId(input.projectId),
    draftId: new Types.ObjectId(input.draftId),
    draftVersionId: version._id,
    approvedBy: new Types.ObjectId(client.userId),
    approvalType: "DRAFT_APPROVAL",
    decision: input.decision,
    feedback: input.feedback,
  });

  version.reviewState = input.decision === "APPROVED" ? "APPROVED" : "CHANGES_REQUESTED";
  await version.save();

  await CreativeDraft.findByIdAndUpdate(input.draftId, {
    $set: {
      currentReviewStatus: input.decision === "APPROVED" ? "APPROVED" : "CHANGES_REQUESTED",
    },
  });

  await CreativeAuditLog.create({
    actorUserId: new Types.ObjectId(client.userId),
    actorRole: "client",
    action: "DRAFT_APPROVAL_RECORDED",
    targetType: "CreativeApproval",
    targetId: String(approval._id),
    metadata: { draftVersionId: input.draftVersionId, decision: input.decision },
  });

  revalidatePath(`/video-editor/client-portal/review/${input.projectId}`);
  return { success: true };
}

export async function submitFinalApproval(rawInput: unknown) {
  const parsed = finalApprovalSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: "Invalid final approval request." };
  }
  const input = parsed.data;
  const { client } = await requireCreativeProjectAccess(input.projectId);
  await dbConnect();

  const hasApprovedVersion = await CreativeDraftVersion.exists({
    projectId: new Types.ObjectId(input.projectId),
    reviewState: "APPROVED",
  });
  if (!hasApprovedVersion) {
    return { success: false, error: "At least one draft version must be approved before final approval." };
  }

  const alreadyFinal = await CreativeApproval.exists({
    projectId: new Types.ObjectId(input.projectId),
    approvalType: "FINAL_APPROVAL",
    decision: "APPROVED",
    superseded: false,
  });
  if (alreadyFinal) {
    return { success: false, error: "Final approval has already been recorded for this project." };
  }

  const approval = await CreativeApproval.create({
    projectId: new Types.ObjectId(input.projectId),
    approvedBy: new Types.ObjectId(client.userId),
    approvalType: "FINAL_APPROVAL",
    decision: "APPROVED",
    feedback: input.feedback,
  });

  await CreativeClientProject.findByIdAndUpdate(input.projectId, {
    $set: { status: "FINAL_APPROVAL" },
    $push: { statusHistory: { status: "FINAL_APPROVAL", changedAt: new Date() } },
  });

  await CreativeAuditLog.create({
    actorUserId: new Types.ObjectId(client.userId),
    actorRole: "client",
    action: "FINAL_APPROVAL_RECORDED",
    targetType: "CreativeApproval",
    targetId: String(approval._id),
    metadata: { projectId: input.projectId },
  });

  revalidatePath(`/video-editor/client-portal/review/${input.projectId}`);
  revalidatePath(`/video-editor/client-portal/projects/${input.projectId}`);
  return { success: true };
}

export async function getClientRevisionsOverview() {
  const client = await requireCreativeClientSession();
  await dbConnect();

  const memberships = await ProjectMembership.find({
    userId: new Types.ObjectId(client.userId),
    status: "ACTIVE",
  })
    .select("projectId")
    .lean();
  const projectIds = memberships.map((m) => m.projectId as Types.ObjectId);
  if (projectIds.length === 0) return [];

  const [projects, revisions] = await Promise.all([
    CreativeClientProject.find({ _id: { $in: projectIds } }).select("title projectRef").lean(),
    CreativeRevisionRequest.find({ projectId: { $in: projectIds } }).sort({ createdAt: -1 }).lean(),
  ]);
  const map = new Map(projects.map((p) => [String(p._id), p]));

  return revisions.map((r) => {
    const p = map.get(String(r.projectId));
    return {
      id: String(r._id),
      projectId: String(r.projectId),
      projectTitle: p ? String(p.title) : "",
      projectRef: p ? String(p.projectRef) : "",
      summary: String(r.summary),
      status: String(r.status),
      adminResponse: String(r.adminResponse || ""),
      createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : "",
    };
  });
}

export async function getClientReleasedDeliverables() {
  const client = await requireCreativeClientSession();
  await dbConnect();

  const memberships = await ProjectMembership.find({
    userId: new Types.ObjectId(client.userId),
    status: "ACTIVE",
  })
    .select("projectId")
    .lean();
  const projectIds = memberships.map((m) => m.projectId as Types.ObjectId);
  const storage = getStorageStatus();
  if (projectIds.length === 0) {
    return { storageConfigured: storage.configured, storageReason: storage.reason, deliverables: [] };
  }

  const [projects, deliverables] = await Promise.all([
    CreativeClientProject.find({ _id: { $in: projectIds } }).select("title projectRef").lean(),
    CreativeDeliverable.find({
      projectId: { $in: projectIds },
      availabilityStatus: "RELEASED",
    })
      .sort({ releasedAt: -1 })
      .lean(),
  ]);
  const map = new Map(projects.map((p) => [String(p._id), p]));

  return {
    storageConfigured: storage.configured,
    storageReason: storage.reason,
    deliverables: deliverables.map((d) => {
      const p = map.get(String(d.projectId));
      return {
        id: String(d._id),
        projectId: String(d.projectId),
        projectTitle: p ? String(p.title) : "",
        projectRef: p ? String(p.projectRef) : "",
        title: String(d.title),
        deliverableType: String(d.deliverableType),
        outputFormat: String(d.outputFormat),
        fileSize: Number(d.fileSize),
        releasedAt: d.releasedAt ? new Date(d.releasedAt).toISOString() : "",
      };
    }),
  };
}

export async function getAuthorizedDeliverableDownloadUrl(deliverableId: string) {
  if (!Types.ObjectId.isValid(deliverableId)) {
    return { success: false, error: "Invalid deliverable ID." };
  }
  await dbConnect();
  const deliverable = await CreativeDeliverable.findOne({
    _id: new Types.ObjectId(deliverableId),
    availabilityStatus: "RELEASED",
  }).lean();
  if (!deliverable) {
    return { success: false, error: "Deliverable not found or not released." };
  }

  const { client } = await requireCreativeProjectAccess(String(deliverable.projectId));
  const fileDoc = await CreativeProjectFile.findById(deliverable.fileId).lean();
  if (!fileDoc || !fileDoc.storageKey) {
    return { success: false, error: "Deliverable storage reference is missing." };
  }

  const signed = await creativeStorageAdapter.createAuthorizedDownloadUrl({
    objectKey: String(fileDoc.storageKey),
    expiresInSeconds: 600,
  });

  if (!signed.success || !signed.data) {
    return { success: false, error: signed.error || "Storage provider is not configured." };
  }

  await CreativeAuditLog.create({
    actorUserId: new Types.ObjectId(client.userId),
    actorRole: "client",
    action: "DELIVERABLE_DOWNLOAD_ISSUED",
    targetType: "CreativeDeliverable",
    targetId: deliverableId,
  });

  return { success: true, downloadUrl: signed.data.downloadUrl };
}

// ── Admin Review Operations (Gated by role === "admin") ────────────────────

export async function createCreativeDraftAdmin(params: {
  projectId: string;
  title: string;
  description?: string;
  deliverableType?: "video" | "thumbnail" | "graphic" | "audio" | "other";
}) {
  const admin = await requireAdminUser();
  if (!Types.ObjectId.isValid(params.projectId)) {
    return { success: false, error: "Invalid project ID" };
  }
  const title = sanitizeStringInput(params.title, 200);
  if (!title) return { success: false, error: "Draft title is required" };

  await dbConnect();
  const draft = await CreativeDraft.create({
    projectId: new Types.ObjectId(params.projectId),
    title,
    description: sanitizeStringInput(params.description, 1500) || "",
    deliverableType: params.deliverableType || "video",
    createdBy: new Types.ObjectId(admin.id),
  });

  return { success: true, draftId: String(draft._id) };
}

export async function initiateDraftVersionUploadAdmin(params: {
  projectId: string;
  draftId: string;
  filename: string;
  mimeType: string;
  fileSize: number;
  versionTitle: string;
  versionNotes?: string;
  aspectRatio?: "16:9" | "9:16" | "1:1" | "4:5";
}) {
  const admin = await requireAdminUser();
  const storage = getStorageStatus();
  if (!storage.configured) {
    return { success: false, error: storage.reason || "Storage is not configured." };
  }
  if (!Types.ObjectId.isValid(params.projectId) || !Types.ObjectId.isValid(params.draftId)) {
    return { success: false, error: "Invalid project or draft ID" };
  }

  await dbConnect();
  const latest = await CreativeDraftVersion.findOne({ draftId: new Types.ObjectId(params.draftId) })
    .sort({ versionNumber: -1 })
    .select("versionNumber")
    .lean();
  const nextVersion = (latest?.versionNumber || 0) + 1;

  const safeFilename = (sanitizeStringInput(params.filename, 200) || "draft.mp4")
    .replace(/[^a-zA-Z0-9._-]/g, "_");
  const publicId = `creative-drafts/${params.projectId}/${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${safeFilename}`;
  const timestamp = Math.floor(Date.now() / 1000);
  const signPayload = `public_id=${publicId}&timestamp=${timestamp}&type=authenticated${process.env.CLOUDINARY_API_SECRET!}`;
  const signature = crypto.createHash("sha1").update(signPayload).digest("hex");

  const fileRecord = await CreativeProjectFile.create({
    projectId: new Types.ObjectId(params.projectId),
    uploaderId: new Types.ObjectId(admin.id),
    uploaderRole: "admin",
    originalFilename: safeFilename,
    storageKey: publicId,
    storageProvider: "cloudinary",
    mimeType: params.mimeType,
    fileSize: params.fileSize,
    category: "deliverable",
    visibility: "ADMIN_ONLY",
    uploadStatus: "PENDING",
  });

  const version = await CreativeDraftVersion.create({
    draftId: new Types.ObjectId(params.draftId),
    projectId: new Types.ObjectId(params.projectId),
    versionNumber: nextVersion,
    fileId: fileRecord._id,
    storageKey: publicId,
    storageProvider: "cloudinary",
    versionTitle: sanitizeStringInput(params.versionTitle, 200) || `Version ${nextVersion}`,
    versionNotes: sanitizeStringInput(params.versionNotes, 2000) || "",
    aspectRatio: params.aspectRatio || "16:9",
    mimeType: params.mimeType,
    fileSize: params.fileSize,
    reviewState: "UPLOADING",
    uploadStatus: "PENDING",
    uploadedBy: new Types.ObjectId(admin.id),
  });

  return {
    success: true,
    versionId: String(version._id),
    fileId: String(fileRecord._id),
    uploadTarget: {
      url: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME!}/video/upload`,
      apiKey: process.env.CLOUDINARY_API_KEY!,
      timestamp,
      signature,
      publicId,
      type: "authenticated",
    },
  };
}

export async function publishDraftVersionForReviewAdmin(params: {
  projectId: string;
  draftId: string;
  versionId: string;
  durationMs: number;
}) {
  const admin = await requireAdminUser();
  if (
    !Types.ObjectId.isValid(params.projectId) ||
    !Types.ObjectId.isValid(params.draftId) ||
    !Types.ObjectId.isValid(params.versionId)
  ) {
    return { success: false, error: "Invalid identifiers" };
  }

  await dbConnect();
  const version = await CreativeDraftVersion.findOneAndUpdate(
    {
      _id: new Types.ObjectId(params.versionId),
      draftId: new Types.ObjectId(params.draftId),
      projectId: new Types.ObjectId(params.projectId),
    },
    {
      $set: {
        uploadStatus: "COMPLETED",
        reviewState: "READY_FOR_REVIEW",
        durationMs: Math.max(1000, Math.floor(params.durationMs)),
        publishedForReviewAt: new Date(),
      },
    },
    { new: true }
  );

  if (!version) return { success: false, error: "Draft version not found" };

  await CreativeDraft.findByIdAndUpdate(params.draftId, {
    $set: { currentVersionId: version._id, currentReviewStatus: "READY_FOR_REVIEW" },
  });
  await CreativeClientProject.findByIdAndUpdate(params.projectId, {
    $set: { status: "CLIENT_REVIEW" },
    $push: { statusHistory: { status: "CLIENT_REVIEW", changedAt: new Date() } },
  });

  const memberships = await ProjectMembership.find({
    projectId: new Types.ObjectId(params.projectId),
    status: "ACTIVE",
  })
    .select("userId")
    .lean();

  for (const m of memberships) {
    await CreativeNotification.create({
      recipientUserId: m.userId,
      projectId: new Types.ObjectId(params.projectId),
      eventType: "DRAFT_READY_FOR_REVIEW",
      title: "New Draft Ready for Review",
      body: `${version.versionTitle} is ready for your timestamp feedback.`,
      targetPath: `/video-editor/client-portal/review/${params.projectId}`,
    });
  }

  await CreativeAuditLog.create({
    actorUserId: new Types.ObjectId(admin.id),
    actorRole: "admin",
    action: "DRAFT_VERSION_PUBLISHED",
    targetType: "CreativeDraftVersion",
    targetId: params.versionId,
  });

  revalidatePath(`/video-editor/client-portal/review/${params.projectId}`);
  return { success: true };
}

export async function updateCommentStatusAdmin(commentId: string, status: CommentStatus) {
  const admin = await requireAdminUser();
  if (!Types.ObjectId.isValid(commentId) || !COMMENT_STATUSES.includes(status)) {
    return { success: false, error: "Invalid comment ID or status" };
  }
  await dbConnect();
  const update: Record<string, unknown> = { status };
  if (status === "RESOLVED") {
    update.resolvedAt = new Date();
    update.resolvedBy = new Types.ObjectId(admin.id);
  }
  await CreativeReviewComment.findByIdAndUpdate(commentId, { $set: update });
  return { success: true };
}

export async function updateRevisionStatusAdmin(
  revisionId: string,
  status: RevisionStatus,
  adminResponse?: string
) {
  await requireAdminUser();
  if (!Types.ObjectId.isValid(revisionId) || !REVISION_STATUSES.includes(status)) {
    return { success: false, error: "Invalid revision ID or status" };
  }
  await dbConnect();
  await CreativeRevisionRequest.findByIdAndUpdate(revisionId, {
    $set: {
      status,
      ...(adminResponse ? { adminResponse: sanitizeStringInput(adminResponse, 2000) || "" } : {}),
      ...(status === "COMPLETED" ? { completedAt: new Date() } : {}),
    },
  });
  return { success: true };
}

export async function releaseDeliverableAdmin(params: {
  projectId: string;
  fileId: string;
  approvedVersionId?: string;
  title: string;
  deliverableType: "video" | "thumbnail" | "graphic" | "carousel" | "subtitle" | "audio" | "other";
  outputFormat: string;
}) {
  const admin = await requireAdminUser();
  if (!Types.ObjectId.isValid(params.projectId) || !Types.ObjectId.isValid(params.fileId)) {
    return { success: false, error: "Invalid project or file ID" };
  }
  await dbConnect();
  const fileDoc = await CreativeProjectFile.findOne({
    _id: new Types.ObjectId(params.fileId),
    projectId: new Types.ObjectId(params.projectId),
  }).lean();
  if (!fileDoc) return { success: false, error: "File not found for this project" };

  const deliverable = await CreativeDeliverable.create({
    projectId: new Types.ObjectId(params.projectId),
    approvedVersionId:
      params.approvedVersionId && Types.ObjectId.isValid(params.approvedVersionId)
        ? new Types.ObjectId(params.approvedVersionId)
        : undefined,
    fileId: fileDoc._id,
    title: sanitizeStringInput(params.title, 200) || String(fileDoc.originalFilename),
    deliverableType: params.deliverableType,
    outputFormat: sanitizeStringInput(params.outputFormat, 40) || "MP4",
    fileSize: Number(fileDoc.fileSize || 0),
    availabilityStatus: "RELEASED",
    releasedBy: new Types.ObjectId(admin.id),
    releasedAt: new Date(),
  });

  await CreativeAuditLog.create({
    actorUserId: new Types.ObjectId(admin.id),
    actorRole: "admin",
    action: "DELIVERABLE_RELEASED",
    targetType: "CreativeDeliverable",
    targetId: String(deliverable._id),
  });

  revalidatePath("/video-editor/client-portal/downloads");
  return { success: true, deliverableId: String(deliverable._id) };
}
