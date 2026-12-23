import dbConnect from "@/lib/mongodb";
import { BusinessCategory, BusinessType } from "@/models/onboarding/taxonomy";
import { CatalogFeature } from "@/models/onboarding/commercial";
import { apiFail, apiOk } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

/**
 * Public redacted endpoint: returns ONLY PUBLISHED business categories,
 * PUBLISHED types, and PUBLISHED feature catalog metadata.
 * NEVER returns draft/archived items or any pricing information.
 */
export async function GET() {
  try {
    await dbConnect();

    const [categories, types, features] = await Promise.all([
      BusinessCategory.find({ status: "PUBLISHED" })
        .select("_id key name description icon sortOrder isOther publishedVersion")
        .sort({ sortOrder: 1, key: 1 })
        .lean(),
      BusinessType.find({ status: "PUBLISHED" })
        .select(
          "_id categoryId key name description sortOrder isOther requiresCustomDetails activeQuestionnaireVersionId publishedVersion"
        )
        .sort({ sortOrder: 1, key: 1 })
        .lean(),
      CatalogFeature.find({ status: "PUBLISHED" })
        .select(
          "_id key category billingGroup name description scopeDescription applicableBusinessTypeKeys isBase isRequired isRecommended isDefaultSelected quantityConfig tiers dependencyKeys conflictKeys sortOrder"
        )
        .sort({ category: 1, sortOrder: 1, key: 1 })
        .lean(),
    ]);

    const publishedCatIds = new Set(categories.map((c) => String(c._id)));
    const typesByCategory: Record<string, unknown[]> = {};
    for (const t of types) {
      const cid = String(t.categoryId);
      if (!publishedCatIds.has(cid)) continue;
      if (!typesByCategory[cid]) typesByCategory[cid] = [];
      typesByCategory[cid].push({
        id: String(t._id),
        categoryId: cid,
        key: t.key,
        name: t.name,
        description: t.description,
        sortOrder: t.sortOrder,
        isOther: Boolean(t.isOther),
        requiresCustomDetails: Boolean(t.requiresCustomDetails),
        hasQuestionnaire: Boolean(t.activeQuestionnaireVersionId),
      });
    }

    return apiOk({
      categories: categories.map((c) => ({
        id: String(c._id),
        key: c.key,
        name: c.name,
        description: c.description,
        icon: c.icon,
        sortOrder: c.sortOrder,
        isOther: Boolean(c.isOther),
        types: typesByCategory[String(c._id)] || [],
      })),
      features: features.map((f) => ({
        id: String(f._id),
        key: f.key,
        category: f.category,
        billingGroup: f.billingGroup,
        name: f.name,
        description: f.description,
        scopeDescription: f.scopeDescription,
        applicableBusinessTypeKeys: f.applicableBusinessTypeKeys || [],
        isBase: Boolean(f.isBase),
        isRequired: Boolean(f.isRequired),
        isRecommended: Boolean(f.isRecommended),
        isDefaultSelected: Boolean(f.isDefaultSelected),
        quantityConfig: f.quantityConfig || { enabled: false, min: 1, max: 100, defaultQty: 1 },
        tiers: f.tiers || [],
        dependencyKeys: f.dependencyKeys || [],
        conflictKeys: f.conflictKeys || [],
        sortOrder: f.sortOrder || 0,
      })),
    });
  } catch (err) {
    console.error("GET /api/onboarding/catalog error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to load business catalog.",
      500
    );
  }
}
