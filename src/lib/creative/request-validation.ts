import * as z from "zod";
import { validateSafeMediaUrl } from "./media-security";

export const CREATIVE_REQUEST_SERVICES = [
  "short-form",
  "long-form",
  "motion-graphics",
  "thumbnail-design",
  "graphic-design",
  "audio-enhancement",
  "captions-subtitles",
  "complete-creator-package",
  "custom-project",
] as const;

export type CreativeRequestServiceId = (typeof CREATIVE_REQUEST_SERVICES)[number];

export function isValidCreativeServiceId(value: string | undefined): value is CreativeRequestServiceId {
  return Boolean(value && (CREATIVE_REQUEST_SERVICES as readonly string[]).includes(value));
}

const phoneRegex = /^[+]?[(]?[0-9]{1,4}[)]?[-\s./0-9]{6,20}$/;
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const safeHttpsUrlSchema = z
  .string()
  .trim()
  .max(500, "URL must be under 500 characters")
  .refine(
    (val) => {
      if (!val) return true;
      if (!val.startsWith("https://")) return false;
      return validateSafeMediaUrl(val).valid;
    },
    { message: "Reference links must be valid HTTPS URLs." }
  );

const positiveIntOptional = z
  .union([z.number().int().min(1).max(500), z.nan(), z.undefined()])
  .transform((v) => (typeof v === "number" && !Number.isNaN(v) ? v : undefined));

export const serviceRequirementsSchema = z
  .object({
    // Short-form / Long-form shared & specific
    numberOfVideos: positiveIntOptional,
    rawFootageDuration: z.string().trim().max(80).optional().default(""),
    expectedFinalDuration: z.string().trim().max(80).optional().default(""),
    aspectRatio: z.enum(["16:9", "9:16", "1:1", "4:5", "other", ""]).optional().default(""),
    captionLanguage: z.enum(["English", "Telugu", "Tenglish", "Other", ""]).optional().default(""),
    captionStyle: z.string().trim().max(120).optional().default(""),
    motionGraphicsNeeds: z.string().trim().max(300).optional().default(""),
    backgroundMusicNeeds: z.string().trim().max(200).optional().default(""),
    thumbnailNeeded: z.enum(["yes", "no", "maybe", ""]).optional().default(""),
    contentCategory: z.string().trim().max(120).optional().default(""),
    bRollNeeds: z.string().trim().max(200).optional().default(""),
    audioCleanupNeeded: z.enum(["yes", "no", ""]).optional().default(""),
    introOutroNeeded: z.enum(["yes", "no", ""]).optional().default(""),
    // Motion graphics
    animationType: z.string().trim().max(150).optional().default(""),
    approxDuration: z.string().trim().max(80).optional().default(""),
    brandingAssetsAvailable: z.enum(["yes", "no", "partial", ""]).optional().default(""),
    expectedDeliverables: z.string().trim().max(500).optional().default(""),
    // Thumbnail design
    numberOfThumbnails: positiveIntOptional,
    videoTitleForThumbnail: z.string().trim().max(200).optional().default(""),
    thumbnailHeadline: z.string().trim().max(150).optional().default(""),
    preferredDesignStyle: z.string().trim().max(150).optional().default(""),
    brandColors: z.string().trim().max(120).optional().default(""),
    outputDimensions: z.string().trim().max(80).optional().default(""),
    // Graphic design
    designType: z.string().trim().max(120).optional().default(""),
    numberOfDesigns: positiveIntOptional,
    carouselSlideCount: positiveIntOptional,
    textContentSummary: z.string().trim().max(1000).optional().default(""),
    // Audio enhancement
    audioDuration: z.string().trim().max(80).optional().default(""),
    audioType: z.string().trim().max(120).optional().default(""),
    noiseReductionNeeds: z.string().trim().max(200).optional().default(""),
    voicePreservationNeeds: z.string().trim().max(200).optional().default(""),
    audioBalancingNeeds: z.string().trim().max(200).optional().default(""),
    expectedOutputFormat: z.string().trim().max(60).optional().default(""),
    // Captions & subtitles
    spokenLanguage: z.enum(["English", "Telugu", "Tenglish", "Other", ""]).optional().default(""),
    subtitleFormat: z.string().trim().max(60).optional().default(""),
    keywordHighlighting: z.enum(["yes", "no", ""]).optional().default(""),
    // Complete creator package
    shortFormCount: positiveIntOptional,
    longFormCount: positiveIntOptional,
    thumbnailCount: positiveIntOptional,
    graphicCount: positiveIntOptional,
    contentFrequency: z.string().trim().max(100).optional().default(""),
    targetPlatforms: z.string().trim().max(200).optional().default(""),
    // Custom project
    customDeliverables: z.string().trim().max(1000).optional().default(""),
  })
  .strict();

export const creativeRequestSchema = z
  .object({
    idempotencyKey: z.string().trim().min(12).max(128),
    preferredLanguage: z.enum(["en", "te"]).default("en"),
    honeypot: z.string().max(100).optional().default(""),
    formStartedAt: z.number().int().positive(),

    // Step 1 — Client Information
    fullName: z.string().trim().min(2, "Full name is required").max(150),
    email: z.string().trim().email("Valid email address is required").max(200),
    phone: z
      .string()
      .trim()
      .max(30)
      .optional()
      .default("")
      .refine((v) => !v || phoneRegex.test(v), {
        message: "Please enter a valid phone number.",
      }),
    businessName: z.string().trim().max(150).optional().default(""),
    channelName: z.string().trim().max(150).optional().default(""),
    preferredContactMethod: z.enum(["email", "phone", "whatsapp", "any"]).default("email"),

    // Step 2 — Service Selection
    primaryService: z.enum(CREATIVE_REQUEST_SERVICES),
    additionalServices: z.array(z.enum(CREATIVE_REQUEST_SERVICES)).max(8).default([]),

    // Step 3 — Project Requirements
    projectTitle: z.string().trim().min(3, "Project title is required").max(200),
    projectDescription: z
      .string()
      .trim()
      .min(15, "Please describe your project requirements (at least 15 characters).")
      .max(4000),
    targetAudience: z.string().trim().max(300).optional().default(""),
    contentPlatform: z.string().trim().max(120).optional().default(""),
    editingStyle: z.string().trim().max(300).optional().default(""),
    creativeObjectives: z.string().trim().max(1000).optional().default(""),
    additionalRequirements: z.string().trim().max(2000).optional().default(""),
    serviceRequirements: serviceRequirementsSchema.optional(),

    // Step 4 — Assets & References
    referenceVideoLinks: z.array(safeHttpsUrlSchema).max(10).default([]),
    referenceDesignLinks: z.array(safeHttpsUrlSchema).max(10).default([]),
    hasScript: z.enum(["yes", "no", "in-progress"]).default("no"),
    hasRawFootage: z.enum(["yes", "no", "upcoming"]).default("yes"),
    hasLogo: z.enum(["yes", "no"]).default("no"),
    hasBrandGuidelines: z.enum(["yes", "no"]).default("no"),
    hasExistingThumbnail: z.enum(["yes", "no"]).default("no"),
    assetNotes: z.string().trim().max(1500).optional().default(""),

    // Step 5 — Budget & Deadline
    estimatedBudget: z
      .union([z.number().min(0).max(10000000), z.null(), z.undefined()])
      .transform((v) => (typeof v === "number" && !Number.isNaN(v) ? v : null)),
    currency: z.enum(["INR", "USD"]).default("INR"),
    budgetUndecided: z.boolean().default(true),
    expectedDeliveryDate: z
      .string()
      .trim()
      .optional()
      .default("")
      .refine((v) => !v || dateRegex.test(v), {
        message: "Expected delivery date must be YYYY-MM-DD.",
      }),
    flexibleDeadline: z.boolean().default(true),
    priority: z.enum(["standard", "priority", "urgent"]).default("standard"),
    projectFrequency: z.enum(["one-time", "recurring"]).default("one-time"),
    commercialNotes: z.string().trim().max(1500).optional().default(""),

    // Step 6 — Review & Acknowledgment
    submissionAcknowledged: z.literal(true, {
      message: "Please acknowledge the request submission notice before submitting.",
    }),
  })
  .strict();

export type CreativeRequestInput = z.infer<typeof creativeRequestSchema>;

const ALLOWED_KEYS_BY_SERVICE: Record<CreativeRequestServiceId, string[]> = {
  "short-form": [
    "numberOfVideos",
    "rawFootageDuration",
    "expectedFinalDuration",
    "aspectRatio",
    "captionLanguage",
    "captionStyle",
    "motionGraphicsNeeds",
    "backgroundMusicNeeds",
    "thumbnailNeeded",
  ],
  "long-form": [
    "numberOfVideos",
    "rawFootageDuration",
    "expectedFinalDuration",
    "contentCategory",
    "bRollNeeds",
    "captionLanguage",
    "motionGraphicsNeeds",
    "audioCleanupNeeded",
    "introOutroNeeded",
    "thumbnailNeeded",
  ],
  "motion-graphics": [
    "animationType",
    "approxDuration",
    "brandingAssetsAvailable",
    "aspectRatio",
    "expectedDeliverables",
  ],
  "thumbnail-design": [
    "numberOfThumbnails",
    "videoTitleForThumbnail",
    "thumbnailHeadline",
    "preferredDesignStyle",
    "brandColors",
    "outputDimensions",
  ],
  "graphic-design": [
    "designType",
    "numberOfDesigns",
    "carouselSlideCount",
    "brandColors",
    "outputDimensions",
    "textContentSummary",
  ],
  "audio-enhancement": [
    "audioDuration",
    "audioType",
    "noiseReductionNeeds",
    "voicePreservationNeeds",
    "audioBalancingNeeds",
    "expectedOutputFormat",
  ],
  "captions-subtitles": [
    "rawFootageDuration",
    "spokenLanguage",
    "captionLanguage",
    "captionStyle",
    "subtitleFormat",
    "keywordHighlighting",
  ],
  "complete-creator-package": [
    "shortFormCount",
    "longFormCount",
    "thumbnailCount",
    "graphicCount",
    "contentFrequency",
    "targetPlatforms",
  ],
  "custom-project": ["customDeliverables"],
};

/**
 * Strips irrelevant hidden conditional fields so changing services never leaks stale data.
 */
export function pickServiceRequirements(
  primaryService: CreativeRequestServiceId,
  raw: Record<string, unknown>
): Record<string, unknown> {
  const allowed = ALLOWED_KEYS_BY_SERVICE[primaryService] || [];
  const result: Record<string, unknown> = {};
  for (const key of allowed) {
    const val = raw[key];
    if (val !== undefined && val !== "" && val !== null) {
      result[key] = val;
    }
  }
  return result;
}
