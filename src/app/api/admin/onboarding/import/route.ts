import { NextRequest } from "next/server";
import { Types } from "mongoose";
import dbConnect from "@/lib/mongodb";
import {
  BusinessCategory,
  BusinessType,
  QuestionnaireVersion,
} from "@/models/onboarding/taxonomy";
import {
  CatalogFeature,
  PricingRuleVersion,
} from "@/models/onboarding/commercial";
import { getAdminSession } from "@/lib/onboarding/auth";
import {
  parseBulkOnboardingInput,
  type BulkImportTarget,
} from "@/lib/onboarding/bulk-import";
import { computeSnapshotChecksum } from "@/lib/onboarding/codes";
import { apiFail, apiOk, recordActivityEvent } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

const MAX_IMPORT_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TARGETS = new Set<BulkImportTarget>([
  "taxonomy",
  "questionnaire",
  "catalog",
  "pricing",
]);

/**
 * Admin-only Bulk Data Import endpoint (PDF / CSV / JSON / TXT / MD).
 * Always imports records strictly in DRAFT status; never auto-publishes.
 */
export async function POST(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Admin access required.", 401);
    }

    const contentType = req.headers.get("content-type") || "";
    let target: BulkImportTarget = "questionnaire";
    let businessTypeId: string | null = null;
    let dryRun = true;
    let fileName = "";
    let mimeType = "";
    let rawText = "";
    let pdfBuffer: Buffer | undefined;

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      const t = String(form.get("target") || "questionnaire") as BulkImportTarget;
      if (!ALLOWED_TARGETS.has(t)) {
        return apiFail(ONBOARDING_ERROR_CODES.VALIDATION_ERROR, "Invalid import target.", 400);
      }
      target = t;
      businessTypeId = form.get("businessTypeId") ? String(form.get("businessTypeId")) : null;
      dryRun = String(form.get("dryRun") ?? "true") !== "false";

      const file = form.get("file");
      const pasted = form.get("rawText");
      if (file instanceof File && file.size > 0) {
        if (file.size > MAX_IMPORT_BYTES) {
          return apiFail(
            ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
            "Import file exceeds the 5 MB limit.",
            400
          );
        }
        fileName = file.name;
        mimeType = file.type;
        const arrBuf = await file.arrayBuffer();
        const buf = Buffer.from(arrBuf);
        if (fileName.toLowerCase().endsWith(".pdf") || mimeType === "application/pdf") {
          pdfBuffer = buf;
        } else {
          rawText = buf.toString("utf8");
        }
      } else if (typeof pasted === "string" && pasted.trim()) {
        rawText = pasted;
        fileName = String(form.get("fileName") || "pasted.txt");
      } else {
        return apiFail(
          ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
          "Provide a file (PDF, CSV, JSON, TXT, MD) or paste content to import.",
          400
        );
      }
    } else {
      const body = await req.json().catch(() => null);
      if (!body || !ALLOWED_TARGETS.has(body.target)) {
        return apiFail(ONBOARDING_ERROR_CODES.VALIDATION_ERROR, "Invalid import payload.", 400);
      }
      target = body.target;
      businessTypeId = body.businessTypeId || null;
      dryRun = body.dryRun !== false;
      fileName = body.fileName || "pasted.txt";
      rawText = String(body.rawText || "");
    }

    const parsed = parseBulkOnboardingInput({
      target,
      fileName,
      mimeType,
      rawText,
      pdfBuffer,
    });

    if (dryRun || !parsed.ok) {
      return apiOk({
        dryRun: true,
        parsed,
      });
    }

    await dbConnect();
    const adminObjId = new Types.ObjectId(admin.userId);
    const committed: Record<string, number> = {};

    if (target === "taxonomy" && parsed.taxonomy) {
      let createdCategories = 0;
      let createdTypes = 0;
      const catIdByKey = new Map<string, Types.ObjectId>();

      for (const c of parsed.taxonomy.categories) {
        let existing = await BusinessCategory.findOne({ key: c.key });
        if (!existing) {
          existing = await BusinessCategory.create({
            ...c,
            status: "DRAFT",
            createdBy: adminObjId,
          });
          createdCategories++;
        }
        catIdByKey.set(c.key, existing._id);
      }

      for (const t of parsed.taxonomy.types) {
        let parentId = catIdByKey.get(t.categoryKey);
        if (!parentId) {
          const foundCat = await BusinessCategory.findOne({ key: t.categoryKey }).lean();
          if (foundCat) parentId = foundCat._id;
        }
        if (!parentId) continue;
        const exists = await BusinessType.exists({ key: t.key });
        if (!exists) {
          await BusinessType.create({
            categoryId: parentId,
            key: t.key,
            name: t.name,
            description: t.description,
            sortOrder: t.sortOrder,
            requiresCustomDetails: t.requiresCustomDetails,
            defaultTemplateKey: t.defaultTemplateKey,
            status: "DRAFT",
            createdBy: adminObjId,
          });
          createdTypes++;
        }
      }

      committed.createdCategories = createdCategories;
      committed.createdTypes = createdTypes;
    }

    if (target === "questionnaire" && parsed.questionnaire) {
      const scope =
        businessTypeId && businessTypeId !== "__GLOBAL__" ? "BUSINESS_TYPE" : "GLOBAL";
      const btObjId =
        scope === "BUSINESS_TYPE" && businessTypeId && Types.ObjectId.isValid(businessTypeId)
          ? new Types.ObjectId(businessTypeId)
          : null;

      if (scope === "BUSINESS_TYPE" && !btObjId) {
        return apiFail(
          ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
          "Select a valid Business Type (or Global) to save the imported questionnaire.",
          400
        );
      }

      const latest = await QuestionnaireVersion.findOne({
        scope,
        businessTypeId: btObjId,
      })
        .sort({ versionNumber: -1 })
        .lean();

      const nextVer = (latest?.versionNumber || 0) + 1;
      const created = await QuestionnaireVersion.create({
        scope,
        businessTypeId: btObjId,
        versionNumber: nextVer,
        status: "DRAFT",
        sections: parsed.questionnaire.sections,
        questions: parsed.questionnaire.questions,
        checksum: computeSnapshotChecksum(parsed.questionnaire),
        createdBy: adminObjId,
      });

      committed.createdQuestionnaireVersion = created.versionNumber;
      committed.questionsImported = parsed.questionnaire.questions.length;
    }

    if (target === "catalog" && parsed.catalog) {
      let createdFeatures = 0;
      for (const f of parsed.catalog) {
        const exists = await CatalogFeature.exists({ key: f.key });
        if (!exists) {
          await CatalogFeature.create({
            ...f,
            scopeDescription: { en: "", te: "" },
            applicableBusinessTypeKeys: [],
            status: "DRAFT",
            createdBy: adminObjId,
          });
          createdFeatures++;
        }
      }
      committed.createdFeatures = createdFeatures;
    }

    if (target === "pricing" && parsed.pricing) {
      let createdRules = 0;
      for (const r of parsed.pricing) {
        const latest = await PricingRuleVersion.findOne({
          featureKey: r.featureKey,
          scope: r.scope,
          businessTypeKey: r.businessTypeKey,
          tierKey: r.tierKey,
        })
          .sort({ versionNumber: -1 })
          .lean();
        await PricingRuleVersion.create({
          ...r,
          currency: "INR",
          effectiveFrom: new Date(),
          effectiveTo: null,
          versionNumber: (latest?.versionNumber || 0) + 1,
          status: "DRAFT",
          createdBy: adminObjId,
        });
        createdRules++;
      }
      committed.createdDraftPricingRules = createdRules;
    }

    await recordActivityEvent({
      actorId: admin.userId,
      actorRole: "admin",
      entityType: "BulkImport",
      entityId: target,
      action: "BULK_IMPORT_COMMITTED",
      metadata: { target, fileName, sourceFormat: parsed.sourceFormat, committed },
    });

    return apiOk({ dryRun: false, parsed, committed }, 201);
  } catch (err) {
    console.error("POST /api/admin/onboarding/import error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Bulk import failed.", 500);
  }
}
