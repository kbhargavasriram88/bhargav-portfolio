import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

export const ALLOWED_PRIVATE_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
]);

export const ALLOWED_QR_IMAGE_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

export const MAX_PRIVATE_ASSET_BYTES = 5 * 1024 * 1024; // 5 MB

const SAFE_STORAGE_KEY_REGEX = /^[a-zA-Z0-9/_-]{6,200}\.(png|jpg|jpeg|webp|pdf)$/;

export interface ValidatedUploadBuffer {
  ok: boolean;
  error?: string;
  extension?: "png" | "jpg" | "webp" | "pdf";
  sha256?: string;
}

/**
 * Validates file size, declared MIME type, AND actual magic bytes
 * so disguised executables/HTML/SVG cannot be uploaded as payment proofs or QR assets.
 */
export function validatePrivateAssetBuffer(
  buffer: Buffer,
  declaredMime: string
): ValidatedUploadBuffer {
  if (!buffer || buffer.length === 0) {
    return { ok: false, error: "File is empty." };
  }
  if (buffer.length > MAX_PRIVATE_ASSET_BYTES) {
    return { ok: false, error: "File exceeds maximum allowed size (5 MB)." };
  }
  if (!ALLOWED_PRIVATE_MIME_TYPES.has(declaredMime)) {
    return {
      ok: false,
      error: "Unsupported file type. Allowed: PNG, JPEG, WEBP, PDF.",
    };
  }

  const isPng =
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isJpeg =
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;
  const isWebp =
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP";
  const isPdf =
    buffer.length >= 5 && buffer.subarray(0, 5).toString("ascii") === "%PDF-";

  let extension: "png" | "jpg" | "webp" | "pdf" | null = null;
  if (declaredMime === "image/png" && isPng) extension = "png";
  else if (declaredMime === "image/jpeg" && isJpeg) extension = "jpg";
  else if (declaredMime === "image/webp" && isWebp) extension = "webp";
  else if (declaredMime === "application/pdf" && isPdf) extension = "pdf";

  if (!extension) {
    return {
      ok: false,
      error: "File content does not match declared file type.",
    };
  }

  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  return { ok: true, extension, sha256 };
}

/**
 * Validates payment QR image uploads (PNG, JPEG, WEBP only; <= 5 MB + magic-byte match).
 */
export function validatePaymentQrImageBuffer(
  buffer: Buffer,
  declaredMime: string
): ValidatedUploadBuffer {
  if (!ALLOWED_QR_IMAGE_MIME_TYPES.has(declaredMime)) {
    return {
      ok: false,
      error: "Unsupported QR image type. Allowed: PNG, JPEG, WEBP.",
    };
  }
  return validatePrivateAssetBuffer(buffer, declaredMime);
}

// ── Expiring Signed Access Tokens (HMAC-SHA256) ─────────────────────────────

function getSigningSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("NEXTAUTH_SECRET must be configured in production.");
  }
  return secret || "dev-only-asset-signing-secret";
}

export function createExpiringAssetToken(params: {
  assetId: string;
  actorId: string;
  ttlSeconds?: number;
  nowMs?: number;
}): { token: string; expiresAt: number } {
  const nowSec = Math.floor((params.nowMs ?? Date.now()) / 1000);
  const ttl = Math.min(3600, Math.max(30, params.ttlSeconds ?? 900));
  const expiresAt = nowSec + ttl;
  const payload = `${params.assetId}.${params.actorId}.${expiresAt}`;
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
  return { token: `${payload}.${sig}`, expiresAt };
}

export function verifyExpiringAssetToken(params: {
  token: string;
  expectedAssetId: string;
  expectedActorId: string;
  nowMs?: number;
}): { valid: boolean; reason?: "MALFORMED" | "EXPIRED" | "FORBIDDEN" | "INVALID_SIGNATURE" } {
  const parts = params.token.split(".");
  if (parts.length !== 4) return { valid: false, reason: "MALFORMED" };
  const [assetId, actorId, expRaw, sig] = parts;
  const exp = Number(expRaw);
  if (!Number.isInteger(exp)) return { valid: false, reason: "MALFORMED" };

  if (assetId !== params.expectedAssetId || actorId !== params.expectedActorId) {
    return { valid: false, reason: "FORBIDDEN" };
  }

  const nowSec = Math.floor((params.nowMs ?? Date.now()) / 1000);
  if (exp < nowSec) {
    return { valid: false, reason: "EXPIRED" };
  }

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(`${assetId}.${actorId}.${expRaw}`)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false, reason: "INVALID_SIGNATURE" };
  }
  return { valid: true };
}

// ── Storage Adapter Interface ───────────────────────────────────────────────

export interface OnboardingAssetStorage {
  provider: "local_private" | "cloudinary_private";
  putPrivateAsset(params: {
    folder: "proofs" | "qr" | "signatures" | "documents" | "receipts";
    extension: "png" | "jpg" | "webp" | "pdf";
    buffer: Buffer;
  }): Promise<{ storageKey: string; provider: "local_private" | "cloudinary_private" }>;
  readPrivateAsset(storageKey: string): Promise<Buffer>;
  deletePrivateAsset(storageKey: string): Promise<boolean>;
}

function getLocalPrivateRoot(): string {
  return path.resolve(process.cwd(), ".private-onboarding-assets");
}

function resolveSafeLocalPath(storageKey: string): string {
  if (!SAFE_STORAGE_KEY_REGEX.test(storageKey) || storageKey.includes("..")) {
    throw new Error("Invalid storage key");
  }
  const root = getLocalPrivateRoot();
  const full = path.resolve(root, storageKey);
  if (!full.startsWith(root + path.sep)) {
    throw new Error("Path traversal blocked");
  }
  return full;
}

export const localPrivateAssetStorage: OnboardingAssetStorage = {
  provider: "local_private",

  async putPrivateAsset({ folder, extension, buffer }) {
    const fileId = `${Date.now()}_${crypto.randomBytes(12).toString("hex")}`;
    const storageKey = `${folder}/${fileId}.${extension}`;
    const fullPath = resolveSafeLocalPath(storageKey);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, buffer);
    return { storageKey, provider: "local_private" };
  },

  async readPrivateAsset(storageKey) {
    const fullPath = resolveSafeLocalPath(storageKey);
    return fs.readFile(fullPath);
  },

  async deletePrivateAsset(storageKey) {
    const fullPath = resolveSafeLocalPath(storageKey);
    try {
      await fs.unlink(fullPath);
      return true;
    } catch {
      return false;
    }
  },
};

function isCloudinaryPrivateConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

function signCloudinaryParams(
  params: Record<string, string | number>,
  apiSecret: string
): string {
  const sorted = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return crypto.createHash("sha1").update(`${sorted}${apiSecret}`).digest("hex");
}

/**
 * Production-ready Cloudinary authenticated private storage adapter.
 * Uses Cloudinary `type=authenticated` uploads and signed expiring download URLs.
 */
export const cloudinaryPrivateAssetStorage: OnboardingAssetStorage = {
  provider: "cloudinary_private",

  async putPrivateAsset({ folder, extension, buffer }) {
    if (!isCloudinaryPrivateConfigured()) {
      throw new Error("Cloudinary private storage credentials are not configured.");
    }
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME!;
    const apiKey = process.env.CLOUDINARY_API_KEY!;
    const apiSecret = process.env.CLOUDINARY_API_SECRET!;
    const resourceType = extension === "pdf" ? "raw" : "image";
    const fileId = `${Date.now()}_${crypto.randomBytes(12).toString("hex")}`;
    const publicId = `bts-private/${folder}/${fileId}`;
    const timestamp = Math.floor(Date.now() / 1000);

    const sigParams = {
      public_id: publicId,
      timestamp,
      type: "authenticated",
    };
    const signature = signCloudinaryParams(sigParams, apiSecret);

    const form = new FormData();
    form.append("file", new Blob([new Uint8Array(buffer)]), `${fileId}.${extension}`);
    form.append("api_key", apiKey);
    form.append("timestamp", String(timestamp));
    form.append("public_id", publicId);
    form.append("type", "authenticated");
    form.append("signature", signature);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
      { method: "POST", body: form }
    );
    if (!res.ok) {
      throw new Error(`Cloudinary private upload failed (${res.status}).`);
    }

    return {
      storageKey: `${folder}/${fileId}.${extension}`,
      provider: "cloudinary_private",
    };
  },

  async readPrivateAsset(storageKey) {
    if (!isCloudinaryPrivateConfigured()) {
      throw new Error("Cloudinary private storage credentials are not configured.");
    }
    if (!SAFE_STORAGE_KEY_REGEX.test(storageKey) || storageKey.includes("..")) {
      throw new Error("Invalid storage key");
    }
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME!;
    const apiKey = process.env.CLOUDINARY_API_KEY!;
    const apiSecret = process.env.CLOUDINARY_API_SECRET!;
    const isPdf = storageKey.endsWith(".pdf");
    const resourceType = isPdf ? "raw" : "image";
    const publicId = `bts-private/${storageKey.replace(/\.(png|jpg|jpeg|webp|pdf)$/, "")}`;
    const format = storageKey.split(".").pop()!;
    const expiresAt = Math.floor(Date.now() / 1000) + 300;
    const signature = signCloudinaryParams(
      { expires_at: expiresAt, format, public_id: publicId, type: "authenticated" },
      apiSecret
    );

    const url = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/download?api_key=${encodeURIComponent(apiKey)}&public_id=${encodeURIComponent(publicId)}&format=${encodeURIComponent(format)}&type=authenticated&expires_at=${expiresAt}&signature=${signature}`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Cloudinary private download failed (${res.status}).`);
    }
    return Buffer.from(await res.arrayBuffer());
  },

  async deletePrivateAsset(storageKey) {
    if (!isCloudinaryPrivateConfigured()) {
      throw new Error("Cloudinary private storage credentials are not configured.");
    }
    if (!SAFE_STORAGE_KEY_REGEX.test(storageKey) || storageKey.includes("..")) {
      throw new Error("Invalid storage key");
    }
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME!;
    const apiKey = process.env.CLOUDINARY_API_KEY!;
    const apiSecret = process.env.CLOUDINARY_API_SECRET!;
    const isPdf = storageKey.endsWith(".pdf");
    const resourceType = isPdf ? "raw" : "image";
    const publicId = `bts-private/${storageKey.replace(/\.(png|jpg|jpeg|webp|pdf)$/, "")}`;
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signCloudinaryParams(
      { public_id: publicId, timestamp, type: "authenticated" },
      apiSecret
    );

    const form = new FormData();
    form.append("public_id", publicId);
    form.append("api_key", apiKey);
    form.append("timestamp", String(timestamp));
    form.append("type", "authenticated");
    form.append("signature", signature);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/destroy`,
      { method: "POST", body: form }
    );
    return res.ok;
  },
};

export function getPrivateAssetStorage(): OnboardingAssetStorage {
  if (isCloudinaryPrivateConfigured()) {
    return cloudinaryPrivateAssetStorage;
  }
  if (
    process.env.NODE_ENV === "production" &&
    process.env.ALLOW_LOCAL_PRIVATE_STORAGE !== "true"
  ) {
    throw new Error(
      "Local private disk storage is disabled in production. Configure CLOUDINARY_* private object storage credentials."
    );
  }
  return localPrivateAssetStorage;
}
