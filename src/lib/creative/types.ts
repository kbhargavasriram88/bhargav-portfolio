import type { CreativeLang } from "@/lib/i18n/creative";

export type CreativeCategory =
  | "short-form"
  | "long-form"
  | "educational"
  | "motion-graphics"
  | "thumbnails"
  | "social-graphics"
  | "promotional"
  | "before-after";

export type CreativeProjectType = "personal" | "educational" | "client" | "concept";

export type CreativeAspectRatio = "16:9" | "9:16" | "1:1" | "4:5";

export type CreativeVideoSource = "youtube" | "direct" | "none";

export interface LocalizedText {
  en: string;
  te?: string;
}

export interface CreativeProjectTranslation {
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
}

export interface CreativeMediaAsset {
  url: string;
  alt: string;
  caption?: string;
  aspectRatio?: CreativeAspectRatio;
}

export interface CreativeBeforeAfterMedia {
  type: "video" | "image";
  beforeUrl: string;
  afterUrl: string;
  beforeLabel?: LocalizedText;
  afterLabel?: LocalizedText;
  improvements: string[];
}

export interface CreativeProject {
  id: string;
  slug: string;
  title: string;
  description: string;
  overview: string;
  objective?: string;
  category: CreativeCategory;
  projectType: CreativeProjectType;
  platform?: string;
  targetAudience?: string;
  editingRequirements?: string;
  creativeApproach?: string;
  editingProcess?: string;
  thumbnail?: string;
  thumbnailAlt?: string;
  videoSource: CreativeVideoSource;
  videoUrl?: string;
  captionsUrl?: string;
  publishedUrl?: string;
  aspectRatio: CreativeAspectRatio;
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
  gallery?: CreativeMediaAsset[];
  beforeMedia?: string;
  afterMedia?: string;
  beforeAfter?: CreativeBeforeAfterMedia;
  featured: boolean;
  published: boolean;
  sortOrder: number;
  translations?: Partial<Record<CreativeLang, CreativeProjectTranslation>>;
}

export interface CreativeShowreelConfig {
  enabled: boolean;
  title?: LocalizedText;
  description?: LocalizedText;
  videoSource: CreativeVideoSource;
  videoUrl?: string;
  posterUrl?: string;
  duration?: string;
  aspectRatio: CreativeAspectRatio;
  captionsUrl?: string;
}

export interface CreativeStatItem {
  id: string;
  label: LocalizedText;
  value: string;
  verified: boolean;
}

export interface CreativeThumbnailItem {
  id: string;
  title: LocalizedText;
  description?: LocalizedText;
  category: "youtube" | "shorts" | "educational" | "concept";
  imageUrl: string;
  alt: string;
  aspectRatio: CreativeAspectRatio;
  relatedProjectSlug?: string;
}

export interface CreativeGraphicItem {
  id: string;
  title: LocalizedText;
  description?: LocalizedText;
  category: "poster" | "social-post" | "carousel" | "promotional" | "educational" | "banner";
  images: Array<{
    url: string;
    alt: string;
  }>;
  aspectRatio: CreativeAspectRatio;
}

export interface CreativeBeforeAfterItem {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  mediaType: "video" | "image";
  beforeUrl: string;
  afterUrl: string;
  aspectRatio: CreativeAspectRatio;
  improvements: string[];
  permissionVerified: boolean;
}

export interface CreativeToolItem {
  id: string;
  name: string;
  category: string;
  description: LocalizedText;
  logoUrl?: string;
  confirmed: boolean;
}

export interface CreativeServiceItem {
  id: string;
  iconKey:
    | "clapperboard"
    | "film"
    | "wand"
    | "image"
    | "palette"
    | "volume"
    | "captions"
    | "layers";
  title: LocalizedText;
  description: LocalizedText;
  deliverables: Array<LocalizedText>;
  relatedCategory?: CreativeCategory;
}

export interface CreativePackageItem {
  id: string;
  category: "short-form" | "long-form" | "design" | "monthly";
  name: LocalizedText;
  description: LocalizedText;
  pricingLabel: LocalizedText;
  featured?: boolean;
}

export interface CreativeTestimonialItem {
  id: string;
  name: string;
  designation: string;
  relationship: string;
  avatarUrl?: string;
  feedback: string;
  rating?: number;
  date?: string;
  authorized: boolean;
}

export interface CreativeContactConfig {
  email?: string;
  youtubeUrl?: string;
  socialLinks: Array<{
    label: string;
    href: string;
  }>;
  availabilityConfirmed: boolean;
  availabilityLabel?: LocalizedText;
}

export interface CreativePortfolioData {
  showreel: CreativeShowreelConfig | null;
  stats: CreativeStatItem[];
  projects: CreativeProject[];
  thumbnails: CreativeThumbnailItem[];
  graphics: CreativeGraphicItem[];
  beforeAfterItems: CreativeBeforeAfterItem[];
  tools: CreativeToolItem[];
  services: CreativeServiceItem[];
  packages: CreativePackageItem[];
  testimonials: CreativeTestimonialItem[];
  contact: CreativeContactConfig;
}
