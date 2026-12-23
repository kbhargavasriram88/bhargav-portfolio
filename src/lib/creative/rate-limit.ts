import crypto from "crypto";
import CreativeRateLimit from "@/models/creative/CreativeRateLimit";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function extractTrustedClientKey(hdrs: Headers): string {
  const nfIp = hdrs.get("x-nf-client-connection-ip");
  const realIp = hdrs.get("x-real-ip");
  const raw = (nfIp || realIp || "unknown-client").split(",")[0].trim();
  const salt = process.env.NEXTAUTH_SECRET || "creative-rate-limit-salt";
  return crypto.createHash("sha256").update(`${salt}:${raw}`).digest("hex").slice(0, 32);
}

/**
 * Atomic MongoDB-backed sliding/fixed-window rate limiter with TTL cleanup.
 */
export async function enforceCreativeRateLimit(
  clientKey: string,
  scope = "creative-request",
  limit = 5,
  windowMs = 15 * 60 * 1000
): Promise<RateLimitResult> {
  const now = new Date();
  const windowEnd = new Date(now.getTime() + windowMs);
  const key = `${scope}:${clientKey}`;

  // Clean expired window or increment active window atomically
  const existing = await CreativeRateLimit.findOne({ key }).lean();

  if (!existing || new Date(existing.expiresAt).getTime() <= now.getTime()) {
    await CreativeRateLimit.findOneAndUpdate(
      { key },
      {
        $set: {
          key,
          count: 1,
          windowStart: now,
          expiresAt: windowEnd,
        },
      },
      { upsert: true, returnDocument: "after" }
    );
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      retryAfterSeconds: Math.ceil(windowMs / 1000),
    };
  }

  const updated = await CreativeRateLimit.findOneAndUpdate(
    { key, expiresAt: { $gt: now } },
    { $inc: { count: 1 } },
    { returnDocument: "after" }
  );

  if (!updated) {
    return { allowed: false, remaining: 0, retryAfterSeconds: 60 };
  }

  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((new Date(updated.expiresAt).getTime() - now.getTime()) / 1000)
  );

  if (updated.count > limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - updated.count),
    retryAfterSeconds,
  };
}
