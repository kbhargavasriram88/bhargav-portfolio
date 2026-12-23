import mongoose, { Schema, Document } from "mongoose";
import {
  LocalizedTextSchema,
  OptionalLocalizedTextSchema,
  PUBLICATION_STATUSES,
  PublicationStatus,
} from "./shared";

export interface ICreativeTool extends Document {
  slug: string;
  name: string;
  category: string;
  logoUrl?: string;
  description: { en: string; te?: string };
  confirmed: boolean;
  visible: boolean;
  sortOrder: number;
}

const CreativeToolSchema = new Schema<ICreativeTool>(
  {
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    logoUrl: { type: String, trim: true },
    description: { type: OptionalLocalizedTextSchema, default: () => ({ en: "", te: "" }) },
    confirmed: { type: Boolean, default: false },
    visible: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export interface ICreativeTestimonial extends Document {
  name: string;
  designation: string;
  relationship: string;
  avatarUrl?: string;
  originalFeedback: string;
  rating?: number;
  date?: string;
  relatedProjectSlug?: string;
  publicationConsent: boolean;
  publicationStatus: PublicationStatus;
  sortOrder: number;
}

const CreativeTestimonialSchema = new Schema<ICreativeTestimonial>(
  {
    name: { type: String, required: true, trim: true },
    designation: { type: String, required: true, trim: true },
    relationship: { type: String, required: true, trim: true },
    avatarUrl: { type: String, trim: true },
    originalFeedback: { type: String, required: true, trim: true, maxlength: 2000 },
    rating: { type: Number, min: 1, max: 5 },
    date: { type: String, trim: true },
    relatedProjectSlug: { type: String, trim: true },
    publicationConsent: { type: Boolean, default: false },
    publicationStatus: { type: String, enum: PUBLICATION_STATUSES, default: "DRAFT" },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export interface ICreativeFaq extends Document {
  slug: string;
  question: { en: string; te?: string };
  answer: { en: string; te?: string };
  category: string;
  visible: boolean;
  sortOrder: number;
}

const CreativeFaqSchema = new Schema<ICreativeFaq>(
  {
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    question: { type: LocalizedTextSchema, required: true },
    answer: { type: LocalizedTextSchema, required: true },
    category: { type: String, default: "general", trim: true },
    visible: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export interface ICreativeStat extends Document {
  key: string;
  label: { en: string; te?: string };
  numericValue: number;
  unit?: string;
  dataSource: string;
  verified: boolean;
  visible: boolean;
  sortOrder: number;
}

const CreativeStatSchema = new Schema<ICreativeStat>(
  {
    key: { type: String, required: true, unique: true, trim: true },
    label: { type: LocalizedTextSchema, required: true },
    numericValue: { type: Number, required: true, min: 0 },
    unit: { type: String, trim: true },
    dataSource: { type: String, required: true, trim: true },
    verified: { type: Boolean, default: false },
    visible: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const CreativeTool =
  mongoose.models.CreativeTool ||
  mongoose.model<ICreativeTool>("CreativeTool", CreativeToolSchema);

export const CreativeTestimonial =
  mongoose.models.CreativeTestimonial ||
  mongoose.model<ICreativeTestimonial>("CreativeTestimonial", CreativeTestimonialSchema);

export const CreativeFaq =
  mongoose.models.CreativeFaq ||
  mongoose.model<ICreativeFaq>("CreativeFaq", CreativeFaqSchema);

export const CreativeStat =
  mongoose.models.CreativeStat ||
  mongoose.model<ICreativeStat>("CreativeStat", CreativeStatSchema);
