import dbConnect from "@/lib/mongodb";
import CreativeSettings from "@/models/creative/CreativeSettings";
import CreativeProjectModel from "@/models/creative/CreativeProject";
import CreativeMedia from "@/models/creative/CreativeMedia";
import CreativeService from "@/models/creative/CreativeService";
import CreativePackage from "@/models/creative/CreativePackage";
import {
  CreativeStat,
  CreativeTestimonial,
  CreativeTool,
} from "@/models/creative/CreativeCatalog";
import { parseYouTubeUrl, sanitizeStringInput, validateSafeMediaUrl, validateSlug } from "./media-security";
import { DEFAULT_CREATIVE_PACKAGES, DEFAULT_CREATIVE_SERVICES } from "./defaults";
import type {
  CreativeBeforeAfterItem,
  CreativeContactConfig,
  CreativeGraphicItem,
  CreativePackageItem,
  CreativePortfolioData,
  CreativeProject,
  CreativeServiceItem,
  CreativeShowreelConfig,
  CreativeStatItem,
  CreativeTestimonialItem,
  CreativeThumbnailItem,
  CreativeToolItem,
  CreativeVideoSource,
} from "./types";

function mapProjectDoc(doc: Record<string, unknown>): CreativeProject {
  const rawVideoSource: CreativeVideoSource =
    doc.videoSource === "youtube" || doc.videoSource === "direct" ? doc.videoSource : "none";
  const rawVideoUrl = typeof doc.videoUrl === "string" ? doc.videoUrl : undefined;

  let safeVideoSource: CreativeVideoSource = rawVideoSource;
  let safeVideoUrl: string | undefined;

  if (rawVideoSource === "youtube" && rawVideoUrl) {
    const parsed = parseYouTubeUrl(rawVideoUrl);
    if (parsed.valid && parsed.canonicalWatchUrl) {
      safeVideoUrl = parsed.canonicalWatchUrl;
    } else {
      safeVideoSource = "none";
    }
  } else if (rawVideoSource === "direct" && rawVideoUrl) {
    const checked = validateSafeMediaUrl(rawVideoUrl);
    if (checked.valid) {
      safeVideoUrl = checked.normalized;
    } else {
      safeVideoSource = "none";
    }
  }

  const thumbCheck = typeof doc.thumbnail === "string" ? validateSafeMediaUrl(doc.thumbnail) : null;
  const pubCheck = typeof doc.publishedUrl === "string" ? validateSafeMediaUrl(doc.publishedUrl) : null;

  return {
    id: String(doc._id),
    slug: String(doc.slug),
    title: String(doc.title || ""),
    description: String(doc.description || ""),
    overview: String(doc.overview || ""),
    objective: typeof doc.objective === "string" ? doc.objective : undefined,
    category: doc.category as CreativeProject["category"],
    projectType: (doc.projectType as CreativeProject["projectType"]) || "personal",
    platform: typeof doc.platform === "string" ? doc.platform : undefined,
    targetAudience: typeof doc.targetAudience === "string" ? doc.targetAudience : undefined,
    editingRequirements: typeof doc.editingRequirements === "string" ? doc.editingRequirements : undefined,
    creativeApproach: typeof doc.creativeApproach === "string" ? doc.creativeApproach : undefined,
    editingProcess: typeof doc.editingProcess === "string" ? doc.editingProcess : undefined,
    thumbnail: thumbCheck?.valid ? thumbCheck.normalized : undefined,
    thumbnailAlt: typeof doc.thumbnailAlt === "string" ? doc.thumbnailAlt : undefined,
    videoSource: safeVideoSource,
    videoUrl: safeVideoUrl,
    captionsUrl: typeof doc.captionsUrl === "string" ? doc.captionsUrl : undefined,
    publishedUrl: pubCheck?.valid ? pubCheck.normalized : undefined,
    aspectRatio: (doc.aspectRatio as CreativeProject["aspectRatio"]) || "16:9",
    duration: typeof doc.duration === "string" ? doc.duration : undefined,
    technologies: Array.isArray(doc.technologies) ? doc.technologies.map(String) : [],
    editingTechniques: Array.isArray(doc.editingTechniques) ? doc.editingTechniques.map(String) : [],
    motionGraphicsNotes: typeof doc.motionGraphicsNotes === "string" ? doc.motionGraphicsNotes : undefined,
    captionStyling: typeof doc.captionStyling === "string" ? doc.captionStyling : undefined,
    audioEnhancement: typeof doc.audioEnhancement === "string" ? doc.audioEnhancement : undefined,
    visualImprovements: typeof doc.visualImprovements === "string" ? doc.visualImprovements : undefined,
    challenges: typeof doc.challenges === "string" ? doc.challenges : undefined,
    solutions: typeof doc.solutions === "string" ? doc.solutions : undefined,
    finalOutcome: typeof doc.finalOutcome === "string" ? doc.finalOutcome : undefined,
    gallery: Array.isArray(doc.gallery)
      ? doc.gallery
          .filter((g: Record<string, unknown>) => typeof g?.url === "string" && validateSafeMediaUrl(g.url).valid)
          .map((g: Record<string, unknown>) => ({
            url: String(g.url),
            alt: String(g.alt || ""),
            caption: typeof g.caption === "string" ? g.caption : undefined,
          }))
      : [],
    featured: Boolean(doc.featured),
    published: doc.publicationStatus === "PUBLISHED",
    sortOrder: typeof doc.sortOrder === "number" ? doc.sortOrder : 0,
    translations: doc.translations as CreativeProject["translations"],
  };
}

function mapShowreel(settingsDoc: Record<string, unknown> | null): CreativeShowreelConfig | null {
  const sr = settingsDoc?.showreel as Record<string, unknown> | undefined;
  if (!sr || !sr.enabled || typeof sr.videoUrl !== "string" || !sr.videoUrl.trim()) {
    return null;
  }

  const source = sr.videoSource === "youtube" || sr.videoSource === "direct" ? sr.videoSource : "none";
  if (source === "none") return null;

  if (source === "youtube" && !parseYouTubeUrl(sr.videoUrl).valid) return null;
  if (source === "direct" && !validateSafeMediaUrl(sr.videoUrl).valid) return null;

  return {
    enabled: true,
    title: sr.title as CreativeShowreelConfig["title"],
    description: sr.description as CreativeShowreelConfig["description"],
    videoSource: source,
    videoUrl: sr.videoUrl,
    posterUrl: typeof sr.posterUrl === "string" && sr.posterUrl ? sr.posterUrl : undefined,
    duration: typeof sr.duration === "string" && sr.duration ? sr.duration : undefined,
    aspectRatio: (sr.aspectRatio as CreativeShowreelConfig["aspectRatio"]) || "16:9",
    captionsUrl: typeof sr.captionsUrl === "string" && sr.captionsUrl ? sr.captionsUrl : undefined,
  };
}

function mapContact(settingsDoc: Record<string, unknown> | null): CreativeContactConfig {
  const c = settingsDoc?.contact as Record<string, unknown> | undefined;
  const id = settingsDoc?.identity as Record<string, unknown> | undefined;

  if (!c || c.contactVisible === false) {
    return { availabilityConfirmed: false, socialLinks: [] };
  }

  const socialLinks = Array.isArray(c.socialLinks)
    ? c.socialLinks
        .filter((s: Record<string, unknown>) => typeof s?.href === "string" && validateSafeMediaUrl(s.href).valid)
        .map((s: Record<string, unknown>) => ({ label: String(s.label), href: String(s.href) }))
    : [];

  const ytCheck = typeof c.youtubeUrl === "string" ? validateSafeMediaUrl(c.youtubeUrl) : null;

  return {
    email: typeof c.email === "string" && c.email.trim() ? c.email.trim() : undefined,
    youtubeUrl: ytCheck?.valid ? ytCheck.normalized : undefined,
    socialLinks,
    availabilityConfirmed: Boolean(id?.availabilityConfirmed),
    availabilityLabel: id?.availabilityLabel as CreativeContactConfig["availabilityLabel"],
  };
}

export async function getCreativePortfolioData(): Promise<CreativePortfolioData> {
  try {
    await dbConnect();

    const [
      settingsDoc,
      projectDocs,
      thumbnailDocs,
      graphicDocs,
      beforeAfterDocs,
      toolDocs,
      serviceDocs,
      packageDocs,
      testimonialDocs,
      statDocs,
    ] = await Promise.all([
      CreativeSettings.findOne({ key: "default" }).lean(),
      CreativeProjectModel.find({ publicationStatus: "PUBLISHED" })
        .sort({ sortOrder: 1, createdAt: -1 })
        .lean(),
      CreativeMedia.find({
        mediaType: "thumbnail",
        visibility: "PUBLIC",
        publicationStatus: "PUBLISHED",
        publicationPermission: true,
      })
        .sort({ sortOrder: 1 })
        .lean(),
      CreativeMedia.find({
        mediaType: "graphic",
        visibility: "PUBLIC",
        publicationStatus: "PUBLISHED",
        publicationPermission: true,
      })
        .sort({ sortOrder: 1 })
        .lean(),
      CreativeMedia.find({
        mediaType: "before-after",
        visibility: "PUBLIC",
        publicationStatus: "PUBLISHED",
        publicationPermission: true,
      })
        .sort({ sortOrder: 1 })
        .lean(),
      CreativeTool.find({ confirmed: true, visible: true }).sort({ sortOrder: 1 }).lean(),
      CreativeService.find({ publicationStatus: "PUBLISHED" }).sort({ sortOrder: 1 }).lean(),
      CreativePackage.find({ publicationStatus: "PUBLISHED" }).sort({ sortOrder: 1 }).lean(),
      CreativeTestimonial.find({
        publicationStatus: "PUBLISHED",
        publicationConsent: true,
      })
        .sort({ sortOrder: 1 })
        .lean(),
      CreativeStat.find({ verified: true, visible: true }).sort({ sortOrder: 1 }).lean(),
    ]);

    const services: CreativeServiceItem[] =
      serviceDocs.length > 0
        ? serviceDocs.map((s) => ({
            id: String(s._id),
            iconKey: s.iconKey,
            title: s.title,
            description: s.description,
            deliverables: Array.isArray(s.deliverables) ? s.deliverables : [],
            relatedCategory: s.relatedCategory,
          }))
        : DEFAULT_CREATIVE_SERVICES;

    const packages: CreativePackageItem[] =
      packageDocs.length > 0
        ? packageDocs.map((p) => ({
            id: String(p._id),
            category: p.category,
            name: p.name,
            description: p.description,
            pricingLabel:
              p.pricingType === "CUSTOM_QUOTE" || p.priceMinorUnits === null
                ? { en: "Request a Quote", te: "కోట్ అభ్యర్థించండి" }
                : { en: `${p.currency} ${(p.priceMinorUnits / 100).toFixed(0)}` },
            featured: Boolean(p.featured),
          }))
        : DEFAULT_CREATIVE_PACKAGES;

    return {
      showreel: mapShowreel(settingsDoc as Record<string, unknown> | null),
      stats: statDocs.map((st) => ({
        id: String(st._id),
        label: st.label,
        value: `${st.numericValue}${st.unit ? ` ${st.unit}` : ""}`,
        verified: true,
      })) as CreativeStatItem[],
      projects: projectDocs.map((p) => mapProjectDoc(p as Record<string, unknown>)),
      thumbnails: thumbnailDocs
        .filter((t) => typeof t.publicUrl === "string" && validateSafeMediaUrl(t.publicUrl).valid)
        .map((t) => ({
          id: String(t._id),
          title: t.title,
          description: t.description,
          category: (t.subCategory as CreativeThumbnailItem["category"]) || "youtube",
          imageUrl: String(t.publicUrl),
          alt: String(t.alt),
          aspectRatio: t.aspectRatio || "16:9",
          relatedProjectSlug: t.relatedProjectSlug,
        })),
      graphics: graphicDocs.map((g) => ({
        id: String(g._id),
        title: g.title,
        description: g.description,
        category: (g.subCategory as CreativeGraphicItem["category"]) || "social-post",
        images: Array.isArray(g.slides) && g.slides.length > 0
          ? g.slides
          : g.publicUrl
          ? [{ url: String(g.publicUrl), alt: String(g.alt) }]
          : [],
        aspectRatio: g.aspectRatio || "1:1",
      })),
      beforeAfterItems: beforeAfterDocs
        .filter((b) => typeof b.beforeUrl === "string" && typeof b.afterUrl === "string")
        .map((b) => ({
          id: String(b._id),
          title: b.title,
          description: b.description || { en: "" },
          mediaType: b.sourceType === "direct" ? "video" : "image",
          beforeUrl: String(b.beforeUrl),
          afterUrl: String(b.afterUrl),
          aspectRatio: b.aspectRatio || "16:9",
          improvements: Array.isArray(b.improvements) ? b.improvements : [],
          permissionVerified: Boolean(b.publicationPermission),
        })) as CreativeBeforeAfterItem[],
      tools: toolDocs.map((tool) => ({
        id: String(tool._id),
        name: tool.name,
        category: tool.category,
        description: tool.description,
        logoUrl: tool.logoUrl,
        confirmed: Boolean(tool.confirmed),
      })) as CreativeToolItem[],
      services,
      packages,
      testimonials: testimonialDocs.map((tm) => ({
        id: String(tm._id),
        name: tm.name,
        designation: tm.designation,
        relationship: tm.relationship,
        avatarUrl: tm.avatarUrl,
        feedback: tm.originalFeedback,
        rating: tm.rating,
        date: tm.date,
        authorized: Boolean(tm.publicationConsent),
      })) as CreativeTestimonialItem[],
      contact: mapContact(settingsDoc as Record<string, unknown> | null),
    };
  } catch (error) {
    console.error("Creative database retrieval failed:", error);
    return {
      showreel: null,
      stats: [],
      projects: [],
      thumbnails: [],
      graphics: [],
      beforeAfterItems: [],
      tools: [],
      services: DEFAULT_CREATIVE_SERVICES,
      packages: DEFAULT_CREATIVE_PACKAGES,
      testimonials: [],
      contact: { availabilityConfirmed: false, socialLinks: [] },
    };
  }
}

export async function getPublishedCreativeProjects(): Promise<CreativeProject[]> {
  try {
    await dbConnect();
    const docs = await CreativeProjectModel.find({ publicationStatus: "PUBLISHED" })
      .sort({ sortOrder: 1, createdAt: -1 })
      .lean();
    return docs.map((d) => mapProjectDoc(d as Record<string, unknown>));
  } catch (error) {
    console.error("Failed to fetch published creative projects:", error);
    return [];
  }
}

export async function getCreativeProjectBySlug(rawSlug: string): Promise<CreativeProject | null> {
  const slug = sanitizeStringInput(rawSlug, 120)?.toLowerCase();
  if (!slug || !validateSlug(slug)) {
    return null;
  }

  try {
    await dbConnect();
    const doc = await CreativeProjectModel.findOne({
      slug,
      publicationStatus: "PUBLISHED",
    }).lean();
    return doc ? mapProjectDoc(doc as Record<string, unknown>) : null;
  } catch (error) {
    console.error("Failed to fetch creative project by slug:", error);
    return null;
  }
}

export async function getCreativeThumbnails(): Promise<CreativeThumbnailItem[]> {
  const data = await getCreativePortfolioData();
  return data.thumbnails;
}

export async function getCreativeGraphics(): Promise<CreativeGraphicItem[]> {
  const data = await getCreativePortfolioData();
  return data.graphics;
}

export async function getCreativeBeforeAfterItems(): Promise<CreativeBeforeAfterItem[]> {
  const data = await getCreativePortfolioData();
  return data.beforeAfterItems;
}

export async function getCreativeServices(): Promise<CreativeServiceItem[]> {
  const data = await getCreativePortfolioData();
  return data.services;
}

export async function getCreativePackages(): Promise<CreativePackageItem[]> {
  const data = await getCreativePortfolioData();
  return data.packages;
}
