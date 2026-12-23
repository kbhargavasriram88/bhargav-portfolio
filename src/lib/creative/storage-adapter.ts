import crypto from "crypto";

export interface StorageConfigStatus {
  configured: boolean;
  provider: "cloudinary" | "none";
  reason?: string;
}

export interface StorageOperationResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface MediaStorageAdapter {
  getStatus(): StorageConfigStatus;
  getPublicMediaLocation(objectKey: string): StorageOperationResult<{ url: string }>;
  validateObjectReference(objectKey: string): boolean;
  createAuthorizedUploadTarget(params: {
    filename: string;
    mimeType: string;
    visibility: "PUBLIC" | "PRIVATE";
  }): Promise<StorageOperationResult<{ uploadUrl: string; objectKey: string }>>;
  createAuthorizedDownloadUrl(params: {
    objectKey: string;
    expiresInSeconds?: number;
  }): Promise<StorageOperationResult<{ downloadUrl: string; expiresAt?: number }>>;
  removeObject(objectKey: string): Promise<StorageOperationResult<null>>;
}

const SAFE_OBJECT_KEY_REGEX = /^[a-zA-Z0-9/_-]{3,240}$/;

function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export function getStorageStatus(): StorageConfigStatus {
  if (isCloudinaryConfigured()) {
    return { configured: true, provider: "cloudinary" };
  }
  return {
    configured: false,
    provider: "none",
    reason:
      "Media storage provider is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET on the server to enable direct media storage.",
  };
}

export const creativeStorageAdapter: MediaStorageAdapter = {
  getStatus: getStorageStatus,

  validateObjectReference(objectKey: string): boolean {
    if (!objectKey || objectKey.includes("..")) return false;
    return SAFE_OBJECT_KEY_REGEX.test(objectKey);
  },

  getPublicMediaLocation(objectKey: string): StorageOperationResult<{ url: string }> {
    const status = getStorageStatus();
    if (!status.configured) {
      return { success: false, error: status.reason };
    }
    if (!this.validateObjectReference(objectKey)) {
      return { success: false, error: "Invalid storage object key" };
    }
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    return {
      success: true,
      data: { url: `https://res.cloudinary.com/${cloudName}/video/upload/${objectKey}` },
    };
  },

  async createAuthorizedUploadTarget(): Promise<
    StorageOperationResult<{ uploadUrl: string; objectKey: string }>
  > {
    const status = getStorageStatus();
    if (!status.configured) {
      return { success: false, error: status.reason };
    }
    return {
      success: false,
      error: "Direct upload signing will be enabled with authenticated workspace endpoints in Phase 5/6.",
    };
  },

  async createAuthorizedDownloadUrl({
    objectKey,
    expiresInSeconds = 900,
  }: {
    objectKey: string;
    expiresInSeconds?: number;
  }): Promise<StorageOperationResult<{ downloadUrl: string; expiresAt: number }>> {
    const status = getStorageStatus();
    if (!status.configured) {
      return { success: false, error: status.reason };
    }
    if (!SAFE_OBJECT_KEY_REGEX.test(objectKey) || objectKey.includes("..")) {
      return { success: false, error: "Invalid storage object key" };
    }
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME!;
    const apiSecret = process.env.CLOUDINARY_API_SECRET!;
    const expiresAt = Math.floor(Date.now() / 1000) + Math.min(3600, Math.max(60, expiresInSeconds));
    const toSign = `${objectKey}${expiresAt}${apiSecret}`;
    const signature = crypto
      .createHash("sha256")
      .update(toSign)
      .digest("base64url")
      .slice(0, 8);
    const downloadUrl = `https://res.cloudinary.com/${cloudName}/video/authenticated/s--${signature}--/${objectKey}?expires_at=${expiresAt}`;
    return {
      success: true,
      data: { downloadUrl, expiresAt },
    };
  },

  async removeObject(): Promise<StorageOperationResult<null>> {
    const status = getStorageStatus();
    if (!status.configured) {
      return { success: false, error: status.reason };
    }
    return {
      success: false,
      error: "Object deletion is restricted to authenticated admin workspace operations.",
    };
  },
};
