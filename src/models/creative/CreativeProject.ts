import mongoose, { Schema, Document } from "mongoose";
import {
  CREATIVE_ASPECT_RATIOS,
  CREATIVE_CATEGORIES,
  CREATIVE_PROJECT_TYPES,
  CREATIVE_VIDEO_SOURCES,
  PUBLICATION_STATUSES,
  PublicationStatus,
} from "./shared";

export interface ICreativeProject extends Document {
  slug: string;
  title: string;
  description: string;
  overview: string;
  objective?: string;
  category: (typeof CREATIVE_CATEGORIES)[number];
  projectType: (typeof CREATIVE_PROJECT_TYPES)[number];
  platform?: string;
  targetAudience?: string;
  editingRequirements?: string;
  creativeApproach?: string;
  editingProcess?: string;
  thumbnail?: string;
  thumbnailAlt?: string;
  videoSource: (typeof CREATIVE_VIDEO_SOURCES)[number];
  videoUrl?: string;
  captionsUrl?: string;
  publishedUrl?: string;
  aspectRatio: (typeof CREATIVE_ASPECT_RATIOS)[number];
  duration?: string;
  technologies: string[];
  editingTechniques: string[];
  motionGraphicsNotes?: string;
  captionStyling?: string;
  audioEnhancement?: string;
  visualImprovements?: string;
  challenges?: string;
  solutions?: string;
  finalOutcome?: string;
  gallery: Array<{
    url: string;
    alt: string;
    caption?: string;
    aspectRatio?: (typeof CREATIVE_ASPECT_RATIOS)[number];
  }>;
  beforeMedia?: string;
  afterMedia?: string;
  relatedProjectSlugs: string[];
  featured: boolean;
  publicationStatus: PublicationStatus;
  sortOrder: number;
  publishedAt?: Date;
  seo?: {
    title?: string;
    description?: string;
  };
  translations?: {
    te?: {
      title?: string;
      description?: string;
      overview?: string;
      objective?: string;
      targetAudience?: string;
      editingRequirements?: string;
      creativeApproach?: string;
      editingProcess?: string;
      motionGraphicsNotes?: string;
      captionStyling?: string;
      audioEnhancement?: string;
      visualImprovements?: string;
      challenges?: string;
      solutions?: string;
      finalOutcome?: string;
    };
  };
  createdAt: Date;
  updatedAt: Date;
}

const CreativeProjectSchema = new Schema<ICreativeProject>(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    overview: { type: String, required: true, trim: true, maxlength: 4000 },
    objective: { type: String, trim: true, maxlength: 2000 },
    category: { type: String, enum: CREATIVE_CATEGORIES, required: true },
    projectType: { type: String, enum: CREATIVE_PROJECT_TYPES, default: "personal" },
    platform: { type: String, trim: true, maxlength: 120 },
    targetAudience: { type: String, trim: true, maxlength: 300 },
    editingRequirements: { type: String, trim: true, maxlength: 2000 },
    creativeApproach: { type: String, trim: true, maxlength: 2000 },
    editingProcess: { type: String, trim: true, maxlength: 2000 },
    thumbnail: { type: String, trim: true },
    thumbnailAlt: { type: String, trim: true, maxlength: 300 },
    videoSource: { type: String, enum: CREATIVE_VIDEO_SOURCES, default: "none" },
    videoUrl: { type: String, trim: true },
    captionsUrl: { type: String, trim: true },
    publishedUrl: { type: String, trim: true },
    aspectRatio: { type: String, enum: CREATIVE_ASPECT_RATIOS, default: "16:9" },
    duration: { type: String, trim: true, maxlength: 32 },
    technologies: [{ type: String, trim: true }],
    editingTechniques: [{ type: String, trim: true }],
    motionGraphicsNotes: { type: String, trim: true, maxlength: 1500 },
    captionStyling: { type: String, trim: true, maxlength: 1500 },
    audioEnhancement: { type: String, trim: true, maxlength: 1500 },
    visualImprovements: { type: String, trim: true, maxlength: 1500 },
    challenges: { type: String, trim: true, maxlength: 2000 },
    solutions: { type: String, trim: true, maxlength: 2000 },
    finalOutcome: { type: String, trim: true, maxlength: 2000 },
    gallery: [
      {
        url: { type: String, required: true },
        alt: { type: String, required: true },
        caption: { type: String },
        aspectRatio: { type: String, enum: CREATIVE_ASPECT_RATIOS },
      },
    ],
    beforeMedia: { type: String, trim: true },
    afterMedia: { type: String, trim: true },
    relatedProjectSlugs: [{ type: String, trim: true }],
    featured: { type: Boolean, default: false },
    publicationStatus: {
      type: String,
      enum: PUBLICATION_STATUSES,
      default: "DRAFT",
      index: true,
    },
    sortOrder: { type: Number, default: 0 },
    publishedAt: { type: Date },
    seo: {
      title: { type: String, trim: true, maxlength: 160 },
      description: { type: String, trim: true, maxlength: 320 },
    },
    translations: {
      te: {
        title: { type: String, trim: true },
        description: { type: String, trim: true },
        overview: { type: String, trim: true },
        objective: { type: String, trim: true },
        targetAudience: { type: String, trim: true },
        editingRequirements: { type: String, trim: true },
        creativeApproach: { type: String, trim: true },
        editingProcess: { type: String, trim: true },
        motionGraphicsNotes: { type: String, trim: true },
        captionStyling: { type: String, trim: true },
        audioEnhancement: { type: String, trim: true },
        visualImprovements: { type: String, trim: true },
        challenges: { type: String, trim: true },
        solutions: { type: String, trim: true },
        finalOutcome: { type: String, trim: true },
      },
    },
  },
  { timestamps: true }
);

CreativeProjectSchema.index({ publicationStatus: 1, featured: 1, sortOrder: 1 });
CreativeProjectSchema.index({ publicationStatus: 1, category: 1, sortOrder: 1 });

export default mongoose.models.CreativeProject ||
  mongoose.model<ICreativeProject>("CreativeProject", CreativeProjectSchema);
