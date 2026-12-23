import mongoose, { Schema, Document, Types } from "mongoose";
import type { PaymentEvidenceState } from "@/lib/onboarding/types";

// ── 1. OnboardingAsset (Private File Metadata) ──────────────────────────────

export const ASSET_PURPOSES = [
  "PAYMENT_PROOF",
  "PAYMENT_QR",
  "SIGNATURE",
  "DOCUMENT_PDF",
  "RECEIPT_PDF",
] as const;
export type AssetPurpose = (typeof ASSET_PURPOSES)[number];

export interface IOnboardingAsset extends Document {
  ownerClientId?: Types.ObjectId | null;
  uploadedBy: Types.ObjectId;
  purpose: AssetPurpose;
  storageProvider: "local_private" | "cloudinary_private";
  storageKey: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  visibility: "PRIVATE" | "ADMIN_ONLY";
  createdAt: Date;
}

const OnboardingAssetSchema = new Schema<IOnboardingAsset>(
  {
    ownerClientId: {
      type: Schema.Types.ObjectId,
      ref: "DevelopmentClient",
      default: null,
      index: true,
    },
    uploadedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    purpose: { type: String, enum: ASSET_PURPOSES, required: true },
    storageProvider: {
      type: String,
      enum: ["local_private", "cloudinary_private"],
      default: "local_private",
    },
    storageKey: { type: String, required: true, unique: true, trim: true },
    originalName: { type: String, required: true, trim: true, maxlength: 200 },
    mimeType: { type: String, required: true, trim: true },
    sizeBytes: { type: Number, required: true, min: 1 },
    sha256: { type: String, required: true },
    visibility: {
      type: String,
      enum: ["PRIVATE", "ADMIN_ONLY"],
      default: "PRIVATE",
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// ── 2. PaymentConfigVersion (Admin-Controlled Business QR) ──────────────────

export interface IPaymentConfigVersion extends Document {
  versionNumber: number;
  payeeLabel: string;
  upiHandleOrAccountLabel: string;
  instructionsEn: string;
  instructionsTe: string;
  qrAssetId?: Types.ObjectId | null;
  qrEnabled: boolean;
  requireAcceptedQuotation: boolean;
  qrUpdatedAt?: Date | null;
  isPlaceholderTestConfig: boolean;
  enabled: boolean;
  configuredBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentConfigVersionSchema = new Schema<IPaymentConfigVersion>(
  {
    versionNumber: { type: Number, required: true, unique: true, min: 1 },
    payeeLabel: { type: String, required: true, trim: true, maxlength: 150 },
    upiHandleOrAccountLabel: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    instructionsEn: { type: String, required: true, maxlength: 2000 },
    instructionsTe: { type: String, default: "", maxlength: 2000 },
    qrAssetId: {
      type: Schema.Types.ObjectId,
      ref: "OnboardingAsset",
      default: null,
    },
    qrEnabled: { type: Boolean, default: true },
    requireAcceptedQuotation: { type: Boolean, default: false },
    qrUpdatedAt: { type: Date, default: null },
    isPlaceholderTestConfig: { type: Boolean, default: true },
    enabled: { type: Boolean, default: false },
    configuredBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

// ── 3. InstallmentPlan (Admin-Approved Optional Schedule) ───────────────────

export interface IInstallmentPlan extends Document {
  quoteVersionId: Types.ObjectId;
  requestId: Types.ObjectId;
  clientId: Types.ObjectId;
  milestones: Array<{
    sequence: number;
    label: string;
    amountPaise: number;
    dueCondition: string;
    status: "PENDING" | "SATISFIED";
  }>;
  state: "ACTIVE" | "SUPERSEDED" | "VOID";
  approvedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const InstallmentPlanSchema = new Schema<IInstallmentPlan>(
  {
    quoteVersionId: {
      type: Schema.Types.ObjectId,
      ref: "QuoteVersion",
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
    },
    milestones: { type: Schema.Types.Mixed, required: true },
    state: {
      type: String,
      enum: ["ACTIVE", "SUPERSEDED", "VOID"],
      default: "ACTIVE",
    },
    approvedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

// ── 4. PaymentEvidence ──────────────────────────────────────────────────────

export interface IPaymentEvidence extends Document {
  paymentCode: string;
  requestId: Types.ObjectId;
  quoteVersionId: Types.ObjectId;
  clientId: Types.ObjectId;
  reportedAmountPaise: number;
  rawReference: string;
  normalizedReference: string;
  reportedPaidAt: Date;
  method: "UPI_QR" | "BANK_TRANSFER" | "OTHER";
  proofAssetId: Types.ObjectId;
  state: PaymentEvidenceState;
  duplicateWarning: boolean;
  // Admin manual verification fields (NEVER settable by client)
  verifiedAmountPaise?: number | null;
  verifiedAt?: Date | null;
  verifiedBy?: Types.ObjectId | null;
  verifiedBankReference?: string;
  decisionReason?: string;
  receiptId?: Types.ObjectId | null;
  reversedAt?: Date | null;
  reversalReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentEvidenceSchema = new Schema<IPaymentEvidence>(
  {
    paymentCode: { type: String, required: true, unique: true, trim: true },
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
    reportedAmountPaise: { type: Number, required: true, min: 1 },
    rawReference: { type: String, required: true, trim: true, maxlength: 120 },
    normalizedReference: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    reportedPaidAt: { type: Date, required: true },
    method: {
      type: String,
      enum: ["UPI_QR", "BANK_TRANSFER", "OTHER"],
      default: "UPI_QR",
    },
    proofAssetId: {
      type: Schema.Types.ObjectId,
      ref: "OnboardingAsset",
      required: true,
    },
    state: {
      type: String,
      enum: [
        "SUBMITTED",
        "UNDER_REVIEW",
        "VERIFIED",
        "REJECTED",
        "VOID",
        "REVERSED",
      ],
      default: "SUBMITTED",
    },
    duplicateWarning: { type: Boolean, default: false },
    verifiedAmountPaise: { type: Number, default: null },
    verifiedAt: { type: Date, default: null },
    verifiedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    verifiedBankReference: { type: String, default: "", maxlength: 120 },
    decisionReason: { type: String, default: "", maxlength: 500 },
    receiptId: {
      type: Schema.Types.ObjectId,
      ref: "Receipt",
      default: null,
    },
    reversedAt: { type: Date, default: null },
    reversalReason: { type: String, default: "", maxlength: 500 },
  },
  { timestamps: true }
);

PaymentEvidenceSchema.index({ state: 1, createdAt: -1 });

// ── 5. Receipt (Immutable, Only After Manual Admin Verification) ────────────

export interface IReceipt extends Document {
  receiptCode: string;
  paymentEvidenceId: Types.ObjectId;
  requestId: Types.ObjectId;
  quoteVersionId: Types.ObjectId;
  clientId: Types.ObjectId;
  verifiedAmountPaise: number;
  verifiedAt: Date;
  verifiedBy: Types.ObjectId;
  snapshot: Record<string, unknown>;
  checksum: string;
  createdAt: Date;
}

const ReceiptSchema = new Schema<IReceipt>(
  {
    receiptCode: { type: String, required: true, unique: true, trim: true },
    paymentEvidenceId: {
      type: Schema.Types.ObjectId,
      ref: "PaymentEvidence",
      required: true,
      unique: true, // Enforces 1 immutable receipt per verified payment
    },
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
    },
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "DevelopmentClient",
      required: true,
      index: true,
    },
    verifiedAmountPaise: { type: Number, required: true, min: 1 },
    verifiedAt: { type: Date, required: true },
    verifiedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    snapshot: { type: Schema.Types.Mixed, required: true },
    checksum: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const OnboardingAsset =
  mongoose.models.OnboardingAsset ||
  mongoose.model<IOnboardingAsset>("OnboardingAsset", OnboardingAssetSchema);

export const PaymentConfigVersion =
  mongoose.models.PaymentConfigVersion ||
  mongoose.model<IPaymentConfigVersion>(
    "PaymentConfigVersion",
    PaymentConfigVersionSchema
  );

export const InstallmentPlan =
  mongoose.models.InstallmentPlan ||
  mongoose.model<IInstallmentPlan>("InstallmentPlan", InstallmentPlanSchema);

export const PaymentEvidence =
  mongoose.models.PaymentEvidence ||
  mongoose.model<IPaymentEvidence>("PaymentEvidence", PaymentEvidenceSchema);

export const Receipt =
  mongoose.models.Receipt ||
  mongoose.model<IReceipt>("Receipt", ReceiptSchema);
