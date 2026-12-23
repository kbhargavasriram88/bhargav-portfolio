import { NextRequest } from "next/server";
import { Types } from "mongoose";
import dbConnect from "@/lib/mongodb";
import {
  BusinessCategory,
  BusinessType,
  QuestionnaireVersion,
} from "@/models/onboarding/taxonomy";
import { apiFail, apiOk } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

/**
 * Public endpoint: returns ONLY the published questionnaire schema for a published BusinessType
 * (plus any published GLOBAL questionnaire version).
 */
export async function GET(req: NextRequest) {
  try {
    const typeId = req.nextUrl.searchParams.get("typeId")?.trim();
    if (!typeId || !Types.ObjectId.isValid(typeId)) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "A valid published business typeId is required.",
        400
      );
    }

    await dbConnect();

    const businessType = await BusinessType.findOne({
      _id: typeId,
      status: "PUBLISHED",
    }).lean();

    if (!businessType) {
      return apiFail(
        ONBOARDING_ERROR_CODES.NOT_FOUND,
        "Published business type not found.",
        404
      );
    }

    const parentCategory = await BusinessCategory.findOne({
      _id: businessType.categoryId,
      status: "PUBLISHED",
    }).lean();

    if (!parentCategory) {
      return apiFail(
        ONBOARDING_ERROR_CODES.NOT_FOUND,
        "Parent business category is not published.",
        404
      );
    }

    const [typeQuestionnaire, globalQuestionnaire] = await Promise.all([
      businessType.activeQuestionnaireVersionId
        ? QuestionnaireVersion.findOne({
            _id: businessType.activeQuestionnaireVersionId,
            status: "PUBLISHED",
          }).lean()
        : QuestionnaireVersion.findOne({
            scope: "BUSINESS_TYPE",
            businessTypeId: businessType._id,
            status: "PUBLISHED",
          })
            .sort({ versionNumber: -1 })
            .lean(),
      QuestionnaireVersion.findOne({
        scope: "GLOBAL",
        status: "PUBLISHED",
      })
        .sort({ versionNumber: -1 })
        .lean(),
    ]);

    return apiOk({
      category: {
        id: String(parentCategory._id),
        key: parentCategory.key,
        name: parentCategory.name,
      },
      businessType: {
        id: String(businessType._id),
        key: businessType.key,
        name: businessType.name,
        isOther: Boolean(businessType.isOther),
        requiresCustomDetails: Boolean(businessType.requiresCustomDetails),
      },
      globalQuestionnaire: globalQuestionnaire
        ? {
            id: String(globalQuestionnaire._id),
            versionNumber: globalQuestionnaire.versionNumber,
            checksum: globalQuestionnaire.checksum,
            sections: globalQuestionnaire.sections,
            questions: globalQuestionnaire.questions,
          }
        : null,
      typeQuestionnaire: typeQuestionnaire
        ? {
            id: String(typeQuestionnaire._id),
            versionNumber: typeQuestionnaire.versionNumber,
            checksum: typeQuestionnaire.checksum,
            sections: typeQuestionnaire.sections,
            questions: typeQuestionnaire.questions,
          }
        : null,
    });
  } catch (err) {
    console.error("GET /api/onboarding/schema error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to load questionnaire schema.",
      500
    );
  }
}
