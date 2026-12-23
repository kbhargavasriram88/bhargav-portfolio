import { NextRequest } from "next/server";
import { Types } from "mongoose";
import { z } from "zod";
import dbConnect from "@/lib/mongodb";
import {
  BusinessType,
  QuestionnaireVersion,
  type QuestionnaireQuestion,
  type QuestionnaireSection,
} from "@/models/onboarding/taxonomy";
import { getAdminSession } from "@/lib/onboarding/auth";
import { computeSnapshotChecksum } from "@/lib/onboarding/codes";
import { validateQuestionnaireGraph } from "@/lib/onboarding/rule-engine";
import { apiFail, apiOk, recordActivityEvent } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("save_draft"),
    id: z.string().optional(),
    scope: z.enum(["GLOBAL", "BUSINESS_TYPE"]),
    businessTypeId: z.string().nullable().optional(),
    sections: z.array(z.record(z.string(), z.unknown())),
    questions: z.array(z.record(z.string(), z.unknown())),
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

export async function GET(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Admin access required.", 401);
    }

    await dbConnect();
    const businessTypeId = req.nextUrl.searchParams.get("businessTypeId");
    const filter: Record<string, unknown> = {};
    if (businessTypeId && Types.ObjectId.isValid(businessTypeId)) {
      filter.businessTypeId = new Types.ObjectId(businessTypeId);
    }

    const versions = await QuestionnaireVersion.find(filter)
      .sort({ scope: 1, businessTypeId: 1, versionNumber: -1 })
      .lean();

    return apiOk({ versions });
  } catch (err) {
    console.error("GET /api/admin/onboarding/questionnaires error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to load questionnaire versions.",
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
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "Invalid questionnaire payload.",
        400
      );
    }

    await dbConnect();
    const adminObjId = new Types.ObjectId(admin.userId);
    const payload = parsed.data;

    if (payload.action === "save_draft") {
      const sections = payload.sections as unknown as QuestionnaireSection[];
      const questions = payload.questions as unknown as QuestionnaireQuestion[];

      const graphCheck = validateQuestionnaireGraph(sections, questions);
      if (!graphCheck.valid) {
        return apiFail(
          ONBOARDING_ERROR_CODES.INVALID_RULE,
          graphCheck.errors.map((e) => e.message).join("; "),
          400
        );
      }

      const btObjId =
        payload.scope === "BUSINESS_TYPE" &&
        payload.businessTypeId &&
        Types.ObjectId.isValid(payload.businessTypeId)
          ? new Types.ObjectId(payload.businessTypeId)
          : null;

      if (payload.scope === "BUSINESS_TYPE" && !btObjId) {
        return apiFail(
          ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
          "Valid businessTypeId is required for BUSINESS_TYPE questionnaire.",
          400
        );
      }

      const checksum = computeSnapshotChecksum({ sections, questions });

      // If updating an existing DRAFT, update in place; if existing is PUBLISHED, create a new version!
      if (payload.id && Types.ObjectId.isValid(payload.id)) {
        const existing = await QuestionnaireVersion.findById(payload.id);
        if (existing && existing.status === "DRAFT") {
          existing.sections = sections;
          existing.questions = questions;
          existing.checksum = checksum;
          await existing.save();
          return apiOk({ version: existing, topologicalOrder: graphCheck.topologicalOrder });
        }
      }

      const latest = await QuestionnaireVersion.findOne({
        scope: payload.scope,
        businessTypeId: btObjId,
      })
        .sort({ versionNumber: -1 })
        .lean();

      const nextVersion = (latest?.versionNumber || 0) + 1;
      const created = await QuestionnaireVersion.create({
        scope: payload.scope,
        businessTypeId: btObjId,
        versionNumber: nextVersion,
        status: "DRAFT",
        sections,
        questions,
        checksum,
        createdBy: adminObjId,
      });

      await recordActivityEvent({
        actorId: admin.userId,
        actorRole: "admin",
        entityType: "QuestionnaireVersion",
        entityId: String(created._id),
        action: "QUESTIONNAIRE_DRAFT_CREATED",
        toState: "DRAFT",
        metadata: { versionNumber: nextVersion },
      });

      return apiOk(
        { version: created, topologicalOrder: graphCheck.topologicalOrder },
        201
      );
    }

    if (payload.action === "publish") {
      if (!Types.ObjectId.isValid(payload.id)) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Questionnaire version not found.", 404);
      }
      const version = await QuestionnaireVersion.findById(payload.id);
      if (!version) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Questionnaire version not found.", 404);
      }

      const graphCheck = validateQuestionnaireGraph(
        version.sections || [],
        version.questions || []
      );
      if (!graphCheck.valid) {
        return apiFail(
          ONBOARDING_ERROR_CODES.INVALID_RULE,
          `Cannot publish invalid questionnaire: ${graphCheck.errors.map((e) => e.message).join("; ")}`,
          400
        );
      }

      const prevState = version.status;
      version.status = "PUBLISHED";
      version.publishedAt = new Date();
      version.publishedBy = adminObjId;
      await version.save();

      if (version.scope === "BUSINESS_TYPE" && version.businessTypeId) {
        await BusinessType.findByIdAndUpdate(version.businessTypeId, {
          $set: { activeQuestionnaireVersionId: version._id },
        });
      }

      await recordActivityEvent({
        actorId: admin.userId,
        actorRole: "admin",
        entityType: "QuestionnaireVersion",
        entityId: String(version._id),
        action: "QUESTIONNAIRE_PUBLISHED",
        fromState: prevState,
        toState: "PUBLISHED",
        metadata: { versionNumber: version.versionNumber },
      });

      return apiOk({ version });
    }

    // archive
    if (!Types.ObjectId.isValid(payload.id)) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Questionnaire version not found.", 404);
    }
    const archived = await QuestionnaireVersion.findByIdAndUpdate(
      payload.id,
      { $set: { status: "ARCHIVED" } },
      { returnDocument: "after" }
    );
    if (!archived) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Questionnaire version not found.", 404);
    }
    return apiOk({ version: archived });
  } catch (err) {
    console.error("POST /api/admin/onboarding/questionnaires error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to save questionnaire version.",
      500
    );
  }
}
