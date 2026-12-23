import mongoose, { Schema, Document } from "mongoose";
import {
  CREATIVE_CATEGORIES,
  LocalizedTextSchema,
  PUBLICATION_STATUSES,
  PublicationStatus,
} from "./shared";

export interface ICreativeService extends Document {
  slug: string;
  iconKey:
    | "clapperboard"
    | "film"
    | "wand"
    | "image"
    | "palette"
    | "volume"
    | "captions"
    | "layers";
  title: { en: string; te?: string };
  description: { en: string; te?: string };
  deliverables: Array<{ en: string; te?: string }>;
  relatedCategory?: (typeof CREATIVE_CATEGORIES)[number];
  available: boolean;
  featured: boolean;
  publicationStatus: PublicationStatus;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const CreativeServiceSchema = new Schema<ICreativeService>(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    iconKey: {
      type: String,
      enum: [
        "clapperboard",
        "film",
        "wand",
        "image",
        "palette",
        "volume",
        "captions",
        "layers",
      ],
      default: "film",
    },
    title: { type: LocalizedTextSchema, required: true },
    description: { type: LocalizedTextSchema, required: true },
    deliverables: [{ type: LocalizedTextSchema }],
    relatedCategory: { type: String, enum: CREATIVE_CATEGORIES },
    available: { type: Boolean, default: true },
    featured: { type: Boolean, default: false },
    publicationStatus: { type: String, enum: PUBLICATION_STATUSES, default: "PUBLISHED" },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

CreativeServiceSchema.index({ publicationStatus: 1, sortOrder: 1 });

export default mongoose.models.CreativeService ||
  mongoose.model<ICreativeService>("CreativeService", CreativeServiceSchema);
