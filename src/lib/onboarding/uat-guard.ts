export interface UatSafetyEvaluation {
  allowed: boolean;
  environment: string;
  uatFlagEnabled: boolean;
  allowedDbConfigured: boolean;
  activeDbName: string;
  allowedDbName: string;
  dbMatchesAllowlist: boolean;
  blockReason: string | null;
}

const FORBIDDEN_PROD_DB_PATTERNS = [/^prod$/i, /production/i, /^live$/i, /^main$/i];

/**
 * Fail-closed server-side guard for the UAT Lab (Master Prompt §4.1).
 * Never logs or exposes connection URIs or credentials.
 */
export function evaluateUatEnvironmentSafety(params: {
  activeDbName: string | null | undefined;
  nodeEnv?: string;
  uatFlag?: string;
  allowedDb?: string;
}): UatSafetyEvaluation {
  const nodeEnv = params.nodeEnv ?? process.env.NODE_ENV ?? "development";
  const uatFlagEnabled = (params.uatFlag ?? process.env.ONBOARDING_UAT_ENABLED) === "true";
  const allowedDbName = (params.allowedDb ?? process.env.ONBOARDING_UAT_ALLOWED_DB ?? "").trim();
  const activeDbName = (params.activeDbName ?? "").trim();
  const allowedDbConfigured = allowedDbName.length > 0;
  const dbMatchesAllowlist = allowedDbConfigured && activeDbName === allowedDbName;

  if (nodeEnv === "production") {
    return {
      allowed: false,
      environment: nodeEnv,
      uatFlagEnabled,
      allowedDbConfigured,
      activeDbName: activeDbName || "(unavailable)",
      allowedDbName: allowedDbName || "(not configured)",
      dbMatchesAllowlist: false,
      blockReason: "UAT Lab is strictly disabled when NODE_ENV=production.",
    };
  }

  if (!uatFlagEnabled) {
    return {
      allowed: false,
      environment: nodeEnv,
      uatFlagEnabled: false,
      allowedDbConfigured,
      activeDbName: activeDbName || "(unavailable)",
      allowedDbName: allowedDbName || "(not configured)",
      dbMatchesAllowlist,
      blockReason:
        "UAT Lab is disabled. Set ONBOARDING_UAT_ENABLED=true in .env.local for isolated local/UAT testing.",
    };
  }

  if (!allowedDbConfigured) {
    return {
      allowed: false,
      environment: nodeEnv,
      uatFlagEnabled,
      allowedDbConfigured: false,
      activeDbName: activeDbName || "(unavailable)",
      allowedDbName: "(not configured)",
      dbMatchesAllowlist: false,
      blockReason:
        "No isolated UAT database allowlisted. Set ONBOARDING_UAT_ALLOWED_DB=<exact_uat_db_name> in .env.local.",
    };
  }

  if (!activeDbName) {
    return {
      allowed: false,
      environment: nodeEnv,
      uatFlagEnabled,
      allowedDbConfigured,
      activeDbName: "(unavailable)",
      allowedDbName,
      dbMatchesAllowlist: false,
      blockReason: "Unable to confirm active MongoDB database name.",
    };
  }

  if (FORBIDDEN_PROD_DB_PATTERNS.some((rx) => rx.test(activeDbName))) {
    return {
      allowed: false,
      environment: nodeEnv,
      uatFlagEnabled,
      allowedDbConfigured,
      activeDbName,
      allowedDbName,
      dbMatchesAllowlist: false,
      blockReason: `Active database '${activeDbName}' looks like a production database. UAT Lab refuses to write.`,
    };
  }

  if (!dbMatchesAllowlist) {
    return {
      allowed: false,
      environment: nodeEnv,
      uatFlagEnabled,
      allowedDbConfigured,
      activeDbName,
      allowedDbName,
      dbMatchesAllowlist: false,
      blockReason: `Active database '${activeDbName}' does not match ONBOARDING_UAT_ALLOWED_DB ('${allowedDbName}').`,
    };
  }

  return {
    allowed: true,
    environment: nodeEnv,
    uatFlagEnabled,
    allowedDbConfigured,
    activeDbName,
    allowedDbName,
    dbMatchesAllowlist: true,
    blockReason: null,
  };
}
