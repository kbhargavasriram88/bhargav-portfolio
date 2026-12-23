import { NextResponse } from "next/server";
import { Types } from "mongoose";
import {
  OnboardingActivityEvent,
  OnboardingIdempotencyKey,
} from "@/models/onboarding/core";
import { computeSnapshotChecksum } from "@/lib/onboarding/codes";
import { ONBOARDING_DEFAULTS } from "@/lib/onboarding/feature-flags";
import {
  ONBOARDING_ERROR_CODES,
  type OnboardingErrorCode,
} from "@/lib/onboarding/types";

export function apiOk<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function apiFail(
  code: OnboardingErrorCode,
  message: string,
  status = 400,
  fieldErrors?: Record<string, string>
) {
  return NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
        ...(fieldErrors ? { fieldErrors } : {}),
      },
    },
    { status }
  );
}

export async function recordActivityEvent(params: {
  actorId?: string | null;
  actorRole: "guest" | "development_client" | "admin" | "system";
  entityType: string;
  entityId: string;
  action: string;
  fromState?: string;
  toState?: string;
  reason?: string;
  correlationId?: string;
  metadata?: Record<string, unknown>;
}) {
  try {
    await OnboardingActivityEvent.create({
      actorId:
        params.actorId && Types.ObjectId.isValid(params.actorId)
          ? new Types.ObjectId(params.actorId)
          : null,
      actorRole: params.actorRole,
      entityType: params.entityType,
      entityId: params.entityId,
      action: params.action,
      fromState: params.fromState || "",
      toState: params.toState || "",
      reason: params.reason || "",
      correlationId: params.correlationId || "",
      metadata: params.metadata || {},
    });
  } catch (err) {
    // Audit logging should not silently swallow in tests, but should not crash non-critical flows
    console.error("OnboardingActivityEvent write error:", err);
  }
}

export interface IdempotentResult {
  status: number;
  body: Record<string, unknown>;
}

/**
 * Executes a mutation idempotently when `idempotencyKey` is supplied.
 * If the same key+scope+actor was seen with the same request hash, returns the cached response.
 * If seen with a different payload hash, returns 409 IDEMPOTENCY_CONFLICT.
 */
export async function executeIdempotent(params: {
  idempotencyKey: string | null;
  scope: string;
  actorKey: string;
  requestPayload: unknown;
  handler: () => Promise<IdempotentResult>;
}): Promise<NextResponse> {
  const key = params.idempotencyKey?.trim();
  if (!key) {
    const result = await params.handler();
    return NextResponse.json(result.body, { status: result.status });
  }

  const requestHash = computeSnapshotChecksum(params.requestPayload);
  const existing = await OnboardingIdempotencyKey.findOne({
    key,
    scope: params.scope,
    actorKey: params.actorKey,
  }).lean();

  if (existing) {
    if (existing.requestHash !== requestHash) {
      return apiFail(
        ONBOARDING_ERROR_CODES.IDEMPOTENCY_CONFLICT,
        "Idempotency key was already used with a different request payload.",
        409
      );
    }
    return NextResponse.json(existing.responseBody, {
      status: existing.responseStatus,
    });
  }

  const result = await params.handler();

  // Only cache deterministic 2xx/4xx business outcomes (not 5xx transient errors)
  if (result.status < 500) {
    const expiresAt = new Date(
      Date.now() + ONBOARDING_DEFAULTS.idempotencyTtlHours * 60 * 60 * 1000
    );
    try {
      await OnboardingIdempotencyKey.create({
        key,
        scope: params.scope,
        actorKey: params.actorKey,
        requestHash,
        responseStatus: result.status,
        responseBody: result.body,
        expiresAt,
      });
    } catch {
      // Unique index race: another concurrent request stored it first
      const raced = await OnboardingIdempotencyKey.findOne({
        key,
        scope: params.scope,
        actorKey: params.actorKey,
      }).lean();
      if (raced) {
        return NextResponse.json(raced.responseBody, {
          status: raced.responseStatus,
        });
      }
    }
  }

  return NextResponse.json(result.body, { status: result.status });
}
