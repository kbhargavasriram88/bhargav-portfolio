/**
 * Legacy WebsiteRequest Migration Utility (Phase 8.1 — SRS §11)
 *
 * Guarantees:
 * - Dry-run mode enabled by default (`dryRun: true`).
 * - Explicit production safeguard: refuses write execution if NODE_ENV === "production"
 *   or if ALLOW_LEGACY_MIGRATION_WRITE !== "true".
 * - Preserves ALL legacy fields and `reference_id` values untouched.
 * - Copies legacy `business_type` to `legacyOrganizationType` and leaves
 *   `categoryId` / `businessTypeId` NULL until an admin explicitly maps them.
 * - Detects duplicate email/phone groups WITHOUT automatic client merging.
 * - Strictly idempotent: already-migrated records are skipped cleanly.
 * - Produces a sanitized summary report with masked PII.
 */

export interface LegacyRequestRecord {
  _id: string;
  reference_id?: string;
  client_name?: string;
  email?: string;
  phone?: string;
  business_type?: string;
  status?: string;
  onboardingMode?: "LEGACY" | "DYNAMIC_V2";
  legacyOrganizationType?: string;
  categoryId?: string | null;
  businessTypeId?: string | null;
}

export interface MigrationPlanItem {
  requestId: string;
  referenceId: string;
  action: "SKIP_ALREADY_MIGRATED" | "UPDATE_LEGACY_METADATA";
  legacyOrganizationType: string;
  categoryId: null;
  businessTypeId: null;
  needsAdminTaxonomyReview: boolean;
}

export interface DuplicateCandidateGroup {
  matchType: "EMAIL" | "PHONE";
  maskedKey: string;
  requestIds: string[];
  actionTaken: "FLAGGED_FOR_ADMIN_REVIEW_NO_AUTO_MERGE";
}

export interface MigrationReport {
  mode: "DRY_RUN" | "EXECUTE";
  executedAtIso: string;
  totalScanned: number;
  eligibleForUpdate: number;
  skippedAlreadyMigrated: number;
  appliedUpdates: number;
  duplicateGroupsDetected: DuplicateCandidateGroup[];
  items: MigrationPlanItem[];
  warnings: string[];
}

export function maskEmail(email?: string): string {
  if (!email || !email.includes("@")) return "***";
  const [local, domain] = email.trim().toLowerCase().split("@");
  const prefix = local.slice(0, 2);
  return `${prefix}***@${domain}`;
}

export function maskPhone(phone?: string): string {
  if (!phone) return "***";
  const digits = phone.replace(/[^0-9]/g, "");
  if (digits.length < 4) return "***";
  return `***${digits.slice(-4)}`;
}

export function assertMigrationWriteAllowed(env: Record<string, string | undefined>): {
  allowed: boolean;
  reason?: string;
} {
  if (env.NODE_ENV === "production") {
    return {
      allowed: false,
      reason:
        "Refusing migration write in NODE_ENV=production. Run only against isolated staging/test backups with explicit owner authorization.",
    };
  }
  if (env.ALLOW_LEGACY_MIGRATION_WRITE !== "true") {
    return {
      allowed: false,
      reason:
        "Write mode requires explicit ALLOW_LEGACY_MIGRATION_WRITE=true. Defaulting to DRY_RUN.",
    };
  }
  return { allowed: true };
}

/**
 * Computes a deterministic, idempotent migration plan and detects potential duplicate
 * clients without ever merging accounts automatically.
 */
export function buildLegacyMigrationPlan(
  records: LegacyRequestRecord[]
): MigrationReport {
  const items: MigrationPlanItem[] = [];
  const emailBuckets = new Map<string, string[]>();
  const phoneBuckets = new Map<string, string[]>();
  const warnings: string[] = [];

  let eligibleForUpdate = 0;
  let skippedAlreadyMigrated = 0;

  for (const rec of records) {
    const id = String(rec._id);
    const refId = rec.reference_id || `LEGACY-${id.slice(-6).toUpperCase()}`;

    const normEmail = rec.email?.trim().toLowerCase();
    if (normEmail) {
      const list = emailBuckets.get(normEmail) || [];
      list.push(id);
      emailBuckets.set(normEmail, list);
    }

    const rawDigits = rec.phone?.replace(/[^0-9]/g, "") || "";
    const normPhone = rawDigits.length > 10 ? rawDigits.slice(-10) : rawDigits;
    if (normPhone.length >= 7) {
      const list = phoneBuckets.get(normPhone) || [];
      list.push(id);
      phoneBuckets.set(normPhone, list);
    }

    // Already tagged with legacyOrganizationType or created in DYNAMIC_V2 -> idempotent skip
    if (rec.onboardingMode === "DYNAMIC_V2" || Boolean(rec.legacyOrganizationType)) {
      skippedAlreadyMigrated++;
      items.push({
        requestId: id,
        referenceId: refId,
        action: "SKIP_ALREADY_MIGRATED",
        legacyOrganizationType: rec.legacyOrganizationType || rec.business_type || "",
        categoryId: null,
        businessTypeId: null,
        needsAdminTaxonomyReview: !rec.businessTypeId,
      });
      continue;
    }

    eligibleForUpdate++;
    items.push({
      requestId: id,
      referenceId: refId,
      action: "UPDATE_LEGACY_METADATA",
      legacyOrganizationType: rec.business_type || "Unspecified Legacy Type",
      categoryId: null, // Strictly nullable until admin confirms mapping
      businessTypeId: null,
      needsAdminTaxonomyReview: true,
    });
  }

  const duplicateGroupsDetected: DuplicateCandidateGroup[] = [];
  for (const [email, ids] of emailBuckets.entries()) {
    if (ids.length > 1) {
      duplicateGroupsDetected.push({
        matchType: "EMAIL",
        maskedKey: maskEmail(email),
        requestIds: ids,
        actionTaken: "FLAGGED_FOR_ADMIN_REVIEW_NO_AUTO_MERGE",
      });
    }
  }
  for (const [phone, ids] of phoneBuckets.entries()) {
    if (ids.length > 1) {
      duplicateGroupsDetected.push({
        matchType: "PHONE",
        maskedKey: maskPhone(phone),
        requestIds: ids,
        actionTaken: "FLAGGED_FOR_ADMIN_REVIEW_NO_AUTO_MERGE",
      });
    }
  }

  if (duplicateGroupsDetected.length > 0) {
    warnings.push(
      `Detected ${duplicateGroupsDetected.length} potential duplicate contact group(s). No accounts were merged; verified identity linking is required.`
    );
  }

  return {
    mode: "DRY_RUN",
    executedAtIso: new Date().toISOString(),
    totalScanned: records.length,
    eligibleForUpdate,
    skippedAlreadyMigrated,
    appliedUpdates: 0,
    duplicateGroupsDetected,
    items,
    warnings,
  };
}
