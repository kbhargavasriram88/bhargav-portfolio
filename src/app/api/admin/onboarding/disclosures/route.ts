import { NextRequest } from "next/server";
import { Types } from "mongoose";
import { z } from "zod";
import dbConnect from "@/lib/mongodb";
import WebsiteRequest from "@/models/WebsiteRequest";
import { DevelopmentClient } from "@/models/onboarding/core";
import { PricingDisclosure } from "@/models/onboarding/commercial";
import { getAdminSession } from "@/lib/onboarding/auth";
import { apiFail, apiOk, recordActivityEvent } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

const decisionSchema = z.object({
  id: z.string(),
  decision: z.enum(["APPROVED", "REJECTED", "REVOKED"]),
  adminNote: z.string().trim().max(500).optional().default(""),
});

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Admin access required.", 401);
    }

    await dbConnect();
    const disclosures = await PricingDisclosure.find()
      .sort({ requestedAt: -1 })
      .limit(100)
      .lean();

    const reqIds = disclosures.map((d) => d.requestId).filter(Boolean);
    const clientIds = disclosures.map((d) => d.clientId).filter(Boolean);
    const [reqs, clients] = await Promise.all([
      reqIds.length
        ? WebsiteRequest.find({ _id: { $in: reqIds } })
            .select("_id requestCode reference_id business_name project_title")
            .lean()
        : [],
      clientIds.length
        ? DevelopmentClient.find({ _id: { $in: clientIds } })
            .select("_id clientCode fullName email")
            .lean()
        : [],
    ]);
    const reqMap = new Map(reqs.map((r) => [String(r._id), r]));
    const clientMap = new Map(clients.map((c) => [String(c._id), c]));

    const enriched = disclosures.map((d) => {
      const r = reqMap.get(String(d.requestId));
      const c = clientMap.get(String(d.clientId));
      return {
        ...d,
        requestCode: r?.requestCode || r?.reference_id || String(d.requestId),
        businessName: r?.business_name || "",
        projectTitle: r?.project_title || "",
        clientCode: c?.clientCode || "",
        clientName: c?.fullName || "",
      };
    });

    return apiOk({ disclosures: enriched });
  } catch (err) {
    console.error("GET /api/admin/onboarding/disclosures error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to load pricing disclosures.",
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
    const parsed = decisionSchema.safeParse(body);
    if (!parsed.success || !Types.ObjectId.isValid(parsed.data.id)) {
      return apiFail(
        ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
        "Valid disclosure ID and decision are required.",
        400
      );
    }

    await dbConnect();
    const disclosure = await PricingDisclosure.findById(parsed.data.id);
    if (!disclosure) {
      return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "Disclosure request not found.", 404);
    }

    const prev = disclosure.state;
    disclosure.state = parsed.data.decision;
    disclosure.adminNote = parsed.data.adminNote;
    disclosure.reviewedAt = new Date();
    disclosure.reviewedBy = new Types.ObjectId(admin.userId);
    await disclosure.save();

    await recordActivityEvent({
      actorId: admin.userId,
      actorRole: "admin",
      entityType: "PricingDisclosure",
      entityId: String(disclosure._id),
      action: `DISCLOSURE_${parsed.data.decision}`,
      fromState: prev,
      toState: parsed.data.decision,
      reason: parsed.data.adminNote,
    });

    return apiOk({ disclosure });
  } catch (err) {
    console.error("POST /api/admin/onboarding/disclosures error:", err);
    return apiFail(
      ONBOARDING_ERROR_CODES.INTERNAL_ERROR,
      "Unable to update disclosure decision.",
      500
    );
  }
}
