import { NextRequest } from "next/server";
import { Types } from "mongoose";
import { z } from "zod";
import dbConnect from "@/lib/mongodb";
import {
  DOCUMENT_TEMPLATE_KEYS,
  DocumentTemplateVersion,
} from "@/models/onboarding/documents";
import { getAdminSession } from "@/lib/onboarding/auth";
import {
  ALLOWED_DOCUMENT_PLACEHOLDERS,
  ALLOWED_PLACEHOLDER_SET,
  DEFAULT_DRAFT_TEMPLATES,
  extractPlaceholders,
} from "@/lib/onboarding/document-service";
import { computeSnapshotChecksum } from "@/lib/onboarding/codes";
import { apiFail, apiOk, recordActivityEvent } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

const localizedSchema = z.object({
  en: z.string().trim().min(1).max(4000),
  te: z.string().trim().max(4000).optional().default(""),
});

const templateActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("seed_default_templates"),
  }),
  z.object({
    action: z.literal("save_draft"),
    templateKey: z.enum(DOCUMENT_TEMPLATE_KEYS),
    name: localizedSchema,
    description: localizedSchema.optional().default({ en: "", te: "" }),
    policyVersion: z.string().trim().min(1).max(60).optional().default("draft-policy-v1"),
    requireSignature: z.boolean().optional().default(true),
    isPlaceholderTerms: z.boolean().optional().default(true),
    blocks: z.array(
      z.object({
        key: z.string().trim().min(1).max(80),
        order: z.number().int().min(1),
        title: localizedSchema,
        body: localizedSchema,
        includeWhen: z
          .enum(["ALWAYS", "HAS_RECURRING", "HAS_DISCOUNT", "HAS_PHASES"])
          .optional()
          .default("ALWAYS"),
      })
    ),
  }),
  z.object({
    action: z.literal("publish"),
    id: z.string(),
  }),
  z.object({
    action: z.literal("archive"),
    id: z.string(),
  }),
]);

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Admin access required.", 401);
    }

    await dbConnect();
    const templates = await DocumentTemplateVersion.find()
      .sort({ templateKey: 1, versionNumber: -1 })
      .lean();

    return apiOk({
      templates,
      allowedPlaceholders: ALLOWED_DOCUMENT_PLACEHOLDERS,
    });
  } catch (err) {
    console.error("GET /api/admin/onboarding/document-templates error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to load document templates.",
      500
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Admin access required.", 401);
    }

    const body = await req.json().catch(() => null);
    const parsed = templateActionSchema.safeParse(body);
    if (!parsed.success) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "Invalid document template payload.",
        400
      );
    }

    await dbConnect();
    const adminObjId = new Types.ObjectId(admin.userId);
    const payload = parsed.data;

    if (payload.action === "seed_default_templates") {
      let created = 0;
      for (const [key, def] of Object.entries(DEFAULT_DRAFT_TEMPLATES)) {
        const exists = await DocumentTemplateVersion.exists({ templateKey: key });
        if (!exists) {
          await DocumentTemplateVersion.create({
            templateKey: key,
            versionNumber: 1,
            name: def.name,
            description: def.description,
            policyVersion: "draft-policy-v1",
            blocks: def.blocks,
            allowedPlaceholders: [...ALLOWED_DOCUMENT_PLACEHOLDERS],
            requireSignature: true,
            isPlaceholderTerms: true,
            status: "DRAFT",
            checksum: computeSnapshotChecksum(def),
            createdBy: adminObjId,
          });
          created++;
        }
      }
      return apiOk({ seeded: true, created });
    }

    if (payload.action === "save_draft") {
      // Strictly reject any disallowed placeholders in template blocks
      for (const b of payload.blocks) {
        const tokens = [
          ...extractPlaceholders(b.title.en),
          ...extractPlaceholders(b.title.te),
          ...extractPlaceholders(b.body.en),
          ...extractPlaceholders(b.body.te),
        ];
        const bad = tokens.filter((t) => !ALLOWED_PLACEHOLDER_SET.has(t));
        if (bad.length > 0) {
          return apiFail(
            ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
            `Disallowed placeholder(s) in block '${b.key}': ${bad.join(", ")}`,
            400
          );
        }
      }

      const latest = await DocumentTemplateVersion.findOne({
        templateKey: payload.templateKey,
      })
        .sort({ versionNumber: -1 })
        .lean();
      const nextVersion = (latest?.versionNumber || 0) + 1;

      const created = await DocumentTemplateVersion.create({
        templateKey: payload.templateKey,
        versionNumber: nextVersion,
        name: payload.name,
        description: payload.description,
        policyVersion: payload.policyVersion,
        blocks: payload.blocks,
        allowedPlaceholders: [...ALLOWED_DOCUMENT_PLACEHOLDERS],
        requireSignature: payload.requireSignature,
        isPlaceholderTerms: payload.isPlaceholderTerms,
        status: "DRAFT",
        checksum: computeSnapshotChecksum({
          templateKey: payload.templateKey,
          blocks: payload.blocks,
          policyVersion: payload.policyVersion,
        }),
        createdBy: adminObjId,
      });

      await recordActivityEvent({
        actorId: admin.userId,
        actorRole: "admin",
        entityType: "DocumentTemplateVersion",
        entityId: String(created._id),
        action: "TEMPLATE_DRAFT_CREATED",
        toState: "DRAFT",
        metadata: { templateKey: payload.templateKey, versionNumber: nextVersion },
      });

      return apiOk({ template: created }, 201);
    }

    if (!Types.ObjectId.isValid(payload.id)) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Template not found.", 404);
    }

    const existing = await DocumentTemplateVersion.findById(payload.id);
    if (!existing) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Template not found.", 404);
    }

    if (payload.action === "publish") {
      const prev = existing.status;
      existing.status = "PUBLISHED";
      existing.publishedAt = new Date();
      existing.publishedBy = adminObjId;
      await existing.save();

      await recordActivityEvent({
        actorId: admin.userId,
        actorRole: "admin",
        entityType: "DocumentTemplateVersion",
        entityId: String(existing._id),
        action: "TEMPLATE_PUBLISHED",
        fromState: prev,
        toState: "PUBLISHED",
      });

      return apiOk({ template: existing });
    }

    existing.status = "ARCHIVED";
    await existing.save();
    return apiOk({ template: existing });
  } catch (err) {
    console.error("POST /api/admin/onboarding/document-templates error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to save document template.",
      500
    );
  }
}
