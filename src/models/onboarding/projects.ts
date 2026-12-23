import mongoose, { Schema, Document, Types } from "mongoose";
import type { DevProjectState } from "@/lib/onboarding/types";

// ── 1. DevelopmentProject (Unique requestId — Atomic Idempotent Activation) ─

export interface IDevelopmentProject extends Document {
  projectCode: string;
  requestId: Types.ObjectId;
  clientId: Types.ObjectId;
  quoteVersionId: Types.ObjectId;
  documentVersionId: Types.ObjectId;
  title: string;
  businessName: string;
  status: DevProjectState;
  holdReason?: string;
  kickoffDate: Date;
  targetDeliveryDate?: Date | null;
  activatedAt: Date;
  activatedBy: Types.ObjectId;
  activationAudit: {
    verifiedAdvancePaise: number;
    advanceDuePaise: number;
    documentHash: string;
    quoteChecksum: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const DevelopmentProjectSchema = new Schema<IDevelopmentProject>(
  {
    projectCode: { type: String, required: true, unique: true, trim: true },
    requestId: {
      type: Schema.Types.ObjectId,
      ref: "WebsiteRequest",
      required: true,
      unique: true, // Mandatory unique constraint preventing duplicate activation
    },
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "DevelopmentClient",
      required: true,
      index: true,
    },
    quoteVersionId: {
      type: Schema.Types.ObjectId,
      ref: "QuoteVersion",
      required: true,
    },
    documentVersionId: {
      type: Schema.Types.ObjectId,
      ref: "DocumentVersion",
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    businessName: { type: String, required: true, trim: true, maxlength: 200 },
    status: {
      type: String,
      enum: ["PLANNED", "ACTIVE", "ON_HOLD", "COMPLETED", "CANCELLED"],
      default: "ACTIVE",
    },
    holdReason: { type: String, default: "", maxlength: 1000 },
    kickoffDate: { type: Date, default: Date.now },
    targetDeliveryDate: { type: Date, default: null },
    activatedAt: { type: Date, default: Date.now },
    activatedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    activationAudit: {
      verifiedAdvancePaise: { type: Number, required: true },
      advanceDuePaise: { type: Number, required: true },
      documentHash: { type: String, required: true },
      quoteChecksum: { type: String, required: true },
    },
  },
  { timestamps: true }
);

DevelopmentProjectSchema.index({ clientId: 1, status: 1, createdAt: -1 });

// ── 2. ProjectMilestone ─────────────────────────────────────────────────────

export const PROJECT_MILESTONE_STATUSES = [
  "PENDING",
  "IN_PROGRESS",
  "IN_REVIEW",
  "COMPLETED",
  "BLOCKED",
] as const;
export type ProjectMilestoneStatus = (typeof PROJECT_MILESTONE_STATUSES)[number];

export interface IProjectMilestone extends Document {
  projectId: Types.ObjectId;
  sequence: number;
  title: string;
  description: string;
  targetDate?: Date | null;
  acceptanceCriteria: string;
  status: ProjectMilestoneStatus;
  progressPercent: number;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectMilestoneSchema = new Schema<IProjectMilestone>(
  {
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "DevelopmentProject",
      required: true,
      index: true,
    },
    sequence: { type: Number, required: true, min: 1 },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: "", maxlength: 1500 },
    targetDate: { type: Date, default: null },
    acceptanceCriteria: { type: String, default: "", maxlength: 1000 },
    status: {
      type: String,
      enum: PROJECT_MILESTONE_STATUSES,
      default: "PENDING",
    },
    progressPercent: { type: Number, min: 0, max: 100, default: 0 },
  },
  { timestamps: true }
);

ProjectMilestoneSchema.index({ projectId: 1, sequence: 1 });

// ── 3. ProjectChangeRequest ─────────────────────────────────────────────────

export interface IProjectChangeRequest extends Document {
  projectId: Types.ObjectId;
  requestId: Types.ObjectId;
  clientId: Types.ObjectId;
  title: string;
  description: string;
  requestedByRole: "development_client" | "admin";
  requestedByUserId: Types.ObjectId;
  proposedDeltaPaise: number;
  proposedTimelineDays: number;
  state: "SUBMITTED" | "UNDER_REVIEW" | "APPROVED" | "REJECTED" | "CANCELLED";
  adminNote: string;
  decidedBy?: Types.ObjectId | null;
  decidedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectChangeRequestSchema = new Schema<IProjectChangeRequest>(
  {
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "DevelopmentProject",
      required: true,
      index: true,
    },
    requestId: {
      type: Schema.Types.ObjectId,
      ref: "WebsiteRequest",
      required: true,
    },
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "DevelopmentClient",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, maxlength: 3000 },
    requestedByRole: {
      type: String,
      enum: ["development_client", "admin"],
      required: true,
    },
    requestedByUserId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    proposedDeltaPaise: { type: Number, default: 0 },
    proposedTimelineDays: { type: Number, default: 0 },
    state: {
      type: String,
      enum: ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED", "CANCELLED"],
      default: "SUBMITTED",
    },
    adminNote: { type: String, default: "", maxlength: 1000 },
    decidedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    decidedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// ── 4. ProjectCommunication (Support & Messages) ────────────────────────────

export interface IProjectCommunication extends Document {
  clientId: Types.ObjectId;
  requestId?: Types.ObjectId | null;
  projectId?: Types.ObjectId | null;
  senderRole: "development_client" | "admin";
  senderUserId: Types.ObjectId;
  senderName: string;
  message: string;
  readByClient: boolean;
  readByAdmin: boolean;
  createdAt: Date;
}

const ProjectCommunicationSchema = new Schema<IProjectCommunication>(
  {
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "DevelopmentClient",
      required: true,
      index: true,
    },
    requestId: {
      type: Schema.Types.ObjectId,
      ref: "WebsiteRequest",
      default: null,
      index: true,
    },
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "DevelopmentProject",
      default: null,
      index: true,
    },
    senderRole: {
      type: String,
      enum: ["development_client", "admin"],
      required: true,
    },
    senderUserId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    senderName: { type: String, required: true, trim: true, maxlength: 150 },
    message: { type: String, required: true, trim: true, maxlength: 4000 },
    readByClient: { type: Boolean, default: false },
    readByAdmin: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// ── 5. NotificationOutbox (Deduplicated, Retriable Delivery) ────────────────

export interface INotificationOutbox extends Document {
  dedupKey: string;
  recipientClientId?: Types.ObjectId | null;
  recipientEmail?: string;
  recipientPhone?: string;
  channel: "EMAIL" | "WHATSAPP" | "IN_APP";
  eventType: string;
  subject: string;
  bodyText: string;
  actionUrl?: string;
  status: "PENDING" | "SENT" | "FAILED" | "SKIPPED_OPT_OUT";
  attempts: number;
  maxAttempts: number;
  lastError?: string;
  providerMessageId?: string;
  sentAt?: Date | null;
  nextRetryAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationOutboxSchema = new Schema<INotificationOutbox>(
  {
    dedupKey: { type: String, required: true, unique: true, trim: true },
    recipientClientId: {
      type: Schema.Types.ObjectId,
      ref: "DevelopmentClient",
      default: null,
      index: true,
    },
    recipientEmail: { type: String, trim: true, lowercase: true, default: "" },
    recipientPhone: { type: String, trim: true, default: "" },
    channel: {
      type: String,
      enum: ["EMAIL", "WHATSAPP", "IN_APP"],
      required: true,
    },
    eventType: { type: String, required: true, trim: true, maxlength: 80 },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    bodyText: { type: String, required: true, maxlength: 2000 },
    actionUrl: { type: String, default: "", maxlength: 300 },
    status: {
      type: String,
      enum: ["PENDING", "SENT", "FAILED", "SKIPPED_OPT_OUT"],
      default: "PENDING",
    },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 5 },
    lastError: { type: String, default: "", maxlength: 500 },
    providerMessageId: { type: String, default: "", maxlength: 150 },
    sentAt: { type: Date, default: null },
    nextRetryAt: { type: Date, default: null },
  },
  { timestamps: true }
);

NotificationOutboxSchema.index({ status: 1, nextRetryAt: 1, createdAt: 1 });

export const DevelopmentProject =
  mongoose.models.DevelopmentProject ||
  mongoose.model<IDevelopmentProject>(
    "DevelopmentProject",
    DevelopmentProjectSchema
  );

export const ProjectMilestone =
  mongoose.models.ProjectMilestone ||
  mongoose.model<IProjectMilestone>("ProjectMilestone", ProjectMilestoneSchema);

export const ProjectChangeRequest =
  mongoose.models.ProjectChangeRequest ||
  mongoose.model<IProjectChangeRequest>(
    "ProjectChangeRequest",
    ProjectChangeRequestSchema
  );

export const ProjectCommunication =
  mongoose.models.ProjectCommunication ||
  mongoose.model<IProjectCommunication>(
    "ProjectCommunication",
    ProjectCommunicationSchema
  );

export const NotificationOutbox =
  mongoose.models.NotificationOutbox ||
  mongoose.model<INotificationOutbox>(
    "NotificationOutbox",
    NotificationOutboxSchema
  );
