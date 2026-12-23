import mongoose, { Schema, Document } from "mongoose";

export const CREATIVE_REQUEST_STATUSES = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "ADDITIONAL_INFORMATION_REQUIRED",
  "QUOTATION_PREPARED",
  "AWAITING_CLIENT_APPROVAL",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
  "CONVERTED_TO_PROJECT",
] as const;

export type CreativeRequestStatus = (typeof CREATIVE_REQUEST_STATUSES)[number];

export interface ICreativeRequest extends Document {
  referenceId: string;
  idempotencyKey: string;
  payloadHash: string;
  submissionSource: string;
  preferredLanguage: "en" | "te";
  client: {
    fullName: string;
    email: string;
    phone?: string;
    businessName?: string;
    channelName?: string;
    preferredContactMethod: "email" | "phone" | "whatsapp" | "any";
  };
  project: {
    primaryService: string;
    additionalServices: string[];
    projectTitle: string;
    projectDescription: string;
    targetAudience?: string;
    contentPlatform?: string;
    editingStyle?: string;
    creativeObjectives?: string;
    additionalRequirements?: string;
    serviceRequirements: Record<string, unknown>;
  };
  assets: {
    referenceVideoLinks: string[];
    referenceDesignLinks: string[];
    hasScript: string;
    hasRawFootage: string;
    hasLogo: string;
    hasBrandGuidelines: string;
    hasExistingThumbnail: string;
    assetNotes?: string;
  };
  commercial: {
    estimatedBudget: number | null;
    currency: "INR" | "USD";
    budgetUndecided: boolean;
    expectedDeliveryDate?: string;
    flexibleDeadline: boolean;
    priority: "standard" | "priority" | "urgent";
    projectFrequency: "one-time" | "recurring";
    additionalNotes?: string;
  };
  workflow: {
    status: CreativeRequestStatus;
    statusHistory: Array<{
      status: CreativeRequestStatus;
      changedAt: Date;
      note?: string;
    }>;
    internalNotes?: string;
    assignedClientId?: string;
    associatedProjectId?: string;
    reviewedAt?: Date;
  };
  privacy: {
    submissionAcknowledged: boolean;
    privacyNoticeVersion: string;
    acknowledgedAt: Date;
  };
  notification: {
    adminEmailStatus: "skipped" | "sent" | "failed";
    clientEmailStatus: "skipped" | "sent" | "failed";
  };
  createdAt: Date;
  updatedAt: Date;
}

const CreativeRequestSchema = new Schema<ICreativeRequest>(
  {
    referenceId: { type: String, required: true, unique: true, trim: true },
    idempotencyKey: { type: String, required: true, unique: true, trim: true },
    payloadHash: { type: String, required: true, trim: true },
    submissionSource: { type: String, default: "web-creative-form" },
    preferredLanguage: { type: String, enum: ["en", "te"], default: "en" },
    client: {
      fullName: { type: String, required: true, trim: true, maxlength: 150 },
      email: { type: String, required: true, trim: true, lowercase: true, maxlength: 200 },
      phone: { type: String, trim: true, maxlength: 30, default: "" },
      businessName: { type: String, trim: true, maxlength: 150, default: "" },
      channelName: { type: String, trim: true, maxlength: 150, default: "" },
      preferredContactMethod: {
        type: String,
        enum: ["email", "phone", "whatsapp", "any"],
        default: "email",
      },
    },
    project: {
      primaryService: { type: String, required: true, trim: true },
      additionalServices: [{ type: String, trim: true }],
      projectTitle: { type: String, required: true, trim: true, maxlength: 200 },
      projectDescription: { type: String, required: true, trim: true, maxlength: 4000 },
      targetAudience: { type: String, trim: true, maxlength: 300, default: "" },
      contentPlatform: { type: String, trim: true, maxlength: 120, default: "" },
      editingStyle: { type: String, trim: true, maxlength: 300, default: "" },
      creativeObjectives: { type: String, trim: true, maxlength: 1000, default: "" },
      additionalRequirements: { type: String, trim: true, maxlength: 2000, default: "" },
      serviceRequirements: { type: Schema.Types.Mixed, default: {} },
    },
    assets: {
      referenceVideoLinks: [{ type: String, trim: true, maxlength: 500 }],
      referenceDesignLinks: [{ type: String, trim: true, maxlength: 500 }],
      hasScript: { type: String, default: "no" },
      hasRawFootage: { type: String, default: "yes" },
      hasLogo: { type: String, default: "no" },
      hasBrandGuidelines: { type: String, default: "no" },
      hasExistingThumbnail: { type: String, default: "no" },
      assetNotes: { type: String, trim: true, maxlength: 1500, default: "" },
    },
    commercial: {
      estimatedBudget: { type: Number, default: null, min: 0 },
      currency: { type: String, enum: ["INR", "USD"], default: "INR" },
      budgetUndecided: { type: Boolean, default: true },
      expectedDeliveryDate: { type: String, trim: true, default: "" },
      flexibleDeadline: { type: Boolean, default: true },
      priority: {
        type: String,
        enum: ["standard", "priority", "urgent"],
        default: "standard",
      },
      projectFrequency: {
        type: String,
        enum: ["one-time", "recurring"],
        default: "one-time",
      },
      additionalNotes: { type: String, trim: true, maxlength: 1500, default: "" },
    },
    workflow: {
      status: {
        type: String,
        enum: CREATIVE_REQUEST_STATUSES,
        default: "SUBMITTED",
      },
      statusHistory: [
        {
          status: { type: String, enum: CREATIVE_REQUEST_STATUSES, required: true },
          changedAt: { type: Date, default: Date.now },
          note: { type: String, trim: true, maxlength: 500 },
        },
      ],
      internalNotes: { type: String, trim: true, maxlength: 4000, default: "" },
      assignedClientId: { type: String, trim: true },
      associatedProjectId: { type: String, trim: true },
      reviewedAt: { type: Date },
    },
    privacy: {
      submissionAcknowledged: { type: Boolean, required: true, default: true },
      privacyNoticeVersion: { type: String, default: "2026-v1" },
      acknowledgedAt: { type: Date, default: Date.now },
    },
    notification: {
      adminEmailStatus: { type: String, enum: ["skipped", "sent", "failed"], default: "skipped" },
      clientEmailStatus: { type: String, enum: ["skipped", "sent", "failed"], default: "skipped" },
    },
  },
  { timestamps: true }
);

CreativeRequestSchema.index({ "workflow.status": 1, createdAt: -1 });
CreativeRequestSchema.index({ "project.primaryService": 1, createdAt: -1 });
CreativeRequestSchema.index({ "client.email": 1 });

export default mongoose.models.CreativeRequest ||
  mongoose.model<ICreativeRequest>("CreativeRequest", CreativeRequestSchema);
