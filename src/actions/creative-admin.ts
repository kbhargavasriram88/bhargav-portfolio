"use server";

import { getServerSession } from "next-auth/next";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import CreativeProject from "@/models/creative/CreativeProject";
import {
  PUBLICATION_STATUSES,
  type PublicationStatus,
} from "@/models/creative/shared";
import {
  parseYouTubeUrl,
  sanitizeStringInput,
  validateSafeMediaUrl,
  validateSlug,
} from "@/lib/creative/media-security";
import type { CreativeAspectRatio, CreativeCategory, CreativeProjectType, CreativeVideoSource } from "@/lib/creative/types";

async function requireAdminSession() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session || role !== "admin") {
    throw new Error("Unauthorized: Admin access required");
  }
  return session;
}

function revalidateCreativeRoutes() {
  revalidatePath("/video-editor");
  revalidatePath("/video-editor/work");
  revalidatePath("/video-editor/thumbnails");
  revalidatePath("/video-editor/graphics");
  revalidatePath("/video-editor/services");
  revalidatePath("/video-editor/pricing");
}

export interface CreativeProjectMutationInput {
  slug: string;
  title: string;
  description: string;
  overview: string;
  category: CreativeCategory;
  projectType?: CreativeProjectType;
  aspectRatio?: CreativeAspectRatio;
  videoSource?: CreativeVideoSource;
  videoUrl?: string;
  thumbnail?: string;
  featured?: boolean;
  publicationStatus?: PublicationStatus;
  sortOrder?: number;
}

export async function createCreativeProjectAdmin(input: CreativeProjectMutationInput) {
  await requireAdminSession();

  const slug = sanitizeStringInput(input.slug, 120)?.toLowerCase();
  if (!slug || !validateSlug(slug)) {
    return { success: false, error: "Invalid project slug format" };
  }

  const title = sanitizeStringInput(input.title, 200);
  const description = sanitizeStringInput(input.description, 1000);
  const overview = sanitizeStringInput(input.overview, 4000);
  if (!title || !description || !overview) {
    return { success: false, error: "Title, description, and overview are required" };
  }

  if (input.videoSource === "youtube" && input.videoUrl) {
    if (!parseYouTubeUrl(input.videoUrl).valid) {
      return { success: false, error: "Invalid YouTube URL" };
    }
  } else if (input.videoSource === "direct" && input.videoUrl) {
    if (!validateSafeMediaUrl(input.videoUrl).valid) {
      return { success: false, error: "Invalid direct video URL" };
    }
  }

  if (input.thumbnail && !validateSafeMediaUrl(input.thumbnail).valid) {
    return { success: false, error: "Invalid thumbnail URL" };
  }

  await dbConnect();
  const status: PublicationStatus =
    input.publicationStatus && PUBLICATION_STATUSES.includes(input.publicationStatus)
      ? input.publicationStatus
      : "DRAFT";

  const created = await CreativeProject.create({
    slug,
    title,
    description,
    overview,
    category: input.category,
    projectType: input.projectType || "personal",
    aspectRatio: input.aspectRatio || "16:9",
    videoSource: input.videoSource || "none",
    videoUrl: input.videoUrl,
    thumbnail: input.thumbnail,
    featured: Boolean(input.featured),
    publicationStatus: status,
    sortOrder: typeof input.sortOrder === "number" ? input.sortOrder : 0,
    publishedAt: status === "PUBLISHED" ? new Date() : undefined,
  });

  revalidateCreativeRoutes();
  return { success: true, id: String(created._id) };
}

export async function setCreativeProjectPublicationStatus(
  projectId: string,
  status: PublicationStatus
) {
  await requireAdminSession();
  const safeId = sanitizeStringInput(projectId, 64);
  if (!safeId || !PUBLICATION_STATUSES.includes(status)) {
    return { success: false, error: "Invalid project ID or publication status" };
  }

  await dbConnect();
  const update: Record<string, unknown> = { publicationStatus: status };
  if (status === "PUBLISHED") {
    update.publishedAt = new Date();
  }

  const updated = await CreativeProject.findByIdAndUpdate(safeId, { $set: update }, { new: true });
  if (!updated) {
    return { success: false, error: "Creative project not found" };
  }

  revalidateCreativeRoutes();
  return { success: true };
}
