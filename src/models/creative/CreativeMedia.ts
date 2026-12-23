import mongoose, { Schema, Document } from "mongoose";
import {
  CREATIVE_ASPECT_RATIOS,
  OptionalLocalizedTextSchema,
  PUBLICATION_STATUSES,
  PublicationStatus,
} from "./shared";

export interface ICreativeMedia extends Document {
  mediaType:
    | "video"
    | "image"
    | "audio"
    | "subtitle"
    | "graphic"
    | "thumbnail"
    | "showreel"
    | "before-after";
  sourceType: "youtube" | "direct" | "cloudinary" | "local";
  storageProvider?: string;
  storageKey?: string;
  publicUrl?: string;
  youtubeId?: string;
  mimeType?: string;
  originalFilename?: string;
  fileSize?: number;
  width?: number;
  height?: number;
  duration?: string;
  aspectRatio: (typeof CREATIVE_ASPECT_RATIOS)[number];
  posterUrl?: string;
  captionUrl?: string;
  title: { en: string; te?: string };
  description?: { en: string; te?: string };
  alt: string;
  subCategory?: string;
  relatedProjectSlug?: string;
  slides?: Array<{ url: string; alt: string }>;
  beforeUrl?: string;
  afterUrl?: string;
  improvements?: string[];
  visibility: "PUBLIC" | "PRIVATE";
  publicationStatus: PublicationStatus;
  publicationPermission: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const CreativeMediaSchema = new Schema<ICreativeMedia>(
  {
    mediaType: {
      type: String,
      enum: [
        "video",
        "image",
        "audio",
        "subtitle",
        "graphic",
        "thumbnail",
        "showreel",
        "before-after",
      ],
      required: true,
    },
    sourceType: {
      type: String,
      enum: ["youtube", "direct", "cloudinary", "local"],
      required: true,
    },
    storageProvider: { type: String, trim: true },
    storageKey: { type: String, trim: true },
    publicUrl: { type: String, trim: true },
    youtubeId: { type: String, trim: true },
    mimeType: { type: String, trim: true },
    originalFilename: { type: String, trim: true },
    fileSize: { type: Number, min: 0 },
    width: { type: Number, min: 1 },
    height: { type: Number, min: 1 },
    duration: { type: String, trim: true },
    aspectRatio: { type: String, enum: CREATIVE_ASPECT_RATIOS, default: "16:9" },
    posterUrl: { type: String, trim: true },
    captionUrl: { type: String, trim: true },
    title: { type: OptionalLocalizedTextSchema, required: true },
    description: { type: OptionalLocalizedTextSchema },
    alt: { type: String, required: true, trim: true, maxlength: 300 },
    subCategory: { type: String, trim: true },
    relatedProjectSlug: { type: String, trim: true },
    slides: [
      {
        url: { type: String, required: true },
        alt: { type: String, required: true },
      },
    ],
    beforeUrl: { type: String, trim: true },
    afterUrl: { type: String, trim: true },
    improvements: [{ type: String, trim: true }],
    visibility: { type: String, enum: ["PUBLIC", "PRIVATE"], default: "PUBLIC" },
    publicationStatus: { type: String, enum: PUBLICATION_STATUSES, default: "DRAFT" },
    publicationPermission: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

CreativeMediaSchema.index({ mediaType: 1, visibility: 1, publicationStatus: 1, sortOrder: 1 });

export default mongoose.models.CreativeMedia ||
  mongoose.model<ICreativeMedia>("CreativeMedia", CreativeMediaSchema);
