import { NextRequest } from "next/server";
import { Types } from "mongoose";
import { z } from "zod";
import dbConnect from "@/lib/mongodb";
import {
  BusinessCategory,
  BusinessType,
  QuestionnaireVersion,
} from "@/models/onboarding/taxonomy";
import { getAdminSession } from "@/lib/onboarding/auth";
import { computeSnapshotChecksum } from "@/lib/onboarding/codes";
import { apiFail, apiOk, recordActivityEvent } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";
import {
  INITIAL_DRAFT_TAXONOMY,
  SAMPLE_DRAFT_QUESTIONNAIRES,
} from "@/lib/onboarding/seed-draft-taxonomy";

const localizedSchema = z.object({
  en: z.string().trim().min(1, "English label is required.").max(500),
  te: z.string().trim().max(500).optional().default(""),
});

const optionalLocalizedSchema = z.object({
  en: z.string().trim().max(500).optional().default(""),
  te: z.string().trim().max(500).optional().default(""),
});

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function formatTaxonomyZodError(error: z.ZodError): string {
  const details = error.issues.map((issue) => {
    const field = issue.path.length > 0 ? issue.path.join(".") : "payload";
    return `${field}: ${issue.message}`;
  });
  return details.length > 0
    ? `Invalid taxonomy payload — ${details.join("; ")}`
    : "Invalid taxonomy payload.";
}

const adminTaxonomyActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("upsert_category"),
    id: z.string().optional(),
    key: z
      .string()
      .trim()
      .toLowerCase()
      .regex(slugRegex, "Slug must contain only lowercase letters, numbers, and single hyphens."),
    name: localizedSchema,
    description: optionalLocalizedSchema.optional().default({ en: "", te: "" }),
    icon: z.string().trim().max(60).optional().default("Briefcase"),
    sortOrder: z.number().int().optional().default(0),
    isOther: z.boolean().optional().default(false),
  }),
  z.object({
    action: z.literal("set_category_status"),
    id: z.string().min(1, "Category ID is required."),
    status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  }),
  z.object({
    action: z.literal("upsert_type"),
    id: z.string().optional(),
    categoryId: z.string().min(1, "Parent category is required."),
    key: z
      .string()
      .trim()
      .toLowerCase()
      .regex(slugRegex, "Slug must contain only lowercase letters, numbers, and single hyphens."),
    name: localizedSchema,
    description: optionalLocalizedSchema.optional().default({ en: "", te: "" }),
    sortOrder: z.number().int().optional().default(0),
    isOther: z.boolean().optional().default(false),
    requiresCustomDetails: z.boolean().optional().default(false),
    defaultTemplateKey: z
      .enum(["COMPACT_PROPOSAL", "DETAILED_PHASED_PROPOSAL"])
      .optional()
      .default("COMPACT_PROPOSAL"),
  }),
  z.object({
    action: z.literal("set_type_status"),
    id: z.string().min(1, "Business type ID is required."),
    status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  }),
  z.object({
    action: z.literal("seed_draft_taxonomy"),
  }),
]);

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Admin access required.", 401);
    }

    await dbConnect();
    const [categories, types] = await Promise.all([
      BusinessCategory.find().sort({ sortOrder: 1, key: 1 }).lean(),
      BusinessType.find().sort({ sortOrder: 1, key: 1 }).lean(),
    ]);

    return apiOk({ categories, types });
  } catch (err) {
    console.error("GET /api/admin/onboarding/taxonomy error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to load taxonomy.", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Admin access required.", 401);
    }

    const body = await req.json().catch(() => null);
    const parsed = adminTaxonomyActionSchema.safeParse(body);
    if (!parsed.success) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        formatTaxonomyZodError(parsed.error),
        400
      );
    }

    await dbConnect();
    const adminObjId = new Types.ObjectId(admin.userId);
    const payload = parsed.data;

    if (payload.action === "upsert_category") {
      const cat = payload.id && Types.ObjectId.isValid(payload.id)
        ? await BusinessCategory.findByIdAndUpdate(
            payload.id,
            {
              $set: {
                key: payload.key,
                name: payload.name,
                description: payload.description,
                icon: payload.icon,
                sortOrder: payload.sortOrder,
                isOther: payload.isOther,
              },
            },
            { returnDocument: "after" }
          )
        : await BusinessCategory.create({
            key: payload.key,
            name: payload.name,
            description: payload.description,
            icon: payload.icon,
            sortOrder: payload.sortOrder,
            isOther: payload.isOther,
            status: "DRAFT",
            createdBy: adminObjId,
          });

      if (!cat) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Category not found.", 404);
      }

      await recordActivityEvent({
        actorId: admin.userId,
        actorRole: "admin",
        entityType: "BusinessCategory",
        entityId: String(cat._id),
        action: payload.id ? "CATEGORY_UPDATED" : "CATEGORY_CREATED",
      });

      return apiOk({ category: cat }, payload.id ? 200 : 201);
    }

    if (payload.action === "set_category_status") {
      if (!Types.ObjectId.isValid(payload.id)) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Category not found.", 404);
      }
      const existing = await BusinessCategory.findById(payload.id);
      if (!existing) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Category not found.", 404);
      }
      const prev = existing.status;
      existing.status = payload.status;
      if (payload.status === "PUBLISHED") {
        existing.publishedVersion = (existing.publishedVersion || 0) + 1;
        existing.publishedAt = new Date();
        existing.publishedBy = adminObjId;
      }
      await existing.save();

      await recordActivityEvent({
        actorId: admin.userId,
        actorRole: "admin",
        entityType: "BusinessCategory",
        entityId: String(existing._id),
        action: "CATEGORY_STATUS_CHANGED",
        fromState: prev,
        toState: payload.status,
      });

      return apiOk({ category: existing });
    }

    if (payload.action === "upsert_type") {
      if (!Types.ObjectId.isValid(payload.categoryId)) {
        return apiFail(ONBOARDING_ERROR_CODES.VALIDATION_ERROR, "Invalid categoryId.", 400);
      }
      const parent = await BusinessCategory.findById(payload.categoryId).lean();
      if (!parent) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Parent category not found.", 404);
      }

      const bType = payload.id && Types.ObjectId.isValid(payload.id)
        ? await BusinessType.findByIdAndUpdate(
            payload.id,
            {
              $set: {
                categoryId: new Types.ObjectId(payload.categoryId),
                key: payload.key,
                name: payload.name,
                description: payload.description,
                sortOrder: payload.sortOrder,
                isOther: payload.isOther,
                requiresCustomDetails: payload.requiresCustomDetails,
                defaultTemplateKey: payload.defaultTemplateKey,
              },
            },
            { returnDocument: "after" }
          )
        : await BusinessType.create({
            categoryId: new Types.ObjectId(payload.categoryId),
            key: payload.key,
            name: payload.name,
            description: payload.description,
            sortOrder: payload.sortOrder,
            isOther: payload.isOther,
            requiresCustomDetails: payload.requiresCustomDetails,
            defaultTemplateKey: payload.defaultTemplateKey,
            status: "DRAFT",
            createdBy: adminObjId,
          });

      if (!bType) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Business type not found.", 404);
      }

      await recordActivityEvent({
        actorId: admin.userId,
        actorRole: "admin",
        entityType: "BusinessType",
        entityId: String(bType._id),
        action: payload.id ? "BUSINESS_TYPE_UPDATED" : "BUSINESS_TYPE_CREATED",
      });

      return apiOk({ type: bType }, payload.id ? 200 : 201);
    }

    if (payload.action === "set_type_status") {
      if (!Types.ObjectId.isValid(payload.id)) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Business type not found.", 404);
      }
      const existing = await BusinessType.findById(payload.id);
      if (!existing) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Business type not found.", 404);
      }
      const prev = existing.status;
      existing.status = payload.status;
      if (payload.status === "PUBLISHED") {
        existing.publishedVersion = (existing.publishedVersion || 0) + 1;
        existing.publishedAt = new Date();
        existing.publishedBy = adminObjId;
      }
      await existing.save();

      await recordActivityEvent({
        actorId: admin.userId,
        actorRole: "admin",
        entityType: "BusinessType",
        entityId: String(existing._id),
        action: "BUSINESS_TYPE_STATUS_CHANGED",
        fromState: prev,
        toState: payload.status,
      });

      return apiOk({ type: existing });
    }

    // seed_draft_taxonomy: idempotent creation of DRAFT categories, types, and sample questionnaires
    let createdCategories = 0;
    let createdTypes = 0;
    let createdQuestionnaires = 0;

    for (const catDef of INITIAL_DRAFT_TAXONOMY) {
      let cat = await BusinessCategory.findOne({ key: catDef.key });
      if (!cat) {
        cat = await BusinessCategory.create({
          key: catDef.key,
          name: catDef.name,
          description: catDef.description,
          icon: catDef.icon,
          sortOrder: catDef.sortOrder,
          isOther: Boolean(catDef.isOther),
          status: "DRAFT",
          createdBy: adminObjId,
        });
        createdCategories++;
      }

      for (let i = 0; i < catDef.types.length; i++) {
        const tDef = catDef.types[i];
        let bType = await BusinessType.findOne({ key: tDef.key });
        if (!bType) {
          bType = await BusinessType.create({
            categoryId: cat._id,
            key: tDef.key,
            name: tDef.name,
            description: tDef.description,
            sortOrder: i + 1,
            isOther: Boolean(tDef.isOther),
            requiresCustomDetails: Boolean(tDef.requiresCustomDetails),
            defaultTemplateKey: tDef.defaultTemplateKey,
            status: "DRAFT",
            createdBy: adminObjId,
          });
          createdTypes++;
        }

        const sampleQ = SAMPLE_DRAFT_QUESTIONNAIRES[tDef.key];
        if (sampleQ) {
          const existsQ = await QuestionnaireVersion.exists({
            scope: "BUSINESS_TYPE",
            businessTypeId: bType._id,
          });
          if (!existsQ) {
            await QuestionnaireVersion.create({
              scope: "BUSINESS_TYPE",
              businessTypeId: bType._id,
              versionNumber: 1,
              status: "DRAFT",
              sections: sampleQ.sections,
              questions: sampleQ.questions,
              checksum: computeSnapshotChecksum(sampleQ),
              createdBy: adminObjId,
            });
            createdQuestionnaires++;
          }
        }
      }
    }

    return apiOk({
      seeded: true,
      createdCategories,
      createdTypes,
      createdQuestionnaires,
    });
  } catch (err) {
    const mongoErr = err as {
      name?: string;
      code?: number;
      keyValue?: Record<string, unknown>;
      errors?: Record<string, { message?: string }>;
    };
    if (mongoErr?.code === 11000) {
      const dupField = mongoErr.keyValue ? Object.keys(mongoErr.keyValue)[0] : "key";
      const dupVal = dupField && mongoErr.keyValue ? String(mongoErr.keyValue[dupField]) : "";
      return apiFail(
        ONBOARDING_ERROR_CODES.CONFLICT,
        dupVal
          ? `A record with ${dupField} '${dupVal}' already exists.`
          : `Duplicate value for field '${dupField}'.`,
        409
      );
    }
    if (mongoErr?.name === "ValidationError" && mongoErr.errors) {
      const fields = Object.entries(mongoErr.errors)
        .map(([path, detail]) => `${path}: ${detail?.message || "Invalid value"}`)
        .join("; ");
      console.error("POST /api/admin/onboarding/taxonomy validation error:", {
        name: mongoErr.name,
        fields: Object.keys(mongoErr.errors),
      });
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        `Validation failed — ${fields}`,
        400
      );
    }
    console.error("POST /api/admin/onboarding/taxonomy error:", {
      name: mongoErr?.name || "Error",
      code: mongoErr?.code,
      message: err instanceof Error ? err.message : "Unknown error",
    });
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to save taxonomy change.",
      500
    );
  }
}
