import mongoose, { Schema, Document, Types } from "mongoose";
import type {
  ConfigLifecycleState,
  DocumentVersionState,
  LocalizedText,
} from "@/lib/onboarding/types";

export const DOCUMENT_TEMPLATE_KEYS = [
  "COMPACT_PROPOSAL",
  "DETAILED_PHASED_PROPOSAL",
  "QUOTATION_SUMMARY",
  "PAYMENT_RECEIPT",
  "SCOPE_AMENDMENT",
  "REQUIREMENTS_SUMMARY",
] as const;
export type DocumentTemplateKey = (typeof DOCUMENT_TEMPLATE_KEYS)[number];

export interface DocumentTemplateBlock {
  key: string;
  order: number;
  title: LocalizedText;
  body: LocalizedText;
  includeWhen?: "ALWAYS" | "HAS_RECURRING" | "HAS_DISCOUNT" | "HAS_PHASES";
}

// ── 1. DocumentTemplateVersion ──────────────────────────────────────────────

export interface IDocumentTemplateVersion extends Document {
  templateKey: DocumentTemplateKey;
  versionNumber: number;
  name: LocalizedText;
  description: LocalizedText;
  policyVersion: string;
  blocks: DocumentTemplateBlock[];
  allowedPlaceholders: string[];
  requireSignature: boolean;
  isPlaceholderTerms: boolean;
  status: ConfigLifecycleState;
  checksum: string;
  publishedAt?: Date | null;
  publishedBy?: Types.ObjectId | null;
  createdBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const DocumentTemplateVersionSchema = new Schema<IDocumentTemplateVersion>(
  {
    templateKey: { type: String, enum: DOCUMENT_TEMPLATE_KEYS, required: true },
    versionNumber: { type: Number, required: true, min: 1 },
    name: {
      en: { type: String, required: true, trim: true, maxlength: 200 },
      te: { type: String, default: "", trim: true, maxlength: 200 },
    },
    description: {
      en: { type: String, default: "", trim: true, maxlength: 500 },
      te: { type: String, default: "", trim: true, maxlength: 500 },
    },
    policyVersion: { type: String, default: "draft-policy-v1", trim: true },
    blocks: { type: Schema.Types.Mixed, default: [] },
    allowedPlaceholders: { type: [String], default: [] },
    requireSignature: { type: Boolean, default: true },
    isPlaceholderTerms: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ["DRAFT", "PUBLISHED", "ARCHIVED"],
      default: "DRAFT",
    },
    checksum: { type: String, required: true },
    publishedAt: { type: Date, default: null },
    publishedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

DocumentTemplateVersionSchema.index(
  { templateKey: 1, versionNumber: 1 },
  { unique: true }
);
DocumentTemplateVersionSchema.index({ templateKey: 1, status: 1 });

// ── 2. ProjectDocument (Aggregate Pointer) ──────────────────────────────────

export interface IProjectDocument extends Document {
  documentCode: string;
  requestId: Types.ObjectId;
  quoteVersionId: Types.ObjectId;
  clientId: Types.ObjectId;
  templateKey: DocumentTemplateKey;
  currentVersionId?: Types.ObjectId | null;
  currentVersionNumber: number;
  releasedByAdminAt?: Date | null;
  releasedByAdminId?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectDocumentSchema = new Schema<IProjectDocument>(
  {
    documentCode: { type: String, required: true, unique: true, trim: true },
    requestId: {
      type: Schema.Types.ObjectId,
      ref: "WebsiteRequest",
      required: true,
      index: true,
    },
    quoteVersionId: {
      type: Schema.Types.ObjectId,
      ref: "QuoteVersion",
      required: true,
      index: true,
    },
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "DevelopmentClient",
      required: true,
      index: true,
    },
    templateKey: { type: String, enum: DOCUMENT_TEMPLATE_KEYS, required: true },
    currentVersionId: {
      type: Schema.Types.ObjectId,
      ref: "DocumentVersion",
      default: null,
    },
    currentVersionNumber: { type: Number, default: 0 },
    releasedByAdminAt: { type: Date, default: null },
    releasedByAdminId: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

ProjectDocumentSchema.index({ requestId: 1, templateKey: 1 }, { unique: true });

// ── 3. DocumentVersion (Immutable Snapshot + Private PDF) ───────────────────

export interface IDocumentVersion extends Document {
  projectDocumentId: Types.ObjectId;
  documentCode: string;
  requestId: Types.ObjectId;
  requestVersionId?: Types.ObjectId | null;
  quoteVersionId: Types.ObjectId;
  clientId: Types.ObjectId;
  templateVersionId: Types.ObjectId;
  templateKey: DocumentTemplateKey;
  versionNumber: number;
  language: "en" | "te" | "bilingual";
  state: DocumentVersionState;
  renderSnapshot: Record<string, unknown>;
  renderedBlocks: Array<{ key: string; title: string; body: string }>;
  pdfAssetId?: Types.ObjectId | null;
  contentHash: string;
  pdfSha256?: string | null;
  issueDateIso: string; // Single validated source date (prevents header/body mismatch)
  adminEditNote?: string;
  publishedAt?: Date | null;
  publishedBy?: Types.ObjectId | null;
  supersededByVersionId?: Types.ObjectId | null;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const DocumentVersionSchema = new Schema<IDocumentVersion>(
  {
    projectDocumentId: {
      type: Schema.Types.ObjectId,
      ref: "ProjectDocument",
      required: true,
    },
    documentCode: { type: String, required: true, trim: true },
    requestId: {
      type: Schema.Types.ObjectId,
      ref: "WebsiteRequest",
      required: true,
      index: true,
    },
    requestVersionId: {
      type: Schema.Types.ObjectId,
      ref: "RequestVersion",
      default: null,
    },
    quoteVersionId: {
      type: Schema.Types.ObjectId,
      ref: "QuoteVersion",
      required: true,
      index: true,
    },
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "DevelopmentClient",
      required: true,
      index: true,
    },
    templateVersionId: {
      type: Schema.Types.ObjectId,
      ref: "DocumentTemplateVersion",
      required: true,
    },
    templateKey: { type: String, enum: DOCUMENT_TEMPLATE_KEYS, required: true },
    versionNumber: { type: Number, required: true, min: 1 },
    language: { type: String, enum: ["en", "te", "bilingual"], default: "en" },
    state: {
      type: String,
      enum: [
        "DRAFT",
        "PUBLISHED",
        "REVISION_REQUESTED",
        "APPROVED",
        "SUPERSEDED",
        "VOID",
      ],
      default: "DRAFT",
    },
    renderSnapshot: { type: Schema.Types.Mixed, required: true },
    renderedBlocks: { type: Schema.Types.Mixed, default: [] },
    pdfAssetId: {
      type: Schema.Types.ObjectId,
      ref: "OnboardingAsset",
      default: null,
    },
    contentHash: { type: String, required: true },
    pdfSha256: { type: String, default: null },
    issueDateIso: { type: String, required: true },
    adminEditNote: { type: String, default: "", maxlength: 1000 },
    publishedAt: { type: Date, default: null },
    publishedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    supersededByVersionId: {
      type: Schema.Types.ObjectId,
      ref: "DocumentVersion",
      default: null,
    },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

DocumentVersionSchema.index(
  { projectDocumentId: 1, versionNumber: 1 },
  { unique: true }
);

// ── 4. DocumentApproval (Immutable Exact-Version Evidence) ──────────────────

export interface IDocumentApproval extends Document {
  documentVersionId: Types.ObjectId;
  projectDocumentId: Types.ObjectId;
  quoteVersionId: Types.ObjectId;
  requestId: Types.ObjectId;
  clientId: Types.ObjectId;
  userId: Types.ObjectId;
  outcome: "APPROVED" | "REVISION_REQUESTED";
  declarationVersion: string;
  consentChecked: boolean;
  typedName: string;
  typedRole: string;
  signatureAssetId?: Types.ObjectId | null;
  typedSignatureText?: string;
  documentHashAtAction: string;
  note?: string;
  actedAt: Date;
}

const DocumentApprovalSchema = new Schema<IDocumentApproval>(
  {
    documentVersionId: {
      type: Schema.Types.ObjectId,
      ref: "DocumentVersion",
      required: true,
      index: true,
    },
    projectDocumentId: {
      type: Schema.Types.ObjectId,
      ref: "ProjectDocument",
      required: true,
    },
    quoteVersionId: {
      type: Schema.Types.ObjectId,
      ref: "QuoteVersion",
      required: true,
    },
    requestId: {
      type: Schema.Types.ObjectId,
      ref: "WebsiteRequest",
      required: true,
      index: true,
    },
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "DevelopmentClient",
      required: true,
      index: true,
    },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    outcome: {
      type: String,
      enum: ["APPROVED", "REVISION_REQUESTED"],
      required: true,
    },
    declarationVersion: { type: String, required: true },
    consentChecked: { type: Boolean, required: true },
    typedName: { type: String, required: true, trim: true, maxlength: 150 },
    typedRole: { type: String, trim: true, maxlength: 100, default: "Client Representative" },
    signatureAssetId: {
      type: Schema.Types.ObjectId,
      ref: "OnboardingAsset",
      default: null,
    },
    typedSignatureText: { type: String, default: "", maxlength: 150 },
    documentHashAtAction: { type: String, required: true },
    note: { type: String, default: "", maxlength: 2000 },
    actedAt: { type: Date, default: Date.now },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const DocumentTemplateVersion =
  mongoose.models.DocumentTemplateVersion ||
  mongoose.model<IDocumentTemplateVersion>(
    "DocumentTemplateVersion",
    DocumentTemplateVersionSchema
  );

export const ProjectDocument =
  mongoose.models.ProjectDocument ||
  mongoose.model<IProjectDocument>("ProjectDocument", ProjectDocumentSchema);

export const DocumentVersion =
  mongoose.models.DocumentVersion ||
  mongoose.model<IDocumentVersion>("DocumentVersion", DocumentVersionSchema);

export const DocumentApproval =
  mongoose.models.DocumentApproval ||
  mongoose.model<IDocumentApproval>("DocumentApproval", DocumentApprovalSchema);
