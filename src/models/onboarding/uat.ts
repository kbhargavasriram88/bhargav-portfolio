import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IUatFixtureManifest {
  categoryIds: string[];
  typeIds: string[];
  questionnaireIds: string[];
  featureIds: string[];
  pricingRuleIds: string[];
  couponIds: string[];
  templateIds: string[];
  paymentConfigIds: string[];
  userIds: string[];
  clientIds: string[];
  membershipIds: string[];
  draftIds: string[];
  requestIds: string[];
  requestVersionIds: string[];
  quotationIds: string[];
  quoteVersionIds: string[];
  paymentEvidenceIds: string[];
  receiptIds: string[];
  projectDocumentIds: string[];
  documentVersionIds: string[];
  projectIds: string[];
  milestoneIds: string[];
  changeRequestIds: string[];
  notificationIds: string[];
}

export interface IUatFixtureRun extends Document {
  runId: string;
  pack: "FULL_DEMO" | "EMPTY_BASELINE";
  dbName: string;
  status: "ACTIVE" | "RESET";
  createdByAdminId: Types.ObjectId;
  manifest: IUatFixtureManifest;
  summary: Record<string, unknown>;
  references: Record<string, string>;
  resetAt?: Date | null;
  resetByAdminId?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const uatFixtureRunSchema = new Schema<IUatFixtureRun>(
  {
    runId: { type: String, required: true, unique: true, index: true },
    pack: { type: String, enum: ["FULL_DEMO", "EMPTY_BASELINE"], default: "FULL_DEMO" },
    dbName: { type: String, required: true },
    status: { type: String, enum: ["ACTIVE", "RESET"], default: "ACTIVE", index: true },
    createdByAdminId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    manifest: { type: Schema.Types.Mixed, required: true },
    summary: { type: Schema.Types.Mixed, default: {} },
    references: { type: Schema.Types.Mixed, default: {} },
    resetAt: { type: Date, default: null },
    resetByAdminId: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

export type UatCheckStatus = "NOT_RUN" | "PASSED" | "FAILED" | "BLOCKED" | "MANUAL";

export interface IUatChecklistEntry extends Document {
  runId: string;
  itemId: string;
  status: UatCheckStatus;
  note: string;
  evidenceRef: string;
  updatedByAdminId?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const uatChecklistEntrySchema = new Schema<IUatChecklistEntry>(
  {
    runId: { type: String, required: true, index: true },
    itemId: { type: String, required: true },
    status: {
      type: String,
      enum: ["NOT_RUN", "PASSED", "FAILED", "BLOCKED", "MANUAL"],
      default: "NOT_RUN",
    },
    note: { type: String, default: "" },
    evidenceRef: { type: String, default: "" },
    updatedByAdminId: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

uatChecklistEntrySchema.index({ runId: 1, itemId: 1 }, { unique: true });

export const UatFixtureRun: Model<IUatFixtureRun> =
  mongoose.models.UatFixtureRun ||
  mongoose.model<IUatFixtureRun>("UatFixtureRun", uatFixtureRunSchema);

export const UatChecklistEntry: Model<IUatChecklistEntry> =
  mongoose.models.UatChecklistEntry ||
  mongoose.model<IUatChecklistEntry>("UatChecklistEntry", uatChecklistEntrySchema);
