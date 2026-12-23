import { NextRequest } from "next/server";
import { Types } from "mongoose";
import dbConnect from "@/lib/mongodb";
import {
  OnboardingAsset,
  PaymentConfigVersion,
} from "@/models/onboarding/payments";
import {
  checkOwnerAdminAccess,
  getAdminSession,
} from "@/lib/onboarding/auth";
import {
  getPrivateAssetStorage,
  validatePaymentQrImageBuffer,
} from "@/lib/onboarding/storage";
import {
  apiFail,
  apiOk,
  recordActivityEvent,
} from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";
import { serializePaymentConfig } from "@/lib/onboarding/payment-service";

export async function POST(req: NextRequest) {
  try {
    const access = checkOwnerAdminAccess(await getAdminSession());
    if (!access.ok) {
      return apiFail(
        access.status === 401
          ? ONBOARDING_ERROR_CODES.UNAUTHORIZED
          : ONBOARDING_ERROR_CODES.FORBIDDEN,
        access.message,
        access.status
      );
    }
    const admin = access.admin;

    const formData = await req.formData().catch(() => null);
    if (!formData) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "Multipart form data with qrFile is required.",
        400
      );
    }

    const file = formData.get("qrFile");
    if (!(file instanceof File)) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "QR image file (qrFile) is required.",
        400
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const validated = validatePaymentQrImageBuffer(buffer, file.type);
    if (!validated.ok || !validated.extension || !validated.sha256) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        validated.error || "Invalid payment QR image.",
        400
      );
    }

    await dbConnect();
    const storage = getPrivateAssetStorage();
    const stored = await storage.putPrivateAsset({
      folder: "qr",
      extension: validated.extension,
      buffer,
    });

    const asset = await OnboardingAsset.create({
      ownerClientId: null,
      uploadedBy: new Types.ObjectId(admin.userId),
      purpose: "PAYMENT_QR",
      storageProvider: stored.provider,
      storageKey: stored.storageKey,
      originalName: (file.name || `payment-qr.${validated.extension}`).slice(0, 200),
      mimeType: file.type,
      sizeBytes: buffer.length,
      sha256: validated.sha256,
      visibility: "PRIVATE",
    });

    const now = new Date();
    let config = await PaymentConfigVersion.findOne({ enabled: true }).sort({
      versionNumber: -1,
    });

    if (!config) {
      const latest = await PaymentConfigVersion.findOne()
        .sort({ versionNumber: -1 })
        .lean();
      const nextVersion = (latest?.versionNumber || 0) + 1;
      config = await PaymentConfigVersion.create({
        versionNumber: nextVersion,
        payeeLabel: "Bhargav Tech Solutions",
        upiHandleOrAccountLabel: "bhargavtech@upi",
        instructionsEn: "Scan the UPI QR code and include your request reference.",
        instructionsTe: "",
        qrAssetId: asset._id,
        qrEnabled: true,
        requireAcceptedQuotation: false,
        qrUpdatedAt: now,
        isPlaceholderTestConfig: false,
        enabled: true,
        configuredBy: new Types.ObjectId(admin.userId),
      });
    } else {
      config.qrAssetId = asset._id;
      config.qrUpdatedAt = now;
      config.configuredBy = new Types.ObjectId(admin.userId);
      await config.save();
    }

    await recordActivityEvent({
      actorId: admin.userId,
      actorRole: "admin",
      entityType: "PaymentConfigVersion",
      entityId: String(config._id),
      action: "PAYMENT_QR_UPLOADED",
      metadata: {
        assetId: String(asset._id),
        mimeType: asset.mimeType,
        sizeBytes: asset.sizeBytes,
        versionNumber: config.versionNumber,
      },
    });

    const serialized = serializePaymentConfig(config);
    return apiOk(
      {
        assetId: String(asset._id),
        imageUrl: serialized.qrImageUrl,
        updatedAt: now.toISOString(),
        config: serialized,
      },
      201
    );
  } catch (err) {
    console.error("POST /api/admin/onboarding/payment-config/qr error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to upload payment QR image.",
      500
    );
  }
}

export async function DELETE() {
  try {
    const access = checkOwnerAdminAccess(await getAdminSession());
    if (!access.ok) {
      return apiFail(
        access.status === 401
          ? ONBOARDING_ERROR_CODES.UNAUTHORIZED
          : ONBOARDING_ERROR_CODES.FORBIDDEN,
        access.message,
        access.status
      );
    }
    const admin = access.admin;

    await dbConnect();
    const config = await PaymentConfigVersion.findOne({ enabled: true }).sort({
      versionNumber: -1,
    });
    if (!config) {
      return apiFail(
        ONBOARDING_ERROR_CODES.NOT_FOUND,
        "No active payment configuration found.",
        404
      );
    }

    const oldAssetId = config.qrAssetId ? new Types.ObjectId(String(config.qrAssetId)) : null;
    const now = new Date();
    config.qrAssetId = null;
    config.qrUpdatedAt = now;
    config.configuredBy = new Types.ObjectId(admin.userId);
    await config.save();

    if (oldAssetId) {
      const stillReferenced = await PaymentConfigVersion.exists({
        _id: { $ne: config._id },
        qrAssetId: oldAssetId,
      });
      if (!stillReferenced) {
        const asset = await OnboardingAsset.findById(oldAssetId).lean();
        if (asset) {
          try {
            const storage = getPrivateAssetStorage();
            await storage.deletePrivateAsset(asset.storageKey);
          } catch (cleanupErr) {
            console.warn("QR asset file cleanup failed:", cleanupErr);
          }
          await OnboardingAsset.deleteOne({ _id: oldAssetId });
        }
      }
    }

    await recordActivityEvent({
      actorId: admin.userId,
      actorRole: "admin",
      entityType: "PaymentConfigVersion",
      entityId: String(config._id),
      action: "PAYMENT_QR_REMOVED",
      metadata: {
        removedAssetId: oldAssetId ? String(oldAssetId) : null,
        versionNumber: config.versionNumber,
      },
    });

    return apiOk({
      cleared: true,
      updatedAt: now.toISOString(),
      config: serializePaymentConfig(config),
    });
  } catch (err) {
    console.error("DELETE /api/admin/onboarding/payment-config/qr error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to remove payment QR image.",
      500
    );
  }
}
