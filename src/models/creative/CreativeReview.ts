import mongoose, { Schema, Document, Types } from "mongoose";
import {
  DRAFT_VERSION_STATES,
  COMMENT_STATUSES,
  REVISION_STATUSES,
  type DraftVersionState,
  type CommentStatus,
  type RevisionStatus,
} from "@/lib/creative/constants";

export {
  DRAFT_VERSION_STATES,
  COMMENT_STATUSES,
  REVISION_STATUSES,
  type DraftVersionState,
  type CommentStatus,
  type RevisionStatus,
};

export interface ICreativeDraft extends Document {
  projectId: Types.ObjectId;
  title: string;
  description?: string;
  deliverableType: "video" | "thumbnail" | "graphic" | "audio" | "other";
  currentVersionId?: Types.ObjectId;
  currentReviewStatus:
    | "DRAFT"
    | "READY_FOR_REVIEW"
    | "UNDER_REVIEW"
    | "CHANGES_REQUESTED"
    | "APPROVED"
    | "ARCHIVED";
  createdBy: Types.ObjectId;
  archived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CreativeDraftSchema = new Schema<ICreativeDraft>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "CreativeClientProject", required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 1500, default: "" },
    deliverableType: {
      type: String,
      enum: ["video", "thumbnail", "graphic", "audio", "other"],
      default: "video",
    },
    currentVersionId: { type: Schema.Types.ObjectId, ref: "CreativeDraftVersion" },
    currentReviewStatus: {
      type: String,
      enum: ["DRAFT", "READY_FOR_REVIEW", "UNDER_REVIEW", "CHANGES_REQUESTED", "APPROVED", "ARCHIVED"],
      default: "DRAFT",
    },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

CreativeDraftSchema.index({ projectId: 1, archived: 1, createdAt: -1 });

export interface ICreativeDraftVersion extends Document {
  draftId: Types.ObjectId;
  projectId: Types.ObjectId;
  versionNumber: number;
  fileId?: Types.ObjectId;
  storageKey?: string;
  storageProvider: "cloudinary" | "none";
  versionTitle: string;
  versionNotes?: string;
  durationMs: number | null;
  aspectRatio: "16:9" | "9:16" | "1:1" | "4:5";
  width?: number;
  height?: number;
  fileSize?: number;
  mimeType?: string;
  reviewState: DraftVersionState;
  uploadStatus: "PENDING" | "COMPLETED" | "FAILED";
  uploadedBy: Types.ObjectId;
  publishedForReviewAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const CreativeDraftVersionSchema = new Schema<ICreativeDraftVersion>(
  {
    draftId: { type: Schema.Types.ObjectId, ref: "CreativeDraft", required: true },
    projectId: { type: Schema.Types.ObjectId, ref: "CreativeClientProject", required: true },
    versionNumber: { type: Number, required: true, min: 1 },
    fileId: { type: Schema.Types.ObjectId, ref: "CreativeProjectFile" },
    storageKey: { type: String, trim: true },
    storageProvider: { type: String, enum: ["cloudinary", "none"], default: "none" },
    versionTitle: { type: String, required: true, trim: true, maxlength: 200 },
    versionNotes: { type: String, trim: true, maxlength: 2000, default: "" },
    durationMs: { type: Number, default: null, min: 0 },
    aspectRatio: { type: String, enum: ["16:9", "9:16", "1:1", "4:5"], default: "16:9" },
    width: { type: Number, min: 1 },
    height: { type: Number, min: 1 },
    fileSize: { type: Number, min: 0 },
    mimeType: { type: String, trim: true },
    reviewState: { type: String, enum: DRAFT_VERSION_STATES, default: "DRAFT" },
    uploadStatus: { type: String, enum: ["PENDING", "COMPLETED", "FAILED"], default: "PENDING" },
    uploadedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    publishedForReviewAt: { type: Date, default: null },
  },
  { timestamps: true }
);

CreativeDraftVersionSchema.index({ draftId: 1, versionNumber: 1 }, { unique: true });
CreativeDraftVersionSchema.index({ projectId: 1, reviewState: 1 });

export interface ICreativeReviewComment extends Document {
  projectId: Types.ObjectId;
  draftId: Types.ObjectId;
  draftVersionId: Types.ObjectId;
  authorUserId: Types.ObjectId;
  authorRole: "client" | "admin";
  authorName: string;
  timestampMs: number | null;
  content: string;
  status: CommentStatus;
  parentCommentId?: Types.ObjectId | null;
  resolvedAt?: Date | null;
  resolvedBy?: Types.ObjectId | null;
  reopenedAt?: Date | null;
  archived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CreativeReviewCommentSchema = new Schema<ICreativeReviewComment>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "CreativeClientProject", required: true },
    draftId: { type: Schema.Types.ObjectId, ref: "CreativeDraft", required: true },
    draftVersionId: { type: Schema.Types.ObjectId, ref: "CreativeDraftVersion", required: true },
    authorUserId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    authorRole: { type: String, enum: ["client", "admin"], required: true },
    authorName: { type: String, required: true, trim: true, maxlength: 150 },
    timestampMs: { type: Number, default: null, min: 0 },
    content: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, enum: COMMENT_STATUSES, default: "OPEN" },
    parentCommentId: { type: Schema.Types.ObjectId, ref: "CreativeReviewComment", default: null },
    resolvedAt: { type: Date, default: null },
    resolvedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    reopenedAt: { type: Date, default: null },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

CreativeReviewCommentSchema.index({ draftVersionId: 1, timestampMs: 1, createdAt: 1 });
CreativeReviewCommentSchema.index({ projectId: 1, createdAt: -1 });

export interface ICreativeRevisionRequest extends Document {
  projectId: Types.ObjectId;
  draftId: Types.ObjectId;
  sourceVersionId: Types.ObjectId;
  requestedBy: Types.ObjectId;
  summary: string;
  associatedCommentIds: Types.ObjectId[];
  status: RevisionStatus;
  adminResponse?: string;
  resultingVersionId?: Types.ObjectId;
  completedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const CreativeRevisionRequestSchema = new Schema<ICreativeRevisionRequest>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "CreativeClientProject", required: true },
    draftId: { type: Schema.Types.ObjectId, ref: "CreativeDraft", required: true },
    sourceVersionId: { type: Schema.Types.ObjectId, ref: "CreativeDraftVersion", required: true },
    requestedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    summary: { type: String, required: true, trim: true, maxlength: 2000 },
    associatedCommentIds: [{ type: Schema.Types.ObjectId, ref: "CreativeReviewComment" }],
    status: { type: String, enum: REVISION_STATUSES, default: "REQUESTED" },
    adminResponse: { type: String, trim: true, maxlength: 2000, default: "" },
    resultingVersionId: { type: Schema.Types.ObjectId, ref: "CreativeDraftVersion" },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

CreativeRevisionRequestSchema.index({ projectId: 1, status: 1, createdAt: -1 });

export interface ICreativeApproval extends Document {
  projectId: Types.ObjectId;
  draftId?: Types.ObjectId;
  draftVersionId?: Types.ObjectId;
  approvedBy: Types.ObjectId;
  approvalType: "DRAFT_APPROVAL" | "FINAL_APPROVAL";
  decision: "APPROVED" | "CHANGES_REQUESTED";
  feedback?: string;
  superseded: boolean;
  createdAt: Date;
}

const CreativeApprovalSchema = new Schema<ICreativeApproval>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "CreativeClientProject", required: true },
    draftId: { type: Schema.Types.ObjectId, ref: "CreativeDraft" },
    draftVersionId: { type: Schema.Types.ObjectId, ref: "CreativeDraftVersion" },
    approvedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    approvalType: { type: String, enum: ["DRAFT_APPROVAL", "FINAL_APPROVAL"], required: true },
    decision: { type: String, enum: ["APPROVED", "CHANGES_REQUESTED"], required: true },
    feedback: { type: String, trim: true, maxlength: 2000, default: "" },
    superseded: { type: Boolean, default: false },
  },
  { timestamps: true }
);

CreativeApprovalSchema.index({ projectId: 1, approvalType: 1, createdAt: -1 });
CreativeApprovalSchema.index({ draftVersionId: 1, approvalType: 1 });

export interface ICreativeDeliverable extends Document {
  projectId: Types.ObjectId;
  approvedVersionId?: Types.ObjectId;
  fileId: Types.ObjectId;
  title: string;
  description?: string;
  deliverableType: "video" | "thumbnail" | "graphic" | "carousel" | "subtitle" | "audio" | "other";
  outputFormat: string;
  fileSize: number;
  availabilityStatus: "PENDING_RELEASE" | "RELEASED" | "REVOKED";
  releasedBy?: Types.ObjectId;
  releasedAt?: Date | null;
  createdAt: Date;
}

const CreativeDeliverableSchema = new Schema<ICreativeDeliverable>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "CreativeClientProject", required: true },
    approvedVersionId: { type: Schema.Types.ObjectId, ref: "CreativeDraftVersion" },
    fileId: { type: Schema.Types.ObjectId, ref: "CreativeProjectFile", required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 1000, default: "" },
    deliverableType: {
      type: String,
      enum: ["video", "thumbnail", "graphic", "carousel", "subtitle", "audio", "other"],
      default: "video",
    },
    outputFormat: { type: String, required: true, trim: true, maxlength: 40 },
    fileSize: { type: Number, required: true, min: 0 },
    availabilityStatus: {
      type: String,
      enum: ["PENDING_RELEASE", "RELEASED", "REVOKED"],
      default: "PENDING_RELEASE",
    },
    releasedBy: { type: Schema.Types.ObjectId, ref: "User" },
    releasedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

CreativeDeliverableSchema.index({ projectId: 1, availabilityStatus: 1, createdAt: -1 });

export const CreativeDraft =
  mongoose.models.CreativeDraft ||
  mongoose.model<ICreativeDraft>("CreativeDraft", CreativeDraftSchema);

export const CreativeDraftVersion =
  mongoose.models.CreativeDraftVersion ||
  mongoose.model<ICreativeDraftVersion>("CreativeDraftVersion", CreativeDraftVersionSchema);

export const CreativeReviewComment =
  mongoose.models.CreativeReviewComment ||
  mongoose.model<ICreativeReviewComment>("CreativeReviewComment", CreativeReviewCommentSchema);

export const CreativeRevisionRequest =
  mongoose.models.CreativeRevisionRequest ||
  mongoose.model<ICreativeRevisionRequest>("CreativeRevisionRequest", CreativeRevisionRequestSchema);

export const CreativeApproval =
  mongoose.models.CreativeApproval ||
  mongoose.model<ICreativeApproval>("CreativeApproval", CreativeApprovalSchema);

export const CreativeDeliverable =
  mongoose.models.CreativeDeliverable ||
  mongoose.model<ICreativeDeliverable>("CreativeDeliverable", CreativeDeliverableSchema);
