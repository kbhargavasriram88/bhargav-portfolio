"use server";

import { Types } from "mongoose";
import { getServerSession } from "next-auth/next";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import Project from "@/models/Project";
import WebsiteRequest from "@/models/WebsiteRequest";
import ContactMessage from "@/models/ContactMessage";
import Analytics from "@/models/Analytics";
import CreativeRequest from "@/models/creative/CreativeRequest";
import { CreativeClientProfile, CreativeInvitation } from "@/models/creative/CreativeClient";
import {
  CreativeAuditLog,
  CreativeClientProject,
  CreativeMessage,
  CreativeNotification,
  CreativeProjectFile,
} from "@/models/creative/CreativeWorkspace";
import {
  CreativeDeliverable,
  CreativeDraft,
  CreativeDraftVersion,
  CreativeReviewComment,
  CreativeRevisionRequest,
} from "@/models/creative/CreativeReview";
import CreativeSettings from "@/models/creative/CreativeSettings";
import CreativeProject from "@/models/creative/CreativeProject";
import CreativeService from "@/models/creative/CreativeService";
import CreativePackage from "@/models/creative/CreativePackage";
import { CreativeFaq, CreativeTool } from "@/models/creative/CreativeCatalog";
import { getStorageStatus } from "@/lib/creative/storage-adapter";
import { parseYouTubeUrl, sanitizeStringInput, validateSafeMediaUrl } from "@/lib/creative/media-security";

async function requireAdminUser() {
  const session = await getServerSession(authOptions);
  const su = session?.user as { id?: string; role?: string; name?: string } | undefined;
  if (!session || su?.role !== "admin" || !su.id) {
    throw new Error("Unauthorized: Admin access required");
  }
  return { id: su.id, name: su.name || "Bhargava Sri Ram" };
}

export async function getWorkspaceOverviewData() {
  await requireAdminUser();
  await dbConnect();

  const [
    devProjects,
    devRequests,
    devUnreadMessages,
    recentAnalytics,
    creativeClients,
    creativeActiveProjects,
    creativeCompletedProjects,
    creativePendingRequests,
    creativeOpenRevisions,
    creativeUnreadMessages,
    creativeRecentLogs,
  ] = await Promise.all([
    Project.countDocuments(),
    WebsiteRequest.countDocuments(),
    ContactMessage.countDocuments({ read: false }),
    Analytics.find().sort({ date: -1 }).limit(7).lean(),
    CreativeClientProfile.countDocuments(),
    CreativeClientProject.countDocuments({
      status: { $nin: ["COMPLETED", "DELIVERED", "CANCELLED"] },
    }),
    CreativeClientProject.countDocuments({
      status: { $in: ["COMPLETED", "DELIVERED"] },
    }),
    CreativeRequest.countDocuments({
      "workflow.status": { $in: ["SUBMITTED", "UNDER_REVIEW", "ADDITIONAL_INFORMATION_REQUIRED"] },
    }),
    CreativeRevisionRequest.countDocuments({
      status: { $in: ["REQUESTED", "ACCEPTED", "IN_PROGRESS"] },
    }),
    CreativeMessage.countDocuments({ senderRole: "client", readByAdmin: false }),
    CreativeAuditLog.find().sort({ createdAt: -1 }).limit(10).lean(),
  ]);

  const pageViews7d = recentAnalytics.reduce(
    (acc, curr) => acc + (typeof curr.pageViews === "number" ? curr.pageViews : 0),
    0
  );

  const storage = getStorageStatus();

  return {
    development: {
      projectsCount: devProjects,
      requestsCount: devRequests,
      unreadMessages: devUnreadMessages,
      pageViews7d,
    },
    creative: {
      clientsCount: creativeClients,
      activeProjects: creativeActiveProjects,
      completedProjects: creativeCompletedProjects,
      pendingRequests: creativePendingRequests,
      openRevisions: creativeOpenRevisions,
      unreadMessages: creativeUnreadMessages,
    },
    storage,
    recentActivity: creativeRecentLogs.map((log) => ({
      id: String(log._id),
      action: String(log.action),
      actorRole: String(log.actorRole),
      targetType: String(log.targetType),
      createdAt: log.createdAt ? new Date(log.createdAt).toISOString() : "",
    })),
  };
}

export async function getCreativeClientsAndInvitesAdmin() {
  await requireAdminUser();
  await dbConnect();

  const [clients, invitations] = await Promise.all([
    CreativeClientProfile.find().sort({ createdAt: -1 }).lean(),
    CreativeInvitation.find()
      .select("-tokenHash")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
  ]);

  return {
    clients: JSON.parse(JSON.stringify(clients)),
    invitations: JSON.parse(JSON.stringify(invitations)),
  };
}

export async function getCreativeProjectsListAdmin() {
  await requireAdminUser();
  await dbConnect();

  const projects = await CreativeClientProject.find().sort({ updatedAt: -1 }).lean();
  return JSON.parse(JSON.stringify(projects));
}

export async function getCreativeProjectWorkspaceAdmin(projectId: string) {
  await requireAdminUser();
  if (!Types.ObjectId.isValid(projectId)) return null;
  await dbConnect();

  const pId = new Types.ObjectId(projectId);
  const [project, drafts, versions, comments, revisions, files, deliverables, messages] =
    await Promise.all([
      CreativeClientProject.findById(pId).lean(),
      CreativeDraft.find({ projectId: pId }).sort({ createdAt: -1 }).lean(),
      CreativeDraftVersion.find({ projectId: pId }).sort({ versionNumber: -1 }).lean(),
      CreativeReviewComment.find({ projectId: pId, archived: false })
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      CreativeRevisionRequest.find({ projectId: pId }).sort({ createdAt: -1 }).lean(),
      CreativeProjectFile.find({ projectId: pId }).sort({ createdAt: -1 }).lean(),
      CreativeDeliverable.find({ projectId: pId }).sort({ createdAt: -1 }).lean(),
      CreativeMessage.find({ projectId: pId }).sort({ createdAt: 1 }).limit(100).lean(),
    ]);

  if (!project) return null;

  await CreativeMessage.updateMany(
    { projectId: pId, senderRole: "client", readByAdmin: false },
    { $set: { readByAdmin: true } }
  );

  return JSON.parse(
    JSON.stringify({
      project,
      drafts,
      versions,
      comments,
      revisions,
      files,
      deliverables,
      messages,
      storage: getStorageStatus(),
    })
  );
}

export async function sendAdminProjectMessage(projectId: string, rawContent: string) {
  const admin = await requireAdminUser();
  if (!Types.ObjectId.isValid(projectId)) {
    return { success: false, error: "Invalid project ID" };
  }
  const content = sanitizeStringInput(rawContent, 4000);
  if (!content) return { success: false, error: "Message cannot be empty" };

  await dbConnect();
  const msg = await CreativeMessage.create({
    projectId: new Types.ObjectId(projectId),
    senderId: new Types.ObjectId(admin.id),
    senderRole: "admin",
    senderName: admin.name,
    content,
    readByClient: false,
    readByAdmin: true,
  });

  revalidatePath(`/admin/creative/projects`);
  revalidatePath(`/video-editor/client-portal/projects/${projectId}`);
  return { success: true, message: JSON.parse(JSON.stringify(msg)) };
}

export async function getCreativeCmsDataAdmin() {
  await requireAdminUser();
  await dbConnect();

  const [settings, projects, services, packages, tools, faqs] = await Promise.all([
    CreativeSettings.findOne({ key: "default" }).lean(),
    CreativeProject.find().sort({ sortOrder: 1, createdAt: -1 }).lean(),
    CreativeService.find().sort({ sortOrder: 1 }).lean(),
    CreativePackage.find().sort({ sortOrder: 1 }).lean(),
    CreativeTool.find().sort({ sortOrder: 1 }).lean(),
    CreativeFaq.find().sort({ sortOrder: 1 }).lean(),
  ]);

  return JSON.parse(
    JSON.stringify({
      settings,
      projects,
      services,
      packages,
      tools,
      faqs,
    })
  );
}

export async function updateCreativeSettingsAdmin(input: {
  email?: string;
  youtubeUrl?: string;
  availabilityConfirmed?: boolean;
  availabilityEn?: string;
  availabilityTe?: string;
  showreelEnabled?: boolean;
  showreelSource?: "youtube" | "direct" | "none";
  showreelUrl?: string;
  showreelDuration?: string;
}) {
  await requireAdminUser();
  await dbConnect();

  let showreelSource = input.showreelSource || "none";
  let showreelUrl = sanitizeStringInput(input.showreelUrl, 500) || "";

  if (showreelSource === "youtube" && showreelUrl) {
    const parsed = parseYouTubeUrl(showreelUrl);
    if (!parsed.valid) return { success: false, error: parsed.error || "Invalid YouTube URL" };
    showreelUrl = parsed.canonicalWatchUrl || showreelUrl;
  } else if (showreelSource === "direct" && showreelUrl) {
    const checked = validateSafeMediaUrl(showreelUrl);
    if (!checked.valid) return { success: false, error: checked.error || "Invalid video URL" };
    showreelUrl = checked.normalized || showreelUrl;
  } else if (!showreelUrl) {
    showreelSource = "none";
  }

  const youtubeUrl = sanitizeStringInput(input.youtubeUrl, 300) || "";
  if (youtubeUrl && !validateSafeMediaUrl(youtubeUrl).valid) {
    return { success: false, error: "Invalid YouTube channel URL" };
  }

  await CreativeSettings.findOneAndUpdate(
    { key: "default" },
    {
      $set: {
        "identity.availabilityConfirmed": Boolean(input.availabilityConfirmed),
        "identity.availabilityLabel.en": sanitizeStringInput(input.availabilityEn, 120) || "",
        "identity.availabilityLabel.te": sanitizeStringInput(input.availabilityTe, 120) || "",
        "contact.email": sanitizeStringInput(input.email, 200) || "",
        "contact.youtubeUrl": youtubeUrl,
        "showreel.enabled": Boolean(input.showreelEnabled && showreelUrl),
        "showreel.videoSource": showreelSource,
        "showreel.videoUrl": showreelUrl,
        "showreel.duration": sanitizeStringInput(input.showreelDuration, 32) || "",
      },
    },
    { upsert: true }
  );

  revalidatePath("/video-editor");
  revalidatePath("/admin/creative/content");
  return { success: true };
}

export async function addCreativeToolAdmin(input: {
  name: string;
  category: string;
  descriptionEn?: string;
}) {
  await requireAdminUser();
  const name = sanitizeStringInput(input.name, 100);
  const category = sanitizeStringInput(input.category, 80);
  if (!name || !category) return { success: false, error: "Tool name and category are required" };

  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  await dbConnect();
  await CreativeTool.findOneAndUpdate(
    { slug },
    {
      $set: {
        slug,
        name,
        category,
        description: { en: sanitizeStringInput(input.descriptionEn, 300) || "", te: "" },
        confirmed: true,
        visible: true,
      },
    },
    { upsert: true }
  );

  revalidatePath("/video-editor");
  revalidatePath("/admin/creative/content");
  return { success: true };
}

export async function notifyClientCustomAdmin(params: {
  userId: string;
  projectId?: string;
  title: string;
  body: string;
}) {
  await requireAdminUser();
  if (!Types.ObjectId.isValid(params.userId)) return { success: false };
  await dbConnect();
  await CreativeNotification.create({
    recipientUserId: new Types.ObjectId(params.userId),
    projectId:
      params.projectId && Types.ObjectId.isValid(params.projectId)
        ? new Types.ObjectId(params.projectId)
        : undefined,
    eventType: "ADMIN_UPDATE",
    title: sanitizeStringInput(params.title, 200) || "Project Update",
    body: sanitizeStringInput(params.body, 1000) || "",
    targetPath: params.projectId
      ? `/video-editor/client-portal/projects/${params.projectId}`
      : "/video-editor/client-portal/dashboard",
  });
  return { success: true };
}
