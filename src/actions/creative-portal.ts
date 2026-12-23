"use server";

import crypto from "crypto";
import { compare, hash } from "bcryptjs";
import { Types } from "mongoose";
import { revalidatePath } from "next/cache";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import { CreativeClientProfile } from "@/models/creative/CreativeClient";
import {
  CreativeClientProject,
  CreativeMessage,
  CreativeNotification,
  CreativeProjectFile,
  ProjectMembership,
} from "@/models/creative/CreativeWorkspace";
import {
  requireCreativeClientSession,
  requireCreativeProjectAccess,
} from "@/lib/creative/portal-auth";
import { getStorageStatus } from "@/lib/creative/storage-adapter";
import { sanitizeStringInput } from "@/lib/creative/media-security";

const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "audio/mpeg",
  "audio/wav",
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
  "text/plain",
  "text/vtt",
  "application/x-subrip",
]);

function mapClientProjectDto(doc: Record<string, unknown>) {
  return {
    id: String(doc._id),
    projectRef: String(doc.projectRef || ""),
    title: String(doc.title || ""),
    description: String(doc.description || ""),
    clientVisibleRequirements: String(doc.clientVisibleRequirements || ""),
    serviceCategory: String(doc.serviceCategory || ""),
    status: String(doc.status || "APPROVED"),
    progress: typeof doc.progress === "number" ? doc.progress : 0,
    startDate: typeof doc.startDate === "string" ? doc.startDate : "",
    expectedDeliveryDate: typeof doc.expectedDeliveryDate === "string" ? doc.expectedDeliveryDate : "",
    deliverables: Array.isArray(doc.deliverables) ? doc.deliverables.map(String) : [],
    milestones: Array.isArray(doc.milestones)
      ? doc.milestones.map((m: Record<string, unknown>) => ({
          id: String(m._id || m.order),
          title: String(m.title || ""),
          description: typeof m.description === "string" ? m.description : "",
          status: String(m.status || "NOT_STARTED"),
          order: typeof m.order === "number" ? m.order : 0,
          targetDate: typeof m.targetDate === "string" ? m.targetDate : "",
          clientUpdate: typeof m.clientUpdate === "string" ? m.clientUpdate : "",
        }))
      : [],
    updates: Array.isArray(doc.updates)
      ? doc.updates.map((u: Record<string, unknown>) => ({
          title: String(u.title || ""),
          body: String(u.body || ""),
          createdAt: u.createdAt ? new Date(String(u.createdAt)).toISOString() : "",
        }))
      : [],
    updatedAt: doc.updatedAt ? new Date(String(doc.updatedAt)).toISOString() : "",
  };
}

async function getAuthorizedProjectIds(userId: string): Promise<Types.ObjectId[]> {
  const memberships = await ProjectMembership.find({
    userId: new Types.ObjectId(userId),
    status: "ACTIVE",
  })
    .select("projectId")
    .lean();
  return memberships.map((m) => m.projectId as Types.ObjectId);
}

export async function getCreativeDashboardData() {
  const client = await requireCreativeClientSession();
  await dbConnect();

  const projectIds = await getAuthorizedProjectIds(client.userId);
  const [projects, unreadMessages, notifications, recentFiles] = await Promise.all([
    projectIds.length > 0
      ? CreativeClientProject.find({ _id: { $in: projectIds } })
          .select("-internalAdminNotes")
          .sort({ updatedAt: -1 })
          .lean()
      : [],
    projectIds.length > 0
      ? CreativeMessage.countDocuments({
          projectId: { $in: projectIds },
          senderRole: "admin",
          readByClient: false,
        })
      : 0,
    CreativeNotification.find({ recipientUserId: new Types.ObjectId(client.userId) })
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    projectIds.length > 0
      ? CreativeProjectFile.find({
          projectId: { $in: projectIds },
          visibility: "CLIENT_AND_ADMIN",
          uploadStatus: "COMPLETED",
        })
          .sort({ createdAt: -1 })
          .limit(5)
          .lean()
      : [],
  ]);

  const mappedProjects = projects.map((p) => mapClientProjectDto(p as Record<string, unknown>));
  const completedCount = mappedProjects.filter(
    (p) => p.status === "COMPLETED" || p.status === "DELIVERED"
  ).length;
  const activeCount = mappedProjects.filter(
    (p) => !["COMPLETED", "DELIVERED", "CANCELLED"].includes(p.status)
  ).length;
  const pendingActions = mappedProjects.reduce(
    (acc, p) =>
      acc +
      p.milestones.filter((m) => m.status === "AWAITING_CLIENT").length +
      (p.status === "AWAITING_ASSETS" || p.status === "CLIENT_REVIEW" ? 1 : 0),
    0
  );

  return {
    client,
    summary: {
      activeProjects: activeCount,
      completedProjects: completedCount,
      pendingActions,
      unreadMessages,
    },
    projects: mappedProjects.slice(0, 6),
    notifications: notifications.map((n) => ({
      id: String(n._id),
      title: String(n.title),
      body: String(n.body),
      targetPath: String(n.targetPath),
      read: Boolean(n.read),
      createdAt: n.createdAt ? new Date(n.createdAt).toISOString() : "",
    })),
    recentFilesCount: recentFiles.length,
  };
}

export async function getAuthorizedCreativeProjects(params?: {
  status?: string;
  search?: string;
}) {
  const client = await requireCreativeClientSession();
  await dbConnect();

  const projectIds = await getAuthorizedProjectIds(client.userId);
  if (projectIds.length === 0) return [];

  const filter: Record<string, unknown> = { _id: { $in: projectIds } };
  const safeStatus = sanitizeStringInput(params?.status, 60);
  if (safeStatus && safeStatus !== "ALL") {
    filter.status = safeStatus;
  }

  const safeSearch = sanitizeStringInput(params?.search, 100);
  if (safeSearch) {
    const escaped = safeSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { title: { $regex: escaped, $options: "i" } },
      { projectRef: { $regex: escaped, $options: "i" } },
    ];
  }

  const docs = await CreativeClientProject.find(filter)
    .select("-internalAdminNotes")
    .sort({ updatedAt: -1 })
    .lean();

  return docs.map((d) => mapClientProjectDto(d as Record<string, unknown>));
}

export async function getAuthorizedCreativeProjectDetail(projectId: string) {
  const { client } = await requireCreativeProjectAccess(projectId);
  await dbConnect();

  const pId = new Types.ObjectId(projectId);
  const [projectDoc, files, messages] = await Promise.all([
    CreativeClientProject.findById(pId).select("-internalAdminNotes").lean(),
    CreativeProjectFile.find({
      projectId: pId,
      visibility: "CLIENT_AND_ADMIN",
    })
      .sort({ createdAt: -1 })
      .lean(),
    CreativeMessage.find({ projectId: pId }).sort({ createdAt: 1 }).limit(100).lean(),
  ]);

  if (!projectDoc) return null;

  await CreativeMessage.updateMany(
    { projectId: pId, senderRole: "admin", readByClient: false },
    { $set: { readByClient: true } }
  );

  return {
    client,
    project: mapClientProjectDto(projectDoc as Record<string, unknown>),
    files: files.map((f) => ({
      id: String(f._id),
      originalFilename: String(f.originalFilename),
      mimeType: String(f.mimeType),
      fileSize: Number(f.fileSize),
      category: String(f.category),
      uploadStatus: String(f.uploadStatus),
      uploaderRole: String(f.uploaderRole),
      description: String(f.description || ""),
      createdAt: f.createdAt ? new Date(f.createdAt).toISOString() : "",
    })),
    messages: messages.map((m) => ({
      id: String(m._id),
      senderRole: String(m.senderRole),
      senderName: String(m.senderName),
      content: String(m.content),
      createdAt: m.createdAt ? new Date(m.createdAt).toISOString() : "",
    })),
  };
}

export async function sendCreativeProjectMessage(params: {
  projectId: string;
  content: string;
}) {
  const { client } = await requireCreativeProjectAccess(params.projectId);
  const content = sanitizeStringInput(params.content, 4000);
  if (!content) {
    return { success: false, error: "Message content cannot be empty." };
  }

  await dbConnect();
  const msg = await CreativeMessage.create({
    projectId: new Types.ObjectId(params.projectId),
    senderId: new Types.ObjectId(client.userId),
    senderRole: "client",
    senderName: client.fullName,
    content,
    readByClient: true,
    readByAdmin: false,
  });

  revalidatePath(`/video-editor/client-portal/projects/${params.projectId}`);
  revalidatePath("/video-editor/client-portal/messages");

  return {
    success: true,
    message: {
      id: String(msg._id),
      senderRole: "client",
      senderName: client.fullName,
      content,
      createdAt: msg.createdAt.toISOString(),
    },
  };
}

export async function getCreativeMessagesOverview() {
  const client = await requireCreativeClientSession();
  await dbConnect();

  const projectIds = await getAuthorizedProjectIds(client.userId);
  if (projectIds.length === 0) return [];

  const projects = await CreativeClientProject.find({ _id: { $in: projectIds } })
    .select("title projectRef status")
    .sort({ updatedAt: -1 })
    .lean();

  const threads = await Promise.all(
    projects.map(async (p) => {
      const [lastMsg, unreadCount] = await Promise.all([
        CreativeMessage.findOne({ projectId: p._id }).sort({ createdAt: -1 }).lean(),
        CreativeMessage.countDocuments({
          projectId: p._id,
          senderRole: "admin",
          readByClient: false,
        }),
      ]);
      return {
        projectId: String(p._id),
        projectRef: String(p.projectRef),
        title: String(p.title),
        unreadCount,
        lastMessage: lastMsg
          ? {
              content: String(lastMsg.content),
              senderName: String(lastMsg.senderName),
              createdAt: lastMsg.createdAt ? new Date(lastMsg.createdAt).toISOString() : "",
            }
          : null,
      };
    })
  );

  return threads;
}

export async function getCreativeFilesOverview() {
  const client = await requireCreativeClientSession();
  await dbConnect();

  const projectIds = await getAuthorizedProjectIds(client.userId);
  const storage = getStorageStatus();
  if (projectIds.length === 0) {
    return { storageConfigured: storage.configured, storageReason: storage.reason, files: [], projects: [] };
  }

  const [projects, files] = await Promise.all([
    CreativeClientProject.find({ _id: { $in: projectIds } })
      .select("title projectRef")
      .lean(),
    CreativeProjectFile.find({
      projectId: { $in: projectIds },
      visibility: "CLIENT_AND_ADMIN",
    })
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const projectMap = new Map(projects.map((p) => [String(p._id), String(p.title)]));

  return {
    storageConfigured: storage.configured,
    storageReason: storage.reason,
    projects: projects.map((p) => ({ id: String(p._id), title: String(p.title), projectRef: String(p.projectRef) })),
    files: files.map((f) => ({
      id: String(f._id),
      projectId: String(f.projectId),
      projectTitle: projectMap.get(String(f.projectId)) || "",
      originalFilename: String(f.originalFilename),
      mimeType: String(f.mimeType),
      fileSize: Number(f.fileSize),
      category: String(f.category),
      uploadStatus: String(f.uploadStatus),
      uploaderRole: String(f.uploaderRole),
      createdAt: f.createdAt ? new Date(f.createdAt).toISOString() : "",
    })),
  };
}

export async function requestCreativeFileUpload(params: {
  projectId: string;
  filename: string;
  mimeType: string;
  fileSize: number;
  category:
    | "raw-footage"
    | "audio"
    | "logo"
    | "image"
    | "script"
    | "document"
    | "subtitle";
  description?: string;
}) {
  const { client } = await requireCreativeProjectAccess(params.projectId);
  const storage = getStorageStatus();
  if (!storage.configured) {
    return {
      success: false,
      error: storage.reason || "Private file storage is not configured.",
    };
  }

  if (!ALLOWED_UPLOAD_MIME_TYPES.has(params.mimeType)) {
    return { success: false, error: "Unsupported or unsafe file type." };
  }

  const maxBytes = params.mimeType.startsWith("video/")
    ? 500 * 1024 * 1024
    : 25 * 1024 * 1024;
  if (!Number.isFinite(params.fileSize) || params.fileSize <= 0 || params.fileSize > maxBytes) {
    return { success: false, error: "File size exceeds the configured limit." };
  }

  const safeFilename = (sanitizeStringInput(params.filename, 200) || "upload")
    .replace(/[^a-zA-Z0-9._-]/g, "_");
  const publicId = `creative-private/${params.projectId}/${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${safeFilename}`;
  const timestamp = Math.floor(Date.now() / 1000);

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME!;
  const apiKey = process.env.CLOUDINARY_API_KEY!;
  const apiSecret = process.env.CLOUDINARY_API_SECRET!;

  const signPayload = `public_id=${publicId}&timestamp=${timestamp}&type=authenticated${apiSecret}`;
  const signature = crypto.createHash("sha1").update(signPayload).digest("hex");

  await dbConnect();
  const fileRecord = await CreativeProjectFile.create({
    projectId: new Types.ObjectId(params.projectId),
    uploaderId: new Types.ObjectId(client.userId),
    uploaderRole: "client",
    originalFilename: safeFilename,
    storageKey: publicId,
    storageProvider: "cloudinary",
    mimeType: params.mimeType,
    fileSize: params.fileSize,
    category: params.category,
    visibility: "CLIENT_AND_ADMIN",
    uploadStatus: "PENDING",
    description: sanitizeStringInput(params.description, 500) || "",
  });

  return {
    success: true,
    fileId: String(fileRecord._id),
    uploadTarget: {
      url: `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`,
      apiKey,
      timestamp,
      signature,
      publicId,
      type: "authenticated",
    },
  };
}

export async function confirmCreativeFileUpload(fileId: string) {
  const client = await requireCreativeClientSession();
  if (!Types.ObjectId.isValid(fileId)) {
    return { success: false, error: "Invalid file ID" };
  }
  await dbConnect();
  const fileDoc = await CreativeProjectFile.findById(fileId);
  if (!fileDoc || String(fileDoc.uploaderId) !== client.userId) {
    return { success: false, error: "Unauthorized file confirmation" };
  }
  fileDoc.uploadStatus = "COMPLETED";
  await fileDoc.save();
  revalidatePath("/video-editor/client-portal/files");
  return { success: true };
}

export async function getCreativeNotifications() {
  const client = await requireCreativeClientSession();
  await dbConnect();
  const docs = await CreativeNotification.find({
    recipientUserId: new Types.ObjectId(client.userId),
  })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  return docs.map((n) => ({
    id: String(n._id),
    title: String(n.title),
    body: String(n.body),
    targetPath: String(n.targetPath),
    read: Boolean(n.read),
    createdAt: n.createdAt ? new Date(n.createdAt).toISOString() : "",
  }));
}

export async function markCreativeNotificationRead(notificationId: string) {
  const client = await requireCreativeClientSession();
  if (!Types.ObjectId.isValid(notificationId)) return { success: false };
  await dbConnect();
  await CreativeNotification.findOneAndUpdate(
    {
      _id: new Types.ObjectId(notificationId),
      recipientUserId: new Types.ObjectId(client.userId),
    },
    { $set: { read: true } }
  );
  revalidatePath("/video-editor/client-portal/notifications");
  return { success: true };
}

export async function markAllCreativeNotificationsRead() {
  const client = await requireCreativeClientSession();
  await dbConnect();
  await CreativeNotification.updateMany(
    { recipientUserId: new Types.ObjectId(client.userId), read: false },
    { $set: { read: true } }
  );
  revalidatePath("/video-editor/client-portal/notifications");
  return { success: true };
}

export async function updateCreativeClientProfile(params: {
  fullName: string;
  phone?: string;
  businessName?: string;
  channelName?: string;
  preferredLanguage?: "en" | "te";
  themePreference?: "system" | "light" | "dark";
  emailUpdates?: boolean;
  projectUpdates?: boolean;
}) {
  const client = await requireCreativeClientSession();
  const fullName = sanitizeStringInput(params.fullName, 150);
  if (!fullName || fullName.length < 2) {
    return { success: false, error: "Full name is required." };
  }

  await dbConnect();
  await CreativeClientProfile.findOneAndUpdate(
    { userId: new Types.ObjectId(client.userId) },
    {
      $set: {
        fullName,
        phone: sanitizeStringInput(params.phone, 30) || "",
        businessName: sanitizeStringInput(params.businessName, 150) || "",
        channelName: sanitizeStringInput(params.channelName, 150) || "",
        preferredLanguage: params.preferredLanguage === "te" ? "te" : "en",
        themePreference:
          params.themePreference === "light" || params.themePreference === "dark"
            ? params.themePreference
            : "system",
        "notificationPrefs.emailUpdates": params.emailUpdates !== false,
        "notificationPrefs.projectUpdates": params.projectUpdates !== false,
      },
    }
  );

  revalidatePath("/video-editor/client-portal/profile");
  revalidatePath("/video-editor/client-portal/settings");
  return { success: true };
}

export async function changeCreativeClientPassword(params: {
  currentPassword: string;
  newPassword: string;
}) {
  const client = await requireCreativeClientSession();
  if (!params.newPassword || params.newPassword.length < 8 || params.newPassword.length > 128) {
    return { success: false, error: "New password must be 8–128 characters." };
  }

  await dbConnect();
  const user = await User.findById(client.userId).select("+password");
  if (!user || !user.password) {
    return { success: false, error: "Unable to verify current credentials." };
  }

  const valid = await compare(params.currentPassword, user.password);
  if (!valid) {
    return { success: false, error: "Current password is incorrect." };
  }

  user.password = await hash(params.newPassword, 12);
  await user.save();

  await CreativeClientProfile.findOneAndUpdate(
    { userId: new Types.ObjectId(client.userId) },
    { $inc: { sessionVersion: 1 } }
  );

  return { success: true };
}
