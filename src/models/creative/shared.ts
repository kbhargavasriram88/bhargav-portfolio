import { Schema } from "mongoose";

export const PUBLICATION_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export type PublicationStatus = (typeof PUBLICATION_STATUSES)[number];

export const CREATIVE_CATEGORIES = [
  "short-form",
  "long-form",
  "educational",
  "motion-graphics",
  "thumbnails",
  "social-graphics",
  "promotional",
  "before-after",
] as const;

export const CREATIVE_PROJECT_TYPES = [
  "personal",
  "educational",
  "client",
  "concept",
] as const;

export const CREATIVE_ASPECT_RATIOS = ["16:9", "9:16", "1:1", "4:5"] as const;
export const CREATIVE_VIDEO_SOURCES = ["youtube", "direct", "none"] as const;

export const LocalizedTextSchema = new Schema(
  {
    en: { type: String, required: true, trim: true, maxlength: 4000 },
    te: { type: String, trim: true, maxlength: 4000, default: "" },
  },
  { _id: false }
);

export const OptionalLocalizedTextSchema = new Schema(
  {
    en: { type: String, trim: true, maxlength: 4000, default: "" },
    te: { type: String, trim: true, maxlength: 4000, default: "" },
  },
  { _id: false }
);
