import crypto from "crypto";

function randomHex(bytes: number): string {
  return crypto.randomBytes(bytes).toString("hex").toUpperCase();
}

function dateStampUTC(date = new Date()): string {
  return date.toISOString().slice(0, 10).replace(/-/g, "");
}

/**
 * Generates collision-resistant human-friendly codes.
 * Uniqueness is always enforced by MongoDB unique indexes; codes are references, not secrets.
 */
export function generateClientCode(): string {
  return `DEV-${randomHex(4)}`; // e.g., DEV-A1B2C3D4
}

export function generateDraftCode(date = new Date()): string {
  return `DRF-${dateStampUTC(date)}-${randomHex(3)}`;
}

export function generateRequestCode(date = new Date()): string {
  return `WR-${dateStampUTC(date)}-${randomHex(3)}`;
}

export function generateQuoteCode(date = new Date()): string {
  return `QTE-${dateStampUTC(date)}-${randomHex(3)}`;
}

export function generatePaymentCode(date = new Date()): string {
  return `PAY-${dateStampUTC(date)}-${randomHex(3)}`;
}

export function generateReceiptCode(date = new Date()): string {
  return `RCP-${dateStampUTC(date)}-${randomHex(3)}`;
}

export function generateDocumentCode(date = new Date()): string {
  return `DOC-${dateStampUTC(date)}-${randomHex(3)}`;
}

export function generateProjectCode(date = new Date()): string {
  return `PRJ-${dateStampUTC(date)}-${randomHex(3)}`;
}

export function hashSecretToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function generateNumericOtp(digits = 6): string {
  const max = 10 ** digits;
  const min = 10 ** (digits - 1);
  return String(crypto.randomInt(min, max));
}

/**
 * Deterministic canonical JSON serialization for immutable version checksums.
 * Safely unwraps Mongoose subdocuments / Dates / ObjectIds via toJSON()
 * and guards against circular references.
 */
export function canonicalStringify(
  value: unknown,
  seen: WeakSet<object> = new WeakSet()
): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }

  // Unwrap Date, ObjectId, Mongoose Documents/Subdocuments cleanly
  if (typeof (value as { toJSON?: () => unknown }).toJSON === "function") {
    const unwrapped = (value as { toJSON: () => unknown }).toJSON();
    if (unwrapped !== value) {
      return canonicalStringify(unwrapped, seen);
    }
  }

  if (seen.has(value)) {
    return '"[Circular]"';
  }
  seen.add(value);

  try {
    if (Array.isArray(value)) {
      return `[${value.map((item) => canonicalStringify(item, seen)).join(",")}]`;
    }
    const obj = value as Record<string, unknown>;
    const keys = Object.keys(obj)
      .filter((k) => obj[k] !== undefined && !k.startsWith("$__"))
      .sort();
    return `{${keys
      .map((k) => `${JSON.stringify(k)}:${canonicalStringify(obj[k], seen)}`)
      .join(",")}}`;
  } finally {
    seen.delete(value);
  }
}

export function computeSnapshotChecksum(payload: unknown): string {
  return crypto
    .createHash("sha256")
    .update(canonicalStringify(payload))
    .digest("hex");
}
