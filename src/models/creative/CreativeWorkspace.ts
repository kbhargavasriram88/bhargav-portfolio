import mongoose, { Schema, Document, Types } from "mongoose";
import {
  CLIENT_PROJECT_STATUSES,
  MILESTONE_STATUSES,
  type ClientProjectStatus,
  type MilestoneStatus,
} from "@/lib/creative/constants";

export {
  CLIENT_PROJECT_STATUSES,
  MILESTONE_STATUSES,
  type ClientProjectStatus,
  type MilestoneStatus,
};

export interface ICreativeMilestone {
  _id?: Types.ObjectId;
  title: string;
  description?: string;
  status: MilestoneStatus;
  order: number;
  startDate?: string;
  targetDate?: string;
  completedAt?: Date;
  clientUpdate?: string;
}

export interface ICreativeClientProject extends Document {
  projectRef: string;
  sourceRequestId?: Types.ObjectId;
  title: string;
  description: string;
  clientVisibleRequirements?: string;
  internalAdminNotes?: string;
  serviceCategory: string;
  status: ClientProjectStatus;
  statusHistory: Array<{
    status: ClientProjectStatus;
    changedAt: Date;
    note?: string;
  }>;
  progress: number;
  startDate?: string;
  expectedDeliveryDate?: string;
  deliverables: string[];
  milestones: ICreativeMilestone[];
  updates: Array<{
    title: string;
    body: string;
    createdAt: Date;
  }>;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const CreativeClientProjectSchema = new Schema<ICreativeClientProject>(
  {
    projectRef: { type: String, required: true, unique: true, trim: true },
    sourceRequestId: {
      type: Schema.Types.ObjectId,
      ref: "CreativeRequest",
      unique: true,
      sparse: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, trim: true, maxlength: 4000 },
    clientVisibleRequirements: { type: String, trim: true, maxlength: 4000, default: "" },
    internalAdminNotes: { type: String, trim: true, maxlength: 4000, default: "" },
    serviceCategory: { type: String, required: true, trim: true },
    status: { type: String, enum: CLIENT_PROJECT_STATUSES, default: "APPROVED" },
    statusHistory: [
      {
        status: { type: String, enum: CLIENT_PROJECT_STATUSES, required: true },
        changedAt: { type: Date, default: Date.now },
        note: { type: String, trim: true },
      },
    ],
    progress: { type: Number, min: 0, max: 100, default: 0 },
    startDate: { type: String, trim: true },
    expectedDeliveryDate: { type: String, trim: true },
    deliverables: [{ type: String, trim: true }],
    milestones: [
      {
        title: { type: String, required: true, trim: true },
        description: { type: String, trim: true },
        status: { type: String, enum: MILESTONE_STATUSES, default: "NOT_STARTED" },
        order: { type: Number, default: 0 },
        startDate: { type: String, trim: true },
        targetDate: { type: String, trim: true },
        completedAt: { type: Date },
        clientUpdate: { type: String, trim: true },
      },
    ],
    updates: [
      {
        title: { type: String, required: true, trim: true },
        body: { type: String, required: true, trim: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

CreativeClientProjectSchema.index({ status: 1, updatedAt: -1 });

export interface IProjectMembership extends Document {
  projectId: Types.ObjectId;
  userId: Types.ObjectId;
  role: "OWNER" | "COLLABORATOR";
  status: "ACTIVE" | "REVOKED";
  assignedBy: Types.ObjectId;
  createdAt: Date;
}

const ProjectMembershipSchema = new Schema<IProjectMembership>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "CreativeClientProject", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: ["OWNER", "COLLABORATOR"], default: "OWNER" },
    status: { type: String, enum: ["ACTIVE", "REVOKED"], default: "ACTIVE" },
    assignedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

ProjectMembershipSchema.index({ projectId: 1, userId: 1 }, { unique: true });
ProjectMembershipSchema.index({ userId: 1, status: 1 });

export interface ICreativeProjectFile extends Document {
  projectId: Types.ObjectId;
  uploaderId: Types.ObjectId;
  uploaderRole: "client" | "admin";
  originalFilename: string;
  storageKey: string;
  storageProvider: "cloudinary" | "none";
  mimeType: string;
  fileSize: number;
  category:
    | "raw-footage"
    | "audio"
    | "logo"
    | "image"
    | "script"
    | "document"
    | "subtitle"
    | "deliverable";
  visibility: "CLIENT_AND_ADMIN" | "ADMIN_ONLY";
  uploadStatus: "PENDING" | "COMPLETED" | "FAILED";
  description?: string;
  createdAt: Date;
}

const CreativeProjectFileSchema = new Schema<ICreativeProjectFile>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "CreativeClientProject", required: true },
    uploaderId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    uploaderRole: { type: String, enum: ["client", "admin"], required: true },
    originalFilename: { type: String, required: true, trim: true, maxlength: 255 },
    storageKey: { type: String, required: true, trim: true, maxlength: 300 },
    storageProvider: { type: String, enum: ["cloudinary", "none"], required: true },
    mimeType: { type: String, required: true, trim: true, maxlength: 120 },
    fileSize: { type: Number, required: true, min: 0 },
    category: {
      type: String,
      enum: [
        "raw-footage",
        "audio",
        "logo",
        "image",
        "script",
        "document",
        "subtitle",
        "deliverable",
      ],
      default: "raw-footage",
    },
    visibility: {
      type: String,
      enum: ["CLIENT_AND_ADMIN", "ADMIN_ONLY"],
      default: "CLIENT_AND_ADMIN",
    },
    uploadStatus: {
      type: String,
      enum: ["PENDING", "COMPLETED", "FAILED"],
      default: "PENDING",
    },
    description: { type: String, trim: true, maxlength: 500, default: "" },
  },
  { timestamps: true }
);

CreativeProjectFileSchema.index({ projectId: 1, createdAt: -1 });

export interface ICreativeMessage extends Document {
  projectId: Types.ObjectId;
  senderId: Types.ObjectId;
  senderRole: "client" | "admin";
  senderName: string;
  content: string;
  attachmentFileIds: Types.ObjectId[];
  readByClient: boolean;
  readByAdmin: boolean;
  createdAt: Date;
}

const CreativeMessageSchema = new Schema<ICreativeMessage>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "CreativeClientProject", required: true },
    senderId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    senderRole: { type: String, enum: ["client", "admin"], required: true },
    senderName: { type: String, required: true, trim: true, maxlength: 150 },
    content: { type: String, required: true, trim: true, maxlength: 4000 },
    attachmentFileIds: [{ type: Schema.Types.ObjectId, ref: "CreativeProjectFile" }],
    readByClient: { type: Boolean, default: false },
    readByAdmin: { type: Boolean, default: false },
  },
  { timestamps: true }
);

CreativeMessageSchema.index({ projectId: 1, createdAt: 1 });

export interface ICreativeNotification extends Document {
  recipientUserId: Types.ObjectId;
  projectId?: Types.ObjectId;
  eventType: string;
  title: string;
  body: string;
  targetPath: string;
  read: boolean;
  createdAt: Date;
}

const CreativeNotificationSchema = new Schema<ICreativeNotification>(
  {
    recipientUserId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    projectId: { type: Schema.Types.ObjectId, ref: "CreativeClientProject" },
    eventType: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    body: { type: String, required: true, trim: true, maxlength: 1000 },
    targetPath: { type: String, required: true, trim: true },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

CreativeNotificationSchema.index({ recipientUserId: 1, read: 1, createdAt: -1 });

export interface ICreativeAuditLog extends Document {
  actorUserId: Types.ObjectId;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

const CreativeAuditLogSchema = new Schema<ICreativeAuditLog>(
  {
    actorUserId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    actorRole: { type: String, required: true },
    action: { type: String, required: true },
    targetType: { type: String, required: true },
    targetId: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export const CreativeClientProject =
  mongoose.models.CreativeClientProject ||
  mongoose.model<ICreativeClientProject>("CreativeClientProject", CreativeClientProjectSchema);

export const ProjectMembership =
  mongoose.models.ProjectMembership ||
  mongoose.model<IProjectMembership>("ProjectMembership", ProjectMembershipSchema);

export const CreativeProjectFile =
  mongoose.models.CreativeProjectFile ||
  mongoose.model<ICreativeProjectFile>("CreativeProjectFile", CreativeProjectFileSchema);

export const CreativeMessage =
  mongoose.models.CreativeMessage ||
  mongoose.model<ICreativeMessage>("CreativeMessage", CreativeMessageSchema);

export const CreativeNotification =
  mongoose.models.CreativeNotification ||
  mongoose.model<ICreativeNotification>("CreativeNotification", CreativeNotificationSchema);

export const CreativeAuditLog =
  mongoose.models.CreativeAuditLog ||
  mongoose.model<ICreativeAuditLog>("CreativeAuditLog", CreativeAuditLogSchema);
