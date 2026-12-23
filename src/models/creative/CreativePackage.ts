import mongoose, { Schema, Document } from "mongoose";
import { LocalizedTextSchema, PUBLICATION_STATUSES, PublicationStatus } from "./shared";

export interface ICreativePackage extends Document {
  slug: string;
  category: "short-form" | "long-form" | "design" | "monthly";
  name: { en: string; te?: string };
  description: { en: string; te?: string };
  pricingType: "CUSTOM_QUOTE" | "FIXED" | "STARTING_FROM" | "MONTHLY";
  priceMinorUnits: number | null;
  currency: string;
  deliverables: Array<{ en: string; te?: string }>;
  finalDurationLimit?: string;
  rawDurationLimit?: string;
  revisionAllowance?: string;
  deliveryTimeline?: string;
  featured: boolean;
  publicationStatus: PublicationStatus;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const CreativePackageSchema = new Schema<ICreativePackage>(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    category: {
      type: String,
      enum: ["short-form", "long-form", "design", "monthly"],
      required: true,
    },
    name: { type: LocalizedTextSchema, required: true },
    description: { type: LocalizedTextSchema, required: true },
    pricingType: {
      type: String,
      enum: ["CUSTOM_QUOTE", "FIXED", "STARTING_FROM", "MONTHLY"],
      default: "CUSTOM_QUOTE",
    },
    priceMinorUnits: { type: Number, default: null },
    currency: { type: String, default: "INR" },
    deliverables: [{ type: LocalizedTextSchema }],
    finalDurationLimit: { type: String, trim: true },
    rawDurationLimit: { type: String, trim: true },
    revisionAllowance: { type: String, trim: true },
    deliveryTimeline: { type: String, trim: true },
    featured: { type: Boolean, default: false },
    publicationStatus: { type: String, enum: PUBLICATION_STATUSES, default: "PUBLISHED" },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

CreativePackageSchema.index({ publicationStatus: 1, sortOrder: 1 });

export default mongoose.models.CreativePackage ||
  mongoose.model<ICreativePackage>("CreativePackage", CreativePackageSchema);
