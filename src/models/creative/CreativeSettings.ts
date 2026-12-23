import mongoose, { Schema, Document } from "mongoose";
import {
  CREATIVE_ASPECT_RATIOS,
  CREATIVE_VIDEO_SOURCES,
  OptionalLocalizedTextSchema,
} from "./shared";

export interface ICreativeSettings extends Document {
  key: string;
  identity: {
    brandName: { en: string; te?: string };
    professionalTitle: { en: string; te?: string };
    heroHeadline: { en: string; te?: string };
    heroSupporting: { en: string; te?: string };
    aboutIntro: { en: string; te?: string };
    profileImageUrl?: string;
    availabilityConfirmed: boolean;
    availabilityLabel?: { en: string; te?: string };
  };
  showreel: {
    enabled: boolean;
    title?: { en: string; te?: string };
    description?: { en: string; te?: string };
    videoSource: "youtube" | "direct" | "none";
    videoUrl?: string;
    posterUrl?: string;
    duration?: string;
    aspectRatio: "16:9" | "9:16" | "1:1" | "4:5";
    captionsUrl?: string;
  };
  contact: {
    email?: string;
    youtubeUrl?: string;
    preferredContactMethod?: string;
    contactVisible: boolean;
    socialLinks: Array<{ label: string; href: string }>;
  };
  seo: {
    title?: string;
    description?: string;
    ogImageUrl?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const CreativeSettingsSchema = new Schema<ICreativeSettings>(
  {
    key: { type: String, required: true, unique: true, default: "default" },
    identity: {
      brandName: { type: OptionalLocalizedTextSchema, default: () => ({ en: "Bhargava Sri Ram — Video Editor", te: "భార్గవ్ శ్రీ రామ్ — వీడియో ఎడిటర్" }) },
      professionalTitle: { type: OptionalLocalizedTextSchema, default: () => ({ en: "Video Editor & Creative Content Creator", te: "వీడియో ఎడిటర్ & క్రియేటివ్ కంటెంట్ క్రియేటర్" }) },
      heroHeadline: { type: OptionalLocalizedTextSchema, default: () => ({ en: "Every Frame. A Story.", te: "ప్రతి ఫ్రేమ్. ఒక కథ." }) },
      heroSupporting: { type: OptionalLocalizedTextSchema, default: () => ({ en: "Turning Raw Footage Into Powerful Visual Stories.", te: "రా ఫుటేజ్‌ను శక్తివంతమైన దృశ్య కథలుగా మార్చడం." }) },
      aboutIntro: { type: OptionalLocalizedTextSchema, default: () => ({ en: "", te: "" }) },
      profileImageUrl: { type: String, default: "" },
      availabilityConfirmed: { type: Boolean, default: false },
      availabilityLabel: { type: OptionalLocalizedTextSchema, default: () => ({ en: "", te: "" }) },
    },
    showreel: {
      enabled: { type: Boolean, default: false },
      title: { type: OptionalLocalizedTextSchema, default: () => ({ en: "", te: "" }) },
      description: { type: OptionalLocalizedTextSchema, default: () => ({ en: "", te: "" }) },
      videoSource: { type: String, enum: CREATIVE_VIDEO_SOURCES, default: "none" },
      videoUrl: { type: String, default: "" },
      posterUrl: { type: String, default: "" },
      duration: { type: String, default: "" },
      aspectRatio: { type: String, enum: CREATIVE_ASPECT_RATIOS, default: "16:9" },
      captionsUrl: { type: String, default: "" },
    },
    contact: {
      email: { type: String, default: "" },
      youtubeUrl: { type: String, default: "" },
      preferredContactMethod: { type: String, default: "" },
      contactVisible: { type: Boolean, default: true },
      socialLinks: [
        {
          label: { type: String, required: true, trim: true },
          href: { type: String, required: true, trim: true },
        },
      ],
    },
    seo: {
      title: { type: String, default: "" },
      description: { type: String, default: "" },
      ogImageUrl: { type: String, default: "" },
    },
  },
  { timestamps: true }
);

export default mongoose.models.CreativeSettings ||
  mongoose.model<ICreativeSettings>("CreativeSettings", CreativeSettingsSchema);
