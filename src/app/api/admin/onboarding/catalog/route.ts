import { NextRequest } from "next/server";
import { Error as MongooseError, mongo, Types } from "mongoose";
import { z } from "zod";
import dbConnect from "@/lib/mongodb";
import {
  CatalogFeature,
  CatalogVersion,
  InfrastructurePackage,
  FEATURE_CATEGORIES,
  BILLING_GROUPS,
} from "@/models/onboarding/commercial";
import { getAdminSession } from "@/lib/onboarding/auth";
import { computeSnapshotChecksum } from "@/lib/onboarding/codes";
import { apiFail, apiOk, recordActivityEvent } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";
import { INITIAL_DRAFT_CATALOG } from "@/lib/onboarding/seed-draft-catalog";

const localizedSchema = z.object({
  en: z.string().trim().min(1, "Enter an English name.").max(500, "Use 500 characters or fewer."),
  te: z.string().trim().max(500, "Use 500 characters or fewer.").default(""),
});

const optionalLocalizedSchema = localizedSchema.extend({ en: localizedSchema.shape.te });
const keySchema = z.string().trim().toLowerCase().regex(
  /^[a-z0-9]+(?:[_-][a-z0-9]+)*$/,
  "Use letters and numbers separated by single underscores or hyphens."
);
const editIdSchema = z.string().refine((id) => Types.ObjectId.isValid(id), "Invalid record ID.");

const catalogActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("upsert_feature"),
    id: editIdSchema.optional(),
    key: keySchema,
    category: z.enum(FEATURE_CATEGORIES),
    billingGroup: z.enum(BILLING_GROUPS).optional(),
    name: localizedSchema,
    description: optionalLocalizedSchema.optional(),
    scopeDescription: optionalLocalizedSchema.optional(),
    applicableBusinessTypeKeys: z.array(z.string()).optional(),
    isBase: z.boolean().optional(),
    isRequired: z.boolean().optional(),
    isRecommended: z.boolean().optional(),
    isDefaultSelected: z.boolean().optional(),
    quantityConfig: z
      .object({
        enabled: z.boolean(),
        min: z.number().int().min(1),
        max: z.number().int().min(1),
        defaultQty: z.number().int().min(1),
      })
      .optional(),
    tiers: z
      .array(
        z.object({
          key: z.string().trim().min(1).max(60),
          label: localizedSchema,
          description: localizedSchema.optional(),
        })
      )
      .optional(),
    dependencyKeys: z.array(keySchema).optional(),
    conflictKeys: z.array(z.string()).optional(),
    sortOrder: z.number().int().optional(),
  }),
  z.object({
    action: z.literal("set_feature_status"),
    id: z.string(),
    status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  }),
  z.object({
    action: z.literal("publish_catalog_snapshot"),
  }),
  z.object({
    action: z.literal("seed_draft_catalog"),
  }),
  z.object({
    action: z.literal("upsert_infra_package"),
    id: editIdSchema.optional(),
    key: keySchema,
    kind: z.enum(["DOMAIN", "HOSTING", "MAINTENANCE", "BUNDLE"]),
    name: localizedSchema,
    description: optionalLocalizedSchema.optional(),
    period: z.enum(["ONE_TIME", "MONTHLY", "ANNUAL"]).default("ANNUAL"),
    amountPaise: z.number().int().min(0),
    includedScope: z.array(z.string()).optional().default([]),
    status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional().default("DRAFT"),
    sortOrder: z.number().int().optional().default(0),
  }),
]);

function invalidFields(fieldErrors: Record<string, string>) {
  return apiFail(ONBOARDING_ERROR_CODES.VALIDATION_ERROR, "Check the catalog fields and try again.", 400, fieldErrors);
}

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Admin access required.", 401);
    }

    await dbConnect();
    const [features, latestSnapshot, infraPackages] = await Promise.all([
      CatalogFeature.find().sort({ category: 1, sortOrder: 1, key: 1 }).lean(),
      CatalogVersion.findOne().sort({ versionNumber: -1 }).lean(),
      InfrastructurePackage.find().sort({ sortOrder: 1, key: 1 }).lean(),
    ]);

    return apiOk({ features, latestSnapshot, infraPackages });
  } catch (err) {
    console.error("GET /api/admin/onboarding/catalog error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to load catalog.", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Admin access required.", 401);
    }

    const body = await req.json().catch(() => null);
    const parsed = catalogActionSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        fieldErrors[issue.path.join(".") || "form"] ??= issue.message;
      }
      return invalidFields(fieldErrors);
    }

    await dbConnect();
    const adminObjId = new Types.ObjectId(admin.userId);
    const payload = parsed.data;

    if (payload.action === "upsert_feature") {
      if (payload.dependencyKeys?.includes(payload.key)) {
        const message = "A feature cannot depend on itself.";
        return apiFail(
          ONBOARDING_ERROR_CODES.CYCLIC_DEPENDENCY,
          message,
          400,
          { dependencyKeys: message }
        );
      }
      if (payload.conflictKeys?.includes(payload.key)) {
        const message = "A feature cannot conflict with itself.";
        return apiFail(
          ONBOARDING_ERROR_CODES.CONFLICTING_FEATURES,
          message,
          400,
          { conflictKeys: message }
        );
      }

      const { action, id, ...fields } = payload;
      if (fields.dependencyKeys?.length) {
        const catalog: { _id: Types.ObjectId; key: string; dependencyKeys?: string[] }[] =
          await CatalogFeature.find().select("key dependencyKeys").lean();
        const dependencies = new Map(catalog.filter((item) => String(item._id) !== id)
          .map((item) => [item.key, item.dependencyKeys || []]));
        const visited = new Set<string>();
        const pending = [...fields.dependencyKeys];
        while (pending.length) {
          const key = pending.pop()!;
          if (key === fields.key) {
            const message = `These dependencies create a cycle involving '${fields.key}'.`;
            return apiFail(ONBOARDING_ERROR_CODES.CYCLIC_DEPENDENCY, message, 400, { dependencyKeys: message });
          }
          if (visited.has(key)) continue;
          const next = dependencies.get(key);
          if (!next) return invalidFields({ dependencyKeys: `Feature '${key}' does not exist.` });
          visited.add(key);
          pending.push(...next);
        }
      }

      const feature = id
        ? await CatalogFeature.findByIdAndUpdate(id, { $set: fields }, { returnDocument: "after", runValidators: true })
        : await CatalogFeature.create({ ...fields, status: "DRAFT", createdBy: adminObjId });
      if (!feature) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Feature not found.", 404);
      }

      await recordActivityEvent({
        actorId: admin.userId,
        actorRole: "admin",
        entityType: "CatalogFeature",
        entityId: String(feature._id),
        action: id ? "FEATURE_UPDATED" : "FEATURE_CREATED",
      });

      return apiOk({ feature }, id ? 200 : 201);
    }

    if (payload.action === "set_feature_status") {
      if (!Types.ObjectId.isValid(payload.id)) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Feature not found.", 404);
      }
      const feature = await CatalogFeature.findById(payload.id);
      if (!feature) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Feature not found.", 404);
      }
      const prev = feature.status;
      feature.status = payload.status;
      if (payload.status === "PUBLISHED") {
        feature.publishedVersion = (feature.publishedVersion || 0) + 1;
        feature.publishedAt = new Date();
        feature.publishedBy = adminObjId;
      }
      await feature.save();

      await recordActivityEvent({
        actorId: admin.userId,
        actorRole: "admin",
        entityType: "CatalogFeature",
        entityId: String(feature._id),
        action: "FEATURE_STATUS_CHANGED",
        fromState: prev,
        toState: payload.status,
      });

      return apiOk({ feature });
    }

    if (payload.action === "publish_catalog_snapshot") {
      const publishedFeatures = await CatalogFeature.find({ status: "PUBLISHED" })
        .sort({ category: 1, sortOrder: 1, key: 1 })
        .lean();

      const latest = await CatalogVersion.findOne()
        .sort({ versionNumber: -1 })
        .lean();
      const nextVersion = (latest?.versionNumber || 0) + 1;

      const snapshot = await CatalogVersion.create({
        versionNumber: nextVersion,
        features: publishedFeatures,
        checksum: computeSnapshotChecksum(publishedFeatures),
        publishedAt: new Date(),
        publishedBy: adminObjId,
      });

      await recordActivityEvent({
        actorId: admin.userId,
        actorRole: "admin",
        entityType: "CatalogVersion",
        entityId: String(snapshot._id),
        action: "CATALOG_SNAPSHOT_PUBLISHED",
        metadata: { versionNumber: nextVersion, featureCount: publishedFeatures.length },
      });

      return apiOk({ snapshot }, 201);
    }

    if (payload.action === "seed_draft_catalog") {
      let created = 0;
      for (const item of INITIAL_DRAFT_CATALOG) {
        const exists = await CatalogFeature.exists({ key: item.key });
        if (!exists) {
          await CatalogFeature.create({
            key: item.key,
            category: item.category,
            billingGroup: item.billingGroup,
            name: item.name,
            description: item.description,
            scopeDescription: item.scopeDescription,
            applicableBusinessTypeKeys: item.applicableBusinessTypeKeys,
            isBase: Boolean(item.isBase),
            isRequired: Boolean(item.isRequired),
            isRecommended: Boolean(item.isRecommended),
            isDefaultSelected: Boolean(item.isDefaultSelected),
            quantityConfig: item.quantityConfig || { enabled: false, min: 1, max: 100, defaultQty: 1 },
            tiers: item.tiers || [],
            dependencyKeys: item.dependencyKeys || [],
            conflictKeys: item.conflictKeys || [],
            sortOrder: item.sortOrder,
            status: "DRAFT",
            createdBy: adminObjId,
          });
          created++;
        }
      }
      await recordActivityEvent({
        actorId: admin.userId,
        actorRole: "admin",
        entityType: "CatalogFeature",
        entityId: "seed_draft_catalog",
        action: "CATALOG_DRAFT_SEEDED",
        metadata: { created },
      });
      return apiOk({ seeded: true, created });
    }

    // upsert_infra_package
    const pkg =
        payload.id
        ? await InfrastructurePackage.findByIdAndUpdate(
            payload.id,
            {
              $set: {
                key: payload.key,
                kind: payload.kind,
                name: payload.name,
                ...(payload.description === undefined ? {} : { description: payload.description }),
                period: payload.period,
                amountPaise: payload.amountPaise,
                includedScope: payload.includedScope,
                status: payload.status,
                sortOrder: payload.sortOrder,
              },
            },
            { returnDocument: "after", runValidators: true }
          )
        : await InfrastructurePackage.create({
            key: payload.key,
            kind: payload.kind,
            name: payload.name,
            description: payload.description,
            period: payload.period,
            amountPaise: payload.amountPaise,
            includedScope: payload.includedScope,
            status: payload.status,
            sortOrder: payload.sortOrder,
          });

    if (!pkg) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Infrastructure package not found.", 404);
    }
    return apiOk({ package: pkg }, payload.id ? 200 : 201);
  } catch (err) {
    if (err instanceof mongo.MongoServerError && err.code === 11000 && err.keyPattern?.key) {
      const message = "This catalog key already exists. Choose a different key.";
      return apiFail(ONBOARDING_ERROR_CODES.CONFLICT, message, 409, { key: message });
    }
    if (err instanceof MongooseError.ValidationError) {
      return invalidFields(Object.fromEntries(
        Object.entries(err.errors).map(([path, issue]) => [path, issue.message])
      ));
    }
    console.error("POST /api/admin/onboarding/catalog error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to save catalog.", 500);
  }
}
