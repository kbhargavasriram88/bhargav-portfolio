import mongoose, { Schema, Document, Types } from "mongoose";
import type { QuoteVersionState } from "@/lib/onboarding/types";
import type { PricingCalculationResult } from "@/lib/onboarding/pricing-engine";

export interface IQuotation extends Document {
  quoteCode: string;
  requestId: Types.ObjectId;
  clientId: Types.ObjectId;
  currentVersionId?: Types.ObjectId | null;
  currentVersionNumber: number;
  createdAt: Date;
  updatedAt: Date;
}

const QuotationSchema = new Schema<IQuotation>(
  {
    quoteCode: { type: String, required: true, unique: true, trim: true },
    requestId: {
      type: Schema.Types.ObjectId,
      ref: "WebsiteRequest",
      required: true,
      unique: true,
    },
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "DevelopmentClient",
      required: true,
      index: true,
    },
    currentVersionId: {
      type: Schema.Types.ObjectId,
      ref: "QuoteVersion",
      default: null,
    },
    currentVersionNumber: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export interface IQuoteVersion extends Document {
  quotationId: Types.ObjectId;
  quoteCode: string;
  requestId: Types.ObjectId;
  requestVersionId?: Types.ObjectId | null;
  clientId: Types.ObjectId;
  versionNumber: number;
  state: QuoteVersionState;
  catalogVersionId?: Types.ObjectId | null;
  pricingSnapshot: PricingCalculationResult;
  termsVersion: string;
  termsSummary: string;
  adminNotes?: string;
  validUntil: Date;
  issuedAt?: Date | null;
  issuedBy?: Types.ObjectId | null;
  acceptedAt?: Date | null;
  acceptedByUserId?: Types.ObjectId | null;
  acceptanceDeclaration?: {
    scopeReviewed: boolean;
    termsAccepted: boolean;
    advanceAcknowledged: boolean;
    typedName: string;
  } | null;
  supersededByVersionId?: Types.ObjectId | null;
  checksum: string;
  createdAt: Date;
  updatedAt: Date;
}

const QuoteVersionSchema = new Schema<IQuoteVersion>(
  {
    quotationId: {
      type: Schema.Types.ObjectId,
      ref: "Quotation",
      required: true,
    },
    quoteCode: { type: String, required: true, trim: true },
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
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "DevelopmentClient",
      required: true,
      index: true,
    },
    versionNumber: { type: Number, required: true, min: 1 },
    state: {
      type: String,
      enum: ["DRAFT", "ISSUED", "ACCEPTED", "EXPIRED", "SUPERSEDED", "VOID"],
      default: "DRAFT",
    },
    catalogVersionId: {
      type: Schema.Types.ObjectId,
      ref: "CatalogVersion",
      default: null,
    },
    pricingSnapshot: { type: Schema.Types.Mixed, required: true },
    termsVersion: { type: String, default: "draft-v1", trim: true },
    termsSummary: {
      type: String,
      default:
        "Draft pre-payment terms placeholder. Admin must configure approved cancellation, refund, and scope terms before production use.",
    },
    adminNotes: { type: String, default: "", maxlength: 2000 },
    validUntil: { type: Date, required: true },
    issuedAt: { type: Date, default: null },
    issuedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    acceptedAt: { type: Date, default: null },
    acceptedByUserId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    acceptanceDeclaration: { type: Schema.Types.Mixed, default: null },
    supersededByVersionId: {
      type: Schema.Types.ObjectId,
      ref: "QuoteVersion",
      default: null,
    },
    checksum: { type: String, required: true },
  },
  { timestamps: true }
);

QuoteVersionSchema.index(
  { quotationId: 1, versionNumber: 1 },
  { unique: true }
);
QuoteVersionSchema.index({ state: 1, validUntil: 1 });

export const Quotation =
  mongoose.models.Quotation ||
  mongoose.model<IQuotation>("Quotation", QuotationSchema);

export const QuoteVersion =
  mongoose.models.QuoteVersion ||
  mongoose.model<IQuoteVersion>("QuoteVersion", QuoteVersionSchema);
