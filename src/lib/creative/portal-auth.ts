import { getServerSession } from "next-auth/next";
import { Types } from "mongoose";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import { CreativeClientProfile, ServiceMembership } from "@/models/creative/CreativeClient";
import { ProjectMembership } from "@/models/creative/CreativeWorkspace";

export interface CreativeClientSession {
  userId: string;
  clientId: string;
  email: string;
  fullName: string;
  phone: string;
  businessName: string;
  channelName: string;
  accountStatus: "ACTIVE";
  preferredLanguage: "en" | "te";
  themePreference: "system" | "light" | "dark";
  notificationPrefs: {
    emailUpdates: boolean;
    projectUpdates: boolean;
  };
}

/**
 * Verifies NextAuth session AND fresh MongoDB account/membership/sessionVersion status.
 * Prevents stale JWTs from retaining access after suspension or password reset.
 */
export async function getActiveCreativeClientSession(): Promise<CreativeClientSession | null> {
  const session = await getServerSession(authOptions);
  const su = session?.user as
    | { id?: string; role?: string; sessionVersion?: number }
    | undefined;

  if (!su?.id || su.role !== "creative_client" || !Types.ObjectId.isValid(su.id)) {
    return null;
  }

  await dbConnect();
  const userObjId = new Types.ObjectId(su.id);

  const [profile, membership] = await Promise.all([
    CreativeClientProfile.findOne({ userId: userObjId }).lean(),
    ServiceMembership.findOne({
      userId: userObjId,
      serviceCategory: "CREATIVE",
      status: "ACTIVE",
    }).lean(),
  ]);

  if (!profile || profile.accountStatus !== "ACTIVE" || !membership) {
    return null;
  }

  if (
    typeof su.sessionVersion === "number" &&
    typeof profile.sessionVersion === "number" &&
    su.sessionVersion !== profile.sessionVersion
  ) {
    return null;
  }

  return {
    userId: String(profile.userId),
    clientId: String(profile.clientId),
    email: String(profile.email),
    fullName: String(profile.fullName),
    phone: String(profile.phone || ""),
    businessName: String(profile.businessName || ""),
    channelName: String(profile.channelName || ""),
    accountStatus: "ACTIVE",
    preferredLanguage: profile.preferredLanguage === "te" ? "te" : "en",
    themePreference:
      profile.themePreference === "light" || profile.themePreference === "dark"
        ? profile.themePreference
        : "system",
    notificationPrefs: {
      emailUpdates: profile.notificationPrefs?.emailUpdates !== false,
      projectUpdates: profile.notificationPrefs?.projectUpdates !== false,
    },
  };
}

export async function requireCreativeClientSession(): Promise<CreativeClientSession> {
  const active = await getActiveCreativeClientSession();
  if (!active) {
    throw new Error("Unauthorized: Active creative client session required");
  }
  return active;
}

export async function requireCreativeProjectAccess(projectId: string) {
  if (!Types.ObjectId.isValid(projectId)) {
    throw new Error("Invalid project identifier");
  }
  const client = await requireCreativeClientSession();
  const membership = await ProjectMembership.findOne({
    projectId: new Types.ObjectId(projectId),
    userId: new Types.ObjectId(client.userId),
    status: "ACTIVE",
  }).lean();

  if (!membership) {
    throw new Error("Forbidden: You do not have access to this project");
  }

  return { client, membership };
}

export function validateSafePortalReturnUrl(rawUrl?: string | null): string {
  const fallback = "/video-editor/client-portal/dashboard";
  if (!rawUrl || typeof rawUrl !== "string") return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith("/video-editor/client-portal/")) return fallback;
  if (trimmed.startsWith("//") || trimmed.includes("\\")) return fallback;
  return trimmed;
}
