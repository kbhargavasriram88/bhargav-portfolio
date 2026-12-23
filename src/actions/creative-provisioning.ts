"use server";

import crypto from "crypto";
import { hash } from "bcryptjs";
import { Types } from "mongoose";
import { headers } from "next/headers";
import { getServerSession } from "next-auth/next";
import { Resend } from "resend";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import CreativeRequest from "@/models/creative/CreativeRequest";
import {
  CreativeClientProfile,
  CreativeInvitation,
  PasswordResetToken,
  ServiceMembership,
} from "@/models/creative/CreativeClient";
import {
  CLIENT_PROJECT_STATUSES,
  CreativeAuditLog,
  CreativeClientProject,
  CreativeNotification,
  MILESTONE_STATUSES,
  ProjectMembership,
  type ClientProjectStatus,
  type MilestoneStatus,
} from "@/models/creative/CreativeWorkspace";
import { enforceCreativeRateLimit, extractTrustedClientKey } from "@/lib/creative/rate-limit";
import { sanitizeStringInput } from "@/lib/creative/media-security";

function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function getTrustedAppOrigin(): string {
  return (process.env.NEXTAUTH_URL || "http://localhost:3000").replace(/\/+$/, "");
}

async function generateUniqueClientId(): Promise<string> {
  for (let i = 0; i < 6; i++) {
    const candidate = `VE-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    const exists = await CreativeClientProfile.exists({ clientId: candidate });
    if (!exists) return candidate;
  }
  throw new Error("Failed to allocate unique Creative Client ID");
}

async function requireAdminUser() {
  const session = await getServerSession(authOptions);
  const su = session?.user as { id?: string; role?: string } | undefined;
  if (!session || su?.role !== "admin" || !su.id) {
    throw new Error("Unauthorized: Admin access required");
  }
  return su.id;
}

// ── Admin Provisioning Operations ──────────────────────────────────────────

export async function createCreativeInvitationAdmin(params: {
  email: string;
  requestId?: string;
  expiresInDays?: number;
}) {
  const adminId = await requireAdminUser();
  const email = sanitizeStringInput(params.email, 200)?.toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { success: false, error: "Valid recipient email is required" };
  }

  await dbConnect();

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const days = Math.min(30, Math.max(1, params.expiresInDays || 7));
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  const invitation = await CreativeInvitation.create({
    tokenHash,
    email,
    requestId:
      params.requestId && Types.ObjectId.isValid(params.requestId)
        ? new Types.ObjectId(params.requestId)
        : undefined,
    serviceCategory: "CREATIVE",
    issuedBy: new Types.ObjectId(adminId),
    expiresAt,
  });

  if (params.requestId && Types.ObjectId.isValid(params.requestId)) {
    await CreativeRequest.findByIdAndUpdate(params.requestId, {
      $set: { "workflow.status": "APPROVED", "workflow.reviewedAt": new Date() },
      $push: {
        "workflow.statusHistory": {
          status: "APPROVED",
          changedAt: new Date(),
          note: "Creative client invitation issued",
        },
      },
    });
  }

  let emailSent = false;
  const setupUrl = `${getTrustedAppOrigin()}/video-editor/client-portal/setup-account?token=${rawToken}`;

  if (process.env.RESEND_API_KEY) {
    try {
      const resend = new Resend(process.env.RESEND_API_KEY);
      await resend.emails.send({
        from: "Bhargava Sri Ram — Video Editor <onboarding@resend.dev>",
        to: email,
        subject: "Your Creative Client Portal Invitation",
        html: `<p>Your video editing request has been approved. Complete your Creative Client Portal account setup using this secure link (expires in ${days} days):</p><p><a href="${setupUrl}">Set Up Creative Client Account</a></p>`,
      });
      emailSent = true;
    } catch {
      emailSent = false;
    }
  }

  await CreativeAuditLog.create({
    actorUserId: new Types.ObjectId(adminId),
    actorRole: "admin",
    action: "CREATIVE_INVITATION_CREATED",
    targetType: "CreativeInvitation",
    targetId: String(invitation._id),
    metadata: { email, emailSent },
  });

  return {
    success: true,
    invitationId: String(invitation._id),
    emailSent,
  };
}

export async function revokeCreativeInvitationAdmin(invitationId: string) {
  const adminId = await requireAdminUser();
  if (!Types.ObjectId.isValid(invitationId)) {
    return { success: false, error: "Invalid invitation ID" };
  }
  await dbConnect();
  const updated = await CreativeInvitation.findOneAndUpdate(
    { _id: new Types.ObjectId(invitationId), consumedAt: null, revokedAt: null },
    { $set: { revokedAt: new Date() } },
    { new: true }
  );
  if (!updated) {
    return { success: false, error: "Invitation not found or already consumed/revoked" };
  }
  await CreativeAuditLog.create({
    actorUserId: new Types.ObjectId(adminId),
    actorRole: "admin",
    action: "CREATIVE_INVITATION_REVOKED",
    targetType: "CreativeInvitation",
    targetId: invitationId,
  });
  return { success: true };
}

function buildDefaultMilestones(serviceCategory: string) {
  const isDesign =
    serviceCategory === "thumbnail-design" || serviceCategory === "graphic-design";
  const titles = isDesign
    ? [
        "Requirements Collection",
        "Asset Collection",
        "Design Concept",
        "Design Development",
        "Client Review",
        "Final Delivery",
      ]
    : [
        "Requirements Collection",
        "Raw Footage Collection",
        "Transcription & Planning",
        "Rough Cut",
        "Creative Editing",
        "Captions & Motion Graphics",
        "Audio & Visual Enhancement",
        "Client Review",
        "Final Delivery",
      ];

  return titles.map((title, idx) => ({
    title,
    status: "NOT_STARTED" as MilestoneStatus,
    order: idx + 1,
  }));
}

export async function convertRequestToCreativeProjectAdmin(params: {
  requestId: string;
  clientUserId: string;
  title?: string;
  description?: string;
  expectedDeliveryDate?: string;
}) {
  const adminId = await requireAdminUser();
  if (
    !Types.ObjectId.isValid(params.requestId) ||
    !Types.ObjectId.isValid(params.clientUserId)
  ) {
    return { success: false, error: "Invalid request or client user ID" };
  }

  await dbConnect();

  const existingProject = await CreativeClientProject.findOne({
    sourceRequestId: new Types.ObjectId(params.requestId),
  }).lean();
  if (existingProject) {
    return { success: false, error: "This request has already been converted to a project" };
  }

  const reqDoc = await CreativeRequest.findById(params.requestId).lean();
  if (!reqDoc) {
    return { success: false, error: "Creative request not found" };
  }

  const membership = await ServiceMembership.findOne({
    userId: new Types.ObjectId(params.clientUserId),
    serviceCategory: "CREATIVE",
    status: "ACTIVE",
  }).lean();
  if (!membership) {
    return { success: false, error: "Target user does not have an active CREATIVE membership" };
  }

  const projectRef = `VE-PRJ-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const serviceCategory = String(reqDoc.project?.primaryService || "custom-project");

  const project = await CreativeClientProject.create({
    projectRef,
    sourceRequestId: new Types.ObjectId(params.requestId),
    title: sanitizeStringInput(params.title, 200) || String(reqDoc.project?.projectTitle || "Creative Project"),
    description:
      sanitizeStringInput(params.description, 4000) ||
      String(reqDoc.project?.projectDescription || ""),
    clientVisibleRequirements: String(reqDoc.project?.additionalRequirements || ""),
    serviceCategory,
    status: "APPROVED",
    statusHistory: [{ status: "APPROVED", changedAt: new Date() }],
    progress: 0,
    startDate: new Date().toISOString().slice(0, 10),
    expectedDeliveryDate:
      sanitizeStringInput(params.expectedDeliveryDate, 32) ||
      String(reqDoc.commercial?.expectedDeliveryDate || ""),
    milestones: buildDefaultMilestones(serviceCategory),
    createdBy: new Types.ObjectId(adminId),
  });

  await ProjectMembership.create({
    projectId: project._id,
    userId: new Types.ObjectId(params.clientUserId),
    role: "OWNER",
    status: "ACTIVE",
    assignedBy: new Types.ObjectId(adminId),
  });

  await CreativeRequest.findByIdAndUpdate(params.requestId, {
    $set: {
      "workflow.status": "CONVERTED_TO_PROJECT",
      "workflow.associatedProjectId": String(project._id),
    },
    $push: {
      "workflow.statusHistory": {
        status: "CONVERTED_TO_PROJECT",
        changedAt: new Date(),
        note: `Converted to project ${projectRef}`,
      },
    },
  });

  await CreativeNotification.create({
    recipientUserId: new Types.ObjectId(params.clientUserId),
    projectId: project._id,
    eventType: "PROJECT_ASSIGNED",
    title: "New Creative Project Assigned",
    body: `Project "${project.title}" (${projectRef}) is now active in your portal.`,
    targetPath: `/video-editor/client-portal/projects/${String(project._id)}`,
  });

  await CreativeAuditLog.create({
    actorUserId: new Types.ObjectId(adminId),
    actorRole: "admin",
    action: "REQUEST_CONVERTED_TO_PROJECT",
    targetType: "CreativeClientProject",
    targetId: String(project._id),
    metadata: { projectRef, sourceRequestId: params.requestId },
  });

  return { success: true, projectId: String(project._id), projectRef };
}

export async function updateCreativeClientStatusAdmin(
  userId: string,
  nextStatus: "ACTIVE" | "SUSPENDED" | "DISABLED"
) {
  const adminId = await requireAdminUser();
  if (!Types.ObjectId.isValid(userId)) {
    return { success: false, error: "Invalid user ID" };
  }
  await dbConnect();

  const userObjId = new Types.ObjectId(userId);
  await CreativeClientProfile.findOneAndUpdate(
    { userId: userObjId },
    {
      $set: { accountStatus: nextStatus },
      $inc: { sessionVersion: 1 },
    }
  );
  await ServiceMembership.findOneAndUpdate(
    { userId: userObjId, serviceCategory: "CREATIVE" },
    { $set: { status: nextStatus === "ACTIVE" ? "ACTIVE" : "SUSPENDED" } }
  );

  await CreativeAuditLog.create({
    actorUserId: new Types.ObjectId(adminId),
    actorRole: "admin",
    action: "CLIENT_STATUS_UPDATED",
    targetType: "CreativeClientProfile",
    targetId: userId,
    metadata: { nextStatus },
  });

  return { success: true };
}

export async function updateCreativeProjectStatusAdmin(
  projectId: string,
  status: ClientProjectStatus,
  note?: string
) {
  const adminId = await requireAdminUser();
  if (!Types.ObjectId.isValid(projectId) || !CLIENT_PROJECT_STATUSES.includes(status)) {
    return { success: false, error: "Invalid project ID or status" };
  }
  await dbConnect();
  const safeNote = sanitizeStringInput(note, 500) || "";
  const updated = await CreativeClientProject.findByIdAndUpdate(
    projectId,
    {
      $set: { status },
      $push: {
        statusHistory: { status, changedAt: new Date(), ...(safeNote ? { note: safeNote } : {}) },
      },
    },
    { new: true }
  );
  if (!updated) return { success: false, error: "Project not found" };

  await CreativeAuditLog.create({
    actorUserId: new Types.ObjectId(adminId),
    actorRole: "admin",
    action: "PROJECT_STATUS_UPDATED",
    targetType: "CreativeClientProject",
    targetId: projectId,
    metadata: { status },
  });
  return { success: true };
}

export async function updateCreativeMilestoneAdmin(params: {
  projectId: string;
  milestoneId: string;
  status: MilestoneStatus;
  clientUpdate?: string;
}) {
  const adminId = await requireAdminUser();
  if (
    !Types.ObjectId.isValid(params.projectId) ||
    !Types.ObjectId.isValid(params.milestoneId) ||
    !MILESTONE_STATUSES.includes(params.status)
  ) {
    return { success: false, error: "Invalid milestone parameters" };
  }
  await dbConnect();
  const project = await CreativeClientProject.findById(params.projectId);
  if (!project) return { success: false, error: "Project not found" };

  const milestone = project.milestones.id(params.milestoneId);
  if (!milestone) return { success: false, error: "Milestone not found" };

  milestone.status = params.status;
  if (params.status === "COMPLETED") {
    milestone.completedAt = new Date();
  }
  if (params.clientUpdate) {
    milestone.clientUpdate = sanitizeStringInput(params.clientUpdate, 500) || "";
  }

  const total = project.milestones.length;
  const completed = project.milestones.filter(
    (m: { status: MilestoneStatus }) => m.status === "COMPLETED"
  ).length;
  project.progress = total > 0 ? Math.round((completed / total) * 100) : 0;

  await project.save();

  await CreativeAuditLog.create({
    actorUserId: new Types.ObjectId(adminId),
    actorRole: "admin",
    action: "MILESTONE_UPDATED",
    targetType: "CreativeClientProject",
    targetId: params.projectId,
    metadata: { milestoneId: params.milestoneId, status: params.status, progress: project.progress },
  });

  return { success: true, progress: project.progress };
}

// ── Public Token-Bound Account Setup & Password Recovery ───────────────────

export async function inspectCreativeInvitation(rawToken: string) {
  const token = sanitizeStringInput(rawToken, 200);
  if (!token) {
    return { valid: false, reason: "INVALID" as const };
  }

  await dbConnect();
  const tokenHash = hashToken(token);
  const inv = await CreativeInvitation.findOne({ tokenHash }).lean();

  if (!inv) return { valid: false, reason: "INVALID" as const };
  if (inv.revokedAt) return { valid: false, reason: "REVOKED" as const };
  if (inv.consumedAt) return { valid: false, reason: "CONSUMED" as const };
  if (new Date(inv.expiresAt).getTime() <= Date.now()) {
    return { valid: false, reason: "EXPIRED" as const };
  }

  const existingUser = await User.exists({ email: inv.email });
  return {
    valid: true,
    email: String(inv.email),
    existingUser: Boolean(existingUser),
  };
}

export async function completeCreativeAccountSetup(params: {
  token: string;
  fullName: string;
  password?: string;
  phone?: string;
  businessName?: string;
  channelName?: string;
}) {
  const token = sanitizeStringInput(params.token, 200);
  const fullName = sanitizeStringInput(params.fullName, 150);
  if (!token || !fullName || fullName.length < 2) {
    return { success: false, error: "Valid invitation token and full name are required." };
  }

  await dbConnect();

  const hdrs = await headers();
  const clientKey = extractTrustedClientKey(hdrs);
  const rate = await enforceCreativeRateLimit(clientKey, "creative-setup", 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    return { success: false, error: "Too many attempts. Please try again later." };
  }

  const tokenHash = hashToken(token);
  const now = new Date();

  // Atomically consume invitation so concurrent requests cannot double-activate
  const invitation = await CreativeInvitation.findOneAndUpdate(
    {
      tokenHash,
      consumedAt: null,
      revokedAt: null,
      expiresAt: { $gt: now },
    },
    { $set: { consumedAt: now } },
    { new: false }
  );

  if (!invitation) {
    return { success: false, error: "This invitation is invalid, expired, or has already been used." };
  }

  let user = await User.findOne({ email: invitation.email });
  if (!user) {
    const rawPassword = params.password || "";
    if (rawPassword.length < 8 || rawPassword.length > 128) {
      // Roll back consumption on validation error
      await CreativeInvitation.findByIdAndUpdate(invitation._id, { $set: { consumedAt: null } });
      return { success: false, error: "Password must be between 8 and 128 characters." };
    }
    const hashedPassword = await hash(rawPassword, 12);
    user = await User.create({
      name: fullName,
      email: invitation.email,
      password: hashedPassword,
      role: "user",
    });
  }

  // Attach CREATIVE membership idempotently without altering existing role or password
  await ServiceMembership.updateOne(
    { userId: user._id, serviceCategory: "CREATIVE" },
    {
      $setOnInsert: {
        userId: user._id,
        serviceCategory: "CREATIVE",
        status: "ACTIVE",
        approvedBy: invitation.issuedBy,
        approvedAt: now,
      },
    },
    { upsert: true }
  );

  let profile = await CreativeClientProfile.findOne({ userId: user._id });
  if (!profile) {
    const clientId = await generateUniqueClientId();
    profile = await CreativeClientProfile.create({
      userId: user._id,
      clientId,
      fullName,
      email: invitation.email,
      phone: sanitizeStringInput(params.phone, 30) || "",
      businessName: sanitizeStringInput(params.businessName, 150) || "",
      channelName: sanitizeStringInput(params.channelName, 150) || "",
      accountStatus: "ACTIVE",
      sessionVersion: 1,
    });
  }

  await CreativeNotification.create({
    recipientUserId: user._id,
    eventType: "ACCOUNT_ACTIVATED",
    title: "Creative Client Portal Activated",
    body: `Welcome, ${fullName}. Your Creative Client ID is ${profile.clientId}.`,
    targetPath: "/video-editor/client-portal/dashboard",
  });

  return {
    success: true,
    clientId: String(profile.clientId),
    email: String(profile.email),
  };
}

export async function requestCreativePasswordReset(rawEmail: string) {
  const email = sanitizeStringInput(rawEmail, 200)?.toLowerCase();
  if (!email) {
    return {
      success: true,
      emailConfigured: Boolean(process.env.RESEND_API_KEY),
      message: "If an active creative client account matches that email, recovery instructions have been prepared.",
    };
  }

  await dbConnect();
  const hdrs = await headers();
  const clientKey = extractTrustedClientKey(hdrs);
  const rate = await enforceCreativeRateLimit(clientKey, "creative-reset", 5, 15 * 60 * 1000);
  if (!rate.allowed) {
    return {
      success: false,
      emailConfigured: Boolean(process.env.RESEND_API_KEY),
      message: "Too many reset requests. Please wait before trying again.",
    };
  }

  if (!process.env.RESEND_API_KEY) {
    return {
      success: false,
      emailConfigured: false,
      message: "Email delivery is not configured on this server. Contact the administrator for account recovery.",
    };
  }

  const profile = await CreativeClientProfile.findOne({
    email,
    accountStatus: "ACTIVE",
  }).lean();

  if (profile) {
    const rawToken = crypto.randomBytes(32).toString("hex");
    await PasswordResetToken.create({
      tokenHash: hashToken(rawToken),
      userId: profile.userId,
      portalScope: "CREATIVE",
      expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
    });

    const resetUrl = `${getTrustedAppOrigin()}/video-editor/client-portal/reset-password?token=${rawToken}`;
    try {
      const resend = new Resend(process.env.RESEND_API_KEY);
      await resend.emails.send({
        from: "Bhargava Sri Ram — Video Editor <onboarding@resend.dev>",
        to: email,
        subject: "Reset Your Creative Client Portal Password",
        html: `<p>Use the link below to reset your Creative Client Portal password (valid for 1 hour):</p><p><a href="${resetUrl}">Reset Password</a></p>`,
      });
    } catch {
      // Do not reveal account existence or failure details
    }
  }

  return {
    success: true,
    emailConfigured: true,
    message: "If an active creative client account matches that email, a password reset link has been sent.",
  };
}

export async function completeCreativePasswordReset(params: {
  token: string;
  newPassword: string;
}) {
  const token = sanitizeStringInput(params.token, 200);
  if (!token || !params.newPassword || params.newPassword.length < 8 || params.newPassword.length > 128) {
    return { success: false, error: "Valid reset token and a password of 8–128 characters are required." };
  }

  await dbConnect();
  const now = new Date();
  const resetDoc = await PasswordResetToken.findOneAndUpdate(
    {
      tokenHash: hashToken(token),
      portalScope: "CREATIVE",
      consumedAt: null,
      expiresAt: { $gt: now },
    },
    { $set: { consumedAt: now } },
    { new: false }
  );

  if (!resetDoc) {
    return { success: false, error: "This password reset link is invalid or has expired." };
  }

  const hashedPassword = await hash(params.newPassword, 12);
  await User.findByIdAndUpdate(resetDoc.userId, { $set: { password: hashedPassword } });
  await CreativeClientProfile.findOneAndUpdate(
    { userId: resetDoc.userId },
    { $inc: { sessionVersion: 1 } }
  );

  return { success: true };
}
