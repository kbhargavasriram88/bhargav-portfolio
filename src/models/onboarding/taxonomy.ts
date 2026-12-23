import mongoose, { Schema, Document, Types } from "mongoose";
import type { ConfigLifecycleState, LocalizedText } from "@/lib/onboarding/types";

export interface IBusinessCategory extends Document {
  key: string;
  name: LocalizedText;
  description: LocalizedText;
  icon: string;
  sortOrder: number;
  isOther: boolean;
  status: ConfigLifecycleState;
  publishedVersion: number;
  publishedAt?: Date | null;
  publishedBy?: Types.ObjectId | null;
  createdBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const LocalizedTextSchema = new Schema(
  {
    en: { type: String, required: true, trim: true, maxlength: 500 },
    te: { type: String, default: "", trim: true, maxlength: 500 },
  },
  { _id: false }
);

const OptionalLocalizedTextSchema = new Schema(
  {
    en: { type: String, default: "", trim: true, maxlength: 500 },
    te: { type: String, default: "", trim: true, maxlength: 500 },
  },
  { _id: false }
);

const BusinessCategorySchema = new Schema<IBusinessCategory>(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    name: { type: LocalizedTextSchema, required: true },
    description: {
      type: OptionalLocalizedTextSchema,
      default: () => ({ en: "", te: "" }),
    },
    icon: { type: String, default: "Briefcase", trim: true, maxlength: 60 },
    sortOrder: { type: Number, default: 0 },
    isOther: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["DRAFT", "PUBLISHED", "ARCHIVED"],
      default: "DRAFT",
    },
    publishedVersion: { type: Number, default: 0 },
    publishedAt: { type: Date, default: null },
    publishedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

BusinessCategorySchema.index({ status: 1, sortOrder: 1 });

export interface IBusinessType extends Document {
  categoryId: Types.ObjectId;
  key: string;
  name: LocalizedText;
  description: LocalizedText;
  sortOrder: number;
  isOther: boolean;
  requiresCustomDetails: boolean;
  defaultTemplateKey: "COMPACT_PROPOSAL" | "DETAILED_PHASED_PROPOSAL";
  status: ConfigLifecycleState;
  activeQuestionnaireVersionId?: Types.ObjectId | null;
  publishedVersion: number;
  publishedAt?: Date | null;
  publishedBy?: Types.ObjectId | null;
  createdBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const BusinessTypeSchema = new Schema<IBusinessType>(
  {
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "BusinessCategory",
      required: true,
      index: true,
    },
    key: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    name: { type: LocalizedTextSchema, required: true },
    description: {
      type: OptionalLocalizedTextSchema,
      default: () => ({ en: "", te: "" }),
    },
    sortOrder: { type: Number, default: 0 },
    isOther: { type: Boolean, default: false },
    requiresCustomDetails: { type: Boolean, default: false },
    defaultTemplateKey: {
      type: String,
      enum: ["COMPACT_PROPOSAL", "DETAILED_PHASED_PROPOSAL"],
      default: "COMPACT_PROPOSAL",
    },
    status: {
      type: String,
      enum: ["DRAFT", "PUBLISHED", "ARCHIVED"],
      default: "DRAFT",
    },
    activeQuestionnaireVersionId: {
      type: Schema.Types.ObjectId,
      ref: "QuestionnaireVersion",
      default: null,
    },
    publishedVersion: { type: Number, default: 0 },
    publishedAt: { type: Date, default: null },
    publishedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

BusinessTypeSchema.index({ categoryId: 1, status: 1, sortOrder: 1 });

// ── QuestionnaireVersion ────────────────────────────────────────────────────

export const QUESTION_INPUT_TYPES = [
  "short_text",
  "long_text",
  "integer",
  "decimal",
  "radio",
  "checkbox",
  "single_select",
  "multi_select",
  "url",
  "date",
  "file",
  "yes_no",
] as const;
export type QuestionInputType = (typeof QUESTION_INPUT_TYPES)[number];

export interface QuestionOption {
  value: string;
  label: LocalizedText;
  active?: boolean;
}

export interface QuestionValidation {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  allowedFileTypes?: string[];
  maxFileSizeMb?: number;
}

export interface QuestionnaireSection {
  key: string;
  title: LocalizedText;
  description?: LocalizedText;
  order: number;
}

export interface QuestionFeatureMapping {
  when: Record<string, unknown>;
  featureKey: string;
  mode: "RECOMMENDED" | "DEFAULT_SELECTED" | "REQUIRED";
}

export interface QuestionnaireQuestion {
  key: string;
  sectionKey: string;
  order: number;
  title: LocalizedText;
  description?: LocalizedText;
  helpText?: LocalizedText;
  inputType: QuestionInputType;
  options?: QuestionOption[];
  validation?: QuestionValidation;
  defaultValue?: unknown;
  visibilityRule?: Record<string, unknown> | null;
  requiredRule?: Record<string, unknown> | null;
  featureMappings?: QuestionFeatureMapping[];
}

export interface IQuestionnaireVersion extends Document {
  scope: "GLOBAL" | "BUSINESS_TYPE";
  businessTypeId?: Types.ObjectId | null;
  versionNumber: number;
  status: ConfigLifecycleState;
  sections: QuestionnaireSection[];
  questions: QuestionnaireQuestion[];
  checksum: string;
  publishedAt?: Date | null;
  publishedBy?: Types.ObjectId | null;
  createdBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const QuestionnaireVersionSchema = new Schema<IQuestionnaireVersion>(
  {
    scope: {
      type: String,
      enum: ["GLOBAL", "BUSINESS_TYPE"],
      required: true,
    },
    businessTypeId: {
      type: Schema.Types.ObjectId,
      ref: "BusinessType",
      default: null,
    },
    versionNumber: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ["DRAFT", "PUBLISHED", "ARCHIVED"],
      default: "DRAFT",
    },
    sections: { type: Schema.Types.Mixed, default: [] },
    questions: { type: Schema.Types.Mixed, default: [] },
    checksum: { type: String, required: true },
    publishedAt: { type: Date, default: null },
    publishedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

QuestionnaireVersionSchema.index(
  { scope: 1, businessTypeId: 1, versionNumber: 1 },
  { unique: true }
);
QuestionnaireVersionSchema.index({ scope: 1, businessTypeId: 1, status: 1 });

function getOrRefreshTaxonomyModel<T>(
  name: string,
  schema: Schema<T>
): mongoose.Model<T> {
  const existing = mongoose.models[name] as mongoose.Model<T> | undefined;
  if (existing) {
    const descPath = existing.schema.path("description") as
      | { schema?: Schema }
      | undefined;
    const descEnRequired = Boolean(
      descPath?.schema?.path("en")?.options?.required
    );
    if (!descEnRequired) {
      return existing;
    }
    delete mongoose.models[name];
  }
  return mongoose.model<T>(name, schema);
}

export const BusinessCategory = getOrRefreshTaxonomyModel<IBusinessCategory>(
  "BusinessCategory",
  BusinessCategorySchema
);

export const BusinessType = getOrRefreshTaxonomyModel<IBusinessType>(
  "BusinessType",
  BusinessTypeSchema
);

export const QuestionnaireVersion =
  mongoose.models.QuestionnaireVersion ||
  mongoose.model<IQuestionnaireVersion>(
    "QuestionnaireVersion",
    QuestionnaireVersionSchema
  );
