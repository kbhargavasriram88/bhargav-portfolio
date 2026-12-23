import { cookies } from "next/headers";
import { getServerSession } from "next-auth/next";
import { Types } from "mongoose";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import { DevelopmentClient } from "@/models/onboarding/core";
import { ServiceMembership } from "@/models/creative/CreativeClient";
import { generateOpaqueToken, hashSecretToken } from "@/lib/onboarding/codes";

export const GUEST_DRAFT_COOKIE_NAME = "bts_onboarding_guest";

export interface AdminSession {
  userId: string;
  name: string;
  email: string;
  role: "admin";
}

export interface DevClientSession {
  userId: string;
  clientId: string; // DevelopmentClient._id
  clientCode: string; // DEV-XXXXXXXX
  email: string;
  fullName: string;
  preferredLanguage: "en" | "te";
  role: "development_client";
}

export type OnboardingActor =
  | AdminSession
  | DevClientSession
  | { role: "guest"; guestSessionHash: string | null };

export async function getAdminSession(): Promise<AdminSession | null> {
  const session = await getServerSession(authOptions);
  const su = session?.user as
    | { id?: string; role?: string; name?: string; email?: string }
    | undefined;
  if (!session || su?.role !== "admin" || !su.id) {
    return null;
  }
  return {
    userId: su.id,
    name: su.name || "Admin",
    email: su.email || "",
    role: "admin",
  };
}

export async function requireAdminSession(): Promise<AdminSession> {
  const admin = await getAdminSession();
  if (!admin) {
    throw new Error("UNAUTHORIZED_ADMIN");
  }
  return admin;
}

export function checkOwnerAdminAccess(
  admin: AdminSession | null
):
  | { ok: true; admin: AdminSession }
  | { ok: false; status: 401 | 403; message: string } {
  if (!admin) {
    return { ok: false, status: 401, message: "Admin access required." };
  }
  const ownerEmail = process.env.OWNER_ADMIN_EMAIL?.trim().toLowerCase();
  if (ownerEmail && admin.email.trim().toLowerCase() !== ownerEmail) {
    return { ok: false, status: 403, message: "Owner admin access required." };
  }
  return { ok: true, admin };
}

/**
 * Verifies NextAuth JWT AND fresh MongoDB DevelopmentClient + ServiceMembership + sessionVersion.
 */
export async function getActiveDevClientSession(): Promise<DevClientSession | null> {
  const session = await getServerSession(authOptions);
  const su = session?.user as
    | { id?: string; role?: string; sessionVersion?: number }
    | undefined;

  if (!su?.id || su.role !== "development_client" || !Types.ObjectId.isValid(su.id)) {
    return null;
  }

  await dbConnect();
  const userObjId = new Types.ObjectId(su.id);

  const [profile, membership] = await Promise.all([
    DevelopmentClient.findOne({ userId: userObjId }).lean(),
    ServiceMembership.findOne({
      userId: userObjId,
      serviceCategory: "DEVELOPMENT",
      status: "ACTIVE",
    }).lean(),
  ]);

  if (
    !profile ||
    profile.accountStatus !== "ACTIVE" ||
    !profile.emailVerifiedAt ||
    !membership
  ) {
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
    clientId: String(profile._id),
    clientCode: String(profile.clientCode),
    email: String(profile.email),
    fullName: String(profile.fullName),
    preferredLanguage: profile.preferredLanguage === "te" ? "te" : "en",
    role: "development_client",
  };
}

export async function requireDevClientSession(): Promise<DevClientSession> {
  const client = await getActiveDevClientSession();
  if (!client) {
    throw new Error("UNAUTHORIZED_DEV_CLIENT");
  }
  return client;
}

export async function readGuestDraftSessionHash(): Promise<string | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(GUEST_DRAFT_COOKIE_NAME)?.value?.trim();
  if (!raw || raw.length < 32) return null;
  return hashSecretToken(raw);
}

export function createGuestDraftSessionCookieValue(): {
  rawToken: string;
  tokenHash: string;
} {
  const rawToken = generateOpaqueToken(32);
  return { rawToken, tokenHash: hashSecretToken(rawToken) };
}

export async function resolveOnboardingActor(): Promise<OnboardingActor> {
  const admin = await getAdminSession();
  if (admin) return admin;
  const client = await getActiveDevClientSession();
  if (client) return client;
  const guestSessionHash = await readGuestDraftSessionHash();
  return { role: "guest", guestSessionHash };
}

// ── Pure Authorization Guards (Unit-Testable, IDOR Protection) ──────────────

export interface DraftOwnershipTarget {
  ownerType: "GUEST" | "CLIENT";
  guestSessionHash?: string | null;
  clientId?: { toString(): string } | string | null;
}

export function canAccessDraft(
  draft: DraftOwnershipTarget,
  actor: OnboardingActor
): boolean {
  if (actor.role === "admin") return true;

  if (draft.ownerType === "CLIENT") {
    if (actor.role !== "development_client") return false;
    const ownerId = draft.clientId ? String(draft.clientId) : "";
    return Boolean(ownerId && ownerId === actor.clientId);
  }

  // GUEST draft: accessible only by matching guest session cookie hash
  if (actor.role === "guest") {
    return Boolean(
      draft.guestSessionHash &&
        actor.guestSessionHash &&
        draft.guestSessionHash === actor.guestSessionHash
    );
  }

  // A logged-in dev client cannot read/edit an unclaimed guest draft without claiming it via cookie
  return false;
}

export function canClaimGuestDraft(
  draft: DraftOwnershipTarget,
  guestSessionHash: string | null,
  client: DevClientSession
): { allowed: boolean; reason?: "ALREADY_CLAIMED_BY_OTHER" | "SESSION_MISMATCH" | "ALREADY_OWNED" } {
  if (draft.ownerType === "CLIENT") {
    const ownerId = draft.clientId ? String(draft.clientId) : "";
    if (ownerId === client.clientId) {
      return { allowed: true, reason: "ALREADY_OWNED" };
    }
    return { allowed: false, reason: "ALREADY_CLAIMED_BY_OTHER" };
  }

  if (!draft.guestSessionHash || !guestSessionHash || draft.guestSessionHash !== guestSessionHash) {
    return { allowed: false, reason: "SESSION_MISMATCH" };
  }

  return { allowed: true };
}

export interface RequestOwnershipTarget {
  clientId?: { toString(): string } | string | null;
}

export function canAccessClientRequest(
  request: RequestOwnershipTarget,
  actor: OnboardingActor
): boolean {
  if (actor.role === "admin") return true;
  if (actor.role !== "development_client") return false;
  const ownerId = request.clientId ? String(request.clientId) : "";
  return Boolean(ownerId && ownerId === actor.clientId);
}
