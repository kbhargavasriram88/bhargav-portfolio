import { NextRequest } from "next/server";
import { Types } from "mongoose";
import { z } from "zod";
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
  apiFail,
  apiOk,
  recordActivityEvent,
} from "@/lib/onboarding/api-helpers";
import { serializePaymentConfig } from "@/lib/onboarding/payment-service";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

const configSchema = z.object({
  payeeLabel: z.string().trim().max(150).optional(),
  merchantLabel: z.string().trim().max(150).optional(),
  upiHandleOrAccountLabel: z.string().trim().max(150).optional(),
  upiId: z.string().trim().max(150).optional(),
  instructionsEn: z.string().trim().max(2000).optional(),
  instructionsTe: z.string().trim().max(2000).optional().default(""),
  qrAssetId: z.string().nullable().optional(),
  qrEnabled: z.boolean().optional().default(true),
  requireAcceptedQuotation: z.boolean().optional().default(false),
  isPlaceholderTestConfig: z.boolean().optional().default(true),
  enabled: z.boolean().optional().default(true),
});

const patchSchema = z.object({
  payeeLabel: z.string().trim().max(150).optional(),
  merchantLabel: z.string().trim().max(150).optional(),
  upiHandleOrAccountLabel: z.string().trim().min(2).max(150).optional(),
  upiId: z.string().trim().min(2).max(150).optional(),
  instructionsEn: z.string().trim().min(5).max(2000).optional(),
  instructionsTe: z.string().trim().max(2000).optional(),
  qrEnabled: z.boolean().optional(),
  requireAcceptedQuotation: z.boolean().optional(),
  isPlaceholderTestConfig: z.boolean().optional(),
  enabled: z.boolean().optional(),
});

export async function GET() {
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

    await dbConnect();
    const configs = await PaymentConfigVersion.find()
      .sort({ versionNumber: -1 })
      .limit(20)
      .lean();
    const serialized = configs.map(serializePaymentConfig);
    const activeConfig = serialized.find((c) => c.enabled) || null;
    return apiOk({ configs: serialized, activeConfig });
  } catch (err) {
    console.error("GET /api/admin/onboarding/payment-config error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to load payment config.", 500);
  }
}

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

    const body = await req.json().catch(() => null);
    const parsed = configSchema.safeParse(body);
    if (!parsed.success) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "Invalid payment configuration payload.",
        400
      );
    }

    const upiHandle = (
      parsed.data.upiHandleOrAccountLabel ||
      parsed.data.upiId ||
      ""
    ).trim();
    if (upiHandle.length < 2) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "UPI ID or account label (at least 2 characters) is required.",
        400
      );
    }

    const payeeLabel =
      (parsed.data.payeeLabel || parsed.data.merchantLabel || "").trim() ||
      "Bhargav Tech Solutions";
    const instructionsEn =
      (parsed.data.instructionsEn || "").trim() ||
      "Scan the UPI QR code and include your request reference.";

    await dbConnect();
    const [latest, currentActive] = await Promise.all([
      PaymentConfigVersion.findOne().sort({ versionNumber: -1 }).lean(),
      PaymentConfigVersion.findOne({ enabled: true })
        .sort({ versionNumber: -1 })
        .lean(),
    ]);
    const nextVersion = (latest?.versionNumber || 0) + 1;

    let resolvedQrAssetId: Types.ObjectId | null = null;
    let resolvedQrUpdatedAt: Date | null = null;

    if (parsed.data.qrAssetId === undefined) {
      resolvedQrAssetId = currentActive?.qrAssetId
        ? new Types.ObjectId(String(currentActive.qrAssetId))
        : null;
      resolvedQrUpdatedAt = currentActive?.qrUpdatedAt
        ? new Date(currentActive.qrUpdatedAt)
        : null;
    } else if (parsed.data.qrAssetId === null) {
      resolvedQrAssetId = null;
      resolvedQrUpdatedAt = new Date();
    } else {
      if (!Types.ObjectId.isValid(parsed.data.qrAssetId)) {
        return apiFail(
          ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
          "Invalid QR asset ID.",
          400
        );
      }
      const asset = await OnboardingAsset.findOne({
        _id: new Types.ObjectId(parsed.data.qrAssetId),
        purpose: "PAYMENT_QR",
      }).lean();
      if (!asset) {
        return apiFail(
          ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
          "Referenced payment QR asset was not found.",
          400
        );
      }
      resolvedQrAssetId = new Types.ObjectId(String(asset._id));
      resolvedQrUpdatedAt = new Date();
    }

    if (parsed.data.enabled) {
      await PaymentConfigVersion.updateMany(
        { enabled: true },
        { $set: { enabled: false } }
      );
    }

    const created = await PaymentConfigVersion.create({
      versionNumber: nextVersion,
      payeeLabel,
      upiHandleOrAccountLabel: upiHandle,
      instructionsEn,
      instructionsTe: parsed.data.instructionsTe,
      qrAssetId: resolvedQrAssetId,
      qrEnabled: parsed.data.qrEnabled,
      requireAcceptedQuotation: parsed.data.requireAcceptedQuotation,
      qrUpdatedAt: resolvedQrUpdatedAt,
      isPlaceholderTestConfig: parsed.data.isPlaceholderTestConfig,
      enabled: parsed.data.enabled,
      configuredBy: new Types.ObjectId(admin.userId),
    });

    await recordActivityEvent({
      actorId: admin.userId,
      actorRole: "admin",
      entityType: "PaymentConfigVersion",
      entityId: String(created._id),
      action: "PAYMENT_CONFIG_VERSION_CREATED",
      metadata: {
        versionNumber: nextVersion,
        qrEnabled: created.qrEnabled,
        requireAcceptedQuotation: created.requireAcceptedQuotation,
        hasQrAsset: Boolean(created.qrAssetId),
        isPlaceholderTestConfig: created.isPlaceholderTestConfig,
      },
    });

    return apiOk({ config: serializePaymentConfig(created) }, 201);
  } catch (err) {
    console.error("POST /api/admin/onboarding/payment-config error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to save payment config.", 500);
  }
}

export async function PATCH(req: NextRequest) {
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

    const body = await req.json().catch(() => null);
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "Invalid payment configuration update payload.",
        400
      );
    }

    await dbConnect();
    let doc = await PaymentConfigVersion.findOne({ enabled: true }).sort({
      versionNumber: -1,
    });
    if (!doc) {
      doc = await PaymentConfigVersion.findOne().sort({ versionNumber: -1 });
    }

    if (!doc) {
      doc = await PaymentConfigVersion.create({
        versionNumber: 1,
        payeeLabel:
          (parsed.data.payeeLabel || parsed.data.merchantLabel || "").trim() ||
          "Bhargav Tech Solutions",
        upiHandleOrAccountLabel:
          (parsed.data.upiHandleOrAccountLabel || parsed.data.upiId || "").trim() ||
          "bhargavtech@upi",
        instructionsEn:
          parsed.data.instructionsEn ||
          "Scan the UPI QR code and include your request reference.",
        instructionsTe: parsed.data.instructionsTe || "",
        qrAssetId: null,
        qrEnabled: parsed.data.qrEnabled ?? true,
        requireAcceptedQuotation: parsed.data.requireAcceptedQuotation ?? false,
        qrUpdatedAt: null,
        isPlaceholderTestConfig: parsed.data.isPlaceholderTestConfig ?? false,
        enabled: parsed.data.enabled ?? true,
        configuredBy: new Types.ObjectId(admin.userId),
      });
    } else {
      const nextPayee = (
        parsed.data.payeeLabel ?? parsed.data.merchantLabel
      )?.trim();
      if (nextPayee) doc.payeeLabel = nextPayee;

      const nextUpi = (
        parsed.data.upiHandleOrAccountLabel ?? parsed.data.upiId
      )?.trim();
      if (nextUpi) doc.upiHandleOrAccountLabel = nextUpi;

      if (parsed.data.instructionsEn !== undefined) {
        doc.instructionsEn = parsed.data.instructionsEn;
      }
      if (parsed.data.instructionsTe !== undefined) {
        doc.instructionsTe = parsed.data.instructionsTe;
      }
      if (parsed.data.qrEnabled !== undefined) {
        doc.qrEnabled = parsed.data.qrEnabled;
      }
      if (parsed.data.requireAcceptedQuotation !== undefined) {
        doc.requireAcceptedQuotation = parsed.data.requireAcceptedQuotation;
      }
      if (parsed.data.isPlaceholderTestConfig !== undefined) {
        doc.isPlaceholderTestConfig = parsed.data.isPlaceholderTestConfig;
      }
      if (parsed.data.enabled !== undefined) {
        if (parsed.data.enabled) {
          await PaymentConfigVersion.updateMany(
            { _id: { $ne: doc._id }, enabled: true },
            { $set: { enabled: false } }
          );
        }
        doc.enabled = parsed.data.enabled;
      }
      doc.configuredBy = new Types.ObjectId(admin.userId);
      await doc.save();
    }

    await recordActivityEvent({
      actorId: admin.userId,
      actorRole: "admin",
      entityType: "PaymentConfigVersion",
      entityId: String(doc._id),
      action: "PAYMENT_CONFIG_UPDATED",
      metadata: {
        versionNumber: doc.versionNumber,
        qrEnabled: doc.qrEnabled,
        requireAcceptedQuotation: doc.requireAcceptedQuotation,
      },
    });

    return apiOk({ config: serializePaymentConfig(doc) });
  } catch (err) {
    console.error("PATCH /api/admin/onboarding/payment-config error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to update payment config.", 500);
  }
}
