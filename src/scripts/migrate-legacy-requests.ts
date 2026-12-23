/**
 * CLI script for safe dry-run / staging legacy WebsiteRequest migration.
 * Usage (dry-run default):
 *   npx tsx src/scripts/migrate-legacy-requests.ts
 * Write mode (staging/test ONLY):
 *   ALLOW_LEGACY_MIGRATION_WRITE=true npx tsx src/scripts/migrate-legacy-requests.ts --execute
 */

import dbConnect from "@/lib/mongodb";
import WebsiteRequest from "@/models/WebsiteRequest";
import {
  assertMigrationWriteAllowed,
  buildLegacyMigrationPlan,
  type LegacyRequestRecord,
} from "@/lib/onboarding/migration";

async function main() {
  const executeFlag = process.argv.includes("--execute");

  if (executeFlag) {
    const check = assertMigrationWriteAllowed(process.env);
    if (!check.allowed) {
      console.error("MIGRATION BLOCKED:", check.reason);
      process.exit(1);
    }
  }

  await dbConnect();
  const docs = await WebsiteRequest.find()
    .select(
      "_id reference_id client_name email phone business_type status onboardingMode legacyOrganizationType categoryId businessTypeId"
    )
    .lean();

  const records: LegacyRequestRecord[] = docs.map((d) => ({
    _id: String(d._id),
    reference_id: d.reference_id,
    client_name: d.client_name,
    email: d.email,
    phone: d.phone,
    business_type: d.business_type,
    status: d.status,
    onboardingMode: d.onboardingMode,
    legacyOrganizationType: d.legacyOrganizationType,
    categoryId: d.categoryId ? String(d.categoryId) : null,
    businessTypeId: d.businessTypeId ? String(d.businessTypeId) : null,
  }));

  const report = buildLegacyMigrationPlan(records);

  if (executeFlag) {
    report.mode = "EXECUTE";
    let applied = 0;
    for (const item of report.items) {
      if (item.action !== "UPDATE_LEGACY_METADATA") continue;
      // Additive-only update: NEVER overwrites reference_id, status, or legacy fields
      const res = await WebsiteRequest.updateOne(
        { _id: item.requestId, legacyOrganizationType: { $in: [null, ""] } },
        {
          $set: {
            onboardingMode: "LEGACY",
            legacyOrganizationType: item.legacyOrganizationType,
            categoryId: null,
            businessTypeId: null,
          },
        }
      );
      if (res.modifiedCount > 0) applied++;
    }
    report.appliedUpdates = applied;
  }

  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error("Migration error:", err);
  process.exit(1);
});
