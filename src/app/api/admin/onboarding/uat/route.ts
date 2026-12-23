import { NextRequest } from "next/server";
import mongoose, { Types } from "mongoose";
import bcrypt from "bcryptjs";
import { z } from "zod";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import WebsiteRequest from "@/models/WebsiteRequest";
import {
  DevelopmentClient,
  OnboardingDraft,
  RequestVersion,
} from "@/models/onboarding/core";
import { ServiceMembership } from "@/models/creative/CreativeClient";
import {
  BusinessCategory,
  BusinessType,
  QuestionnaireVersion,
} from "@/models/onboarding/taxonomy";
import {
  CatalogFeature,
  CouponVersion,
  PricingRuleVersion,
} from "@/models/onboarding/commercial";
import { Quotation, QuoteVersion } from "@/models/onboarding/quotes";
import {
  PaymentConfigVersion,
  PaymentEvidence,
  Receipt,
} from "@/models/onboarding/payments";
import {
  DocumentTemplateVersion,
  DocumentVersion,
  ProjectDocument,
} from "@/models/onboarding/documents";
import {
  DevelopmentProject,
  NotificationOutbox,
  ProjectChangeRequest,
  ProjectMilestone,
} from "@/models/onboarding/projects";
import {
  UatChecklistEntry,
  UatFixtureRun,
  type IUatFixtureManifest,
} from "@/models/onboarding/uat";
import { getAdminSession } from "@/lib/onboarding/auth";
import { evaluateUatEnvironmentSafety } from "@/lib/onboarding/uat-guard";
import {
  INITIAL_DRAFT_TAXONOMY,
  SAMPLE_DRAFT_QUESTIONNAIRES,
} from "@/lib/onboarding/seed-draft-taxonomy";
import {
  INITIAL_DRAFT_CATALOG,
  SAMPLE_TEST_PRICING_DRAFTS,
} from "@/lib/onboarding/seed-draft-catalog";
import {
  ALLOWED_DOCUMENT_PLACEHOLDERS,
  DEFAULT_DRAFT_TEMPLATES,
} from "@/lib/onboarding/document-service";
import {
  computeSnapshotChecksum,
  generateClientCode,
  generateDocumentCode,
  generateDraftCode,
  generatePaymentCode,
  generateProjectCode,
  generateQuoteCode,
  generateReceiptCode,
  generateRequestCode,
} from "@/lib/onboarding/codes";
import { buildDefaultProjectMilestones } from "@/lib/onboarding/activation-service";
import { isOnboardingV2EnabledFromEnv } from "@/lib/onboarding/feature-flags";
import { apiFail, apiOk, recordActivityEvent } from "@/lib/onboarding/api-helpers";
import { ONBOARDING_ERROR_CODES } from "@/lib/onboarding/types";

const uatActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("seed_demo"),
  }),
  z.object({
    action: z.literal("dry_run_reset"),
    runId: z.string().min(4),
  }),
  z.object({
    action: z.literal("reset_run"),
    runId: z.string().min(4),
    confirmRunId: z.string().min(4),
  }),
  z.object({
    action: z.literal("clear_all_uat_demo"),
    confirmPhrase: z.string().min(1),
    dryRun: z.boolean().optional().default(false),
  }),
  z.object({
    action: z.literal("update_checklist"),
    runId: z.string().min(1),
    itemId: z.string().min(2).max(20),
    status: z.enum(["NOT_RUN", "PASSED", "FAILED", "BLOCKED", "MANUAL"]),
    note: z.string().max(1000).optional().default(""),
    evidenceRef: z.string().max(300).optional().default(""),
  }),
]);

function makeRunId(): string {
  const d = new Date();
  const ymd = d.toISOString().slice(0, 10).replace(/-/g, "");
  const rnd = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `UAT-${ymd}-${rnd}`;
}

export async function GET(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Admin access required.", 401);
    }

    let dbName: string | null = null;
    try {
      await dbConnect();
      dbName = mongoose.connection.db?.databaseName || null;
    } catch {
      dbName = null;
    }

    const safety = evaluateUatEnvironmentSafety({ activeDbName: dbName });
    const runs = dbName
      ? await UatFixtureRun.find().sort({ createdAt: -1 }).limit(20).lean()
      : [];

    const selectedRunId =
      req.nextUrl.searchParams.get("runId") || runs[0]?.runId || "DEFAULT_MANUAL";
    const checklist = dbName
      ? await UatChecklistEntry.find({ runId: selectedRunId }).lean()
      : [];

    return apiOk({
      safety,
      onboardingV2Enabled: isOnboardingV2EnabledFromEnv(),
      storageMode: process.env.CLOUDINARY_CLOUD_NAME ? "cloudinary" : "local-private-disk",
      notificationSink: process.env.RESEND_API_KEY ? "configured-resend" : "local-test-sink",
      runs,
      selectedRunId,
      checklist,
    });
  } catch (err) {
    console.error("GET /api/admin/onboarding/uat error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to load UAT Lab status.", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return apiFail(ONBOARDING_ERROR_CODES.UNAUTHORIZED, "Admin access required.", 401);
    }

    const body = await req.json().catch(() => null);
    const parsed = uatActionSchema.safeParse(body);
    if (!parsed.success) {
      return apiFail(ONBOARDING_ERROR_CODES.VALIDATION_ERROR, "Invalid UAT action payload.", 400);
    }

    await dbConnect();
    const dbName = mongoose.connection.db?.databaseName || null;
    const safety = evaluateUatEnvironmentSafety({ activeDbName: dbName });

    if (!safety.allowed) {
      return apiFail(
        ONBOARDING_ERROR_CODES.FORBIDDEN,
        safety.blockReason || "UAT Lab safety gate blocked this operation.",
        403
      );
    }

    const adminObjId = new Types.ObjectId(admin.userId);
    const payload = parsed.data;

    if (payload.action === "update_checklist") {
      const updated = await UatChecklistEntry.findOneAndUpdate(
        { runId: payload.runId, itemId: payload.itemId },
        {
          $set: {
            status: payload.status,
            note: payload.note,
            evidenceRef: payload.evidenceRef,
            updatedByAdminId: adminObjId,
          },
        },
        { upsert: true, returnDocument: "after" }
      );
      return apiOk({ entry: updated });
    }

    if (payload.action === "dry_run_reset") {
      const run = await UatFixtureRun.findOne({ runId: payload.runId }).lean();
      if (!run) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "UAT run not found.", 404);
      }
      const m = run.manifest;
      const counts = Object.fromEntries(
        Object.entries(m).map(([k, v]) => [k, Array.isArray(v) ? v.length : 0])
      );
      return apiOk({
        runId: run.runId,
        status: run.status,
        dbName: run.dbName,
        wouldDeleteCounts: counts,
        nonFixtureRecordsTouched: 0,
      });
    }

    if (payload.action === "reset_run") {
      if (payload.confirmRunId !== payload.runId) {
        return apiFail(
          ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
          "Confirmation runId must exactly match the selected UAT runId.",
          400
        );
      }
      const run = await UatFixtureRun.findOne({ runId: payload.runId });
      if (!run) {
        return apiFail(ONBOARDING_ERROR_CODES.NOT_FOUND, "UAT run not found.", 404);
      }
      if (run.dbName !== safety.activeDbName) {
        return apiFail(
          ONBOARDING_ERROR_CODES.FORBIDDEN,
          "Run DB name mismatch — refusing reset.",
          403
        );
      }
      if (run.status === "RESET") {
        return apiOk({ runId: run.runId, alreadyReset: true, deletedTotal: 0 });
      }

      const m = run.manifest;
      const toObjIds = (arr?: string[]) =>
        (arr || []).filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id));

      // Delete strictly manifest-owned records in dependency order (NEVER deleteMany({}))
      const results = await Promise.all([
        ProjectChangeRequest.deleteMany({ _id: { $in: toObjIds(m.changeRequestIds) } }),
        ProjectMilestone.deleteMany({ _id: { $in: toObjIds(m.milestoneIds) } }),
        DevelopmentProject.deleteMany({ _id: { $in: toObjIds(m.projectIds) } }),
        DocumentVersion.deleteMany({ _id: { $in: toObjIds(m.documentVersionIds) } }),
        ProjectDocument.deleteMany({ _id: { $in: toObjIds(m.projectDocumentIds) } }),
        Receipt.deleteMany({ _id: { $in: toObjIds(m.receiptIds) } }),
        PaymentEvidence.deleteMany({ _id: { $in: toObjIds(m.paymentEvidenceIds) } }),
        QuoteVersion.deleteMany({ _id: { $in: toObjIds(m.quoteVersionIds) } }),
        Quotation.deleteMany({ _id: { $in: toObjIds(m.quotationIds) } }),
        RequestVersion.deleteMany({ _id: { $in: toObjIds(m.requestVersionIds) } }),
        WebsiteRequest.deleteMany({ _id: { $in: toObjIds(m.requestIds) } }),
        OnboardingDraft.deleteMany({ _id: { $in: toObjIds(m.draftIds) } }),
        NotificationOutbox.deleteMany({ _id: { $in: toObjIds(m.notificationIds) } }),
        ServiceMembership.deleteMany({ _id: { $in: toObjIds(m.membershipIds) } }),
        DevelopmentClient.deleteMany({ _id: { $in: toObjIds(m.clientIds) } }),
        User.deleteMany({ _id: { $in: toObjIds(m.userIds) } }),
        PaymentConfigVersion.deleteMany({ _id: { $in: toObjIds(m.paymentConfigIds) } }),
        DocumentTemplateVersion.deleteMany({ _id: { $in: toObjIds(m.templateIds) } }),
        CouponVersion.deleteMany({ _id: { $in: toObjIds(m.couponIds) } }),
        PricingRuleVersion.deleteMany({ _id: { $in: toObjIds(m.pricingRuleIds) } }),
        CatalogFeature.deleteMany({ _id: { $in: toObjIds(m.featureIds) } }),
        QuestionnaireVersion.deleteMany({ _id: { $in: toObjIds(m.questionnaireIds) } }),
        BusinessType.deleteMany({ _id: { $in: toObjIds(m.typeIds) } }),
        BusinessCategory.deleteMany({ _id: { $in: toObjIds(m.categoryIds) } }),
      ]);

      const deletedTotal = results.reduce(
        (sum: number, r: { deletedCount?: number }) => sum + (r.deletedCount || 0),
        0
      );
      run.status = "RESET";
      run.resetAt = new Date();
      run.resetByAdminId = adminObjId;
      await run.save();

      await recordActivityEvent({
        actorId: admin.userId,
        actorRole: "admin",
        entityType: "UatFixtureRun",
        entityId: String(run._id),
        action: "UAT_FIXTURES_RESET",
        metadata: { runId: run.runId, deletedTotal },
      });

      return apiOk({ runId: run.runId, deletedTotal, status: "RESET" });
    }

    if (payload.action === "clear_all_uat_demo") {
      // Strictly scoped to onboarding collections in the allowlisted isolated UAT DB.
      // NEVER deletes admin users or Developer/Creative portfolio collections!
      const [
        cats,
        typesCount,
        qs,
        feats,
        rules,
        coupons,
        tpls,
        payCfgs,
        clients,
        drafts,
        reqs,
        quotes,
        pays,
        docs,
        projs,
      ] = await Promise.all([
        BusinessCategory.countDocuments(),
        BusinessType.countDocuments(),
        QuestionnaireVersion.countDocuments(),
        CatalogFeature.countDocuments(),
        PricingRuleVersion.countDocuments(),
        CouponVersion.countDocuments(),
        DocumentTemplateVersion.countDocuments(),
        PaymentConfigVersion.countDocuments(),
        DevelopmentClient.countDocuments(),
        OnboardingDraft.countDocuments(),
        WebsiteRequest.countDocuments({ onboardingMode: "DYNAMIC_V2" }),
        Quotation.countDocuments(),
        PaymentEvidence.countDocuments(),
        ProjectDocument.countDocuments(),
        DevelopmentProject.countDocuments(),
      ]);

      const previewCounts = {
        categories: cats,
        types: typesCount,
        questionnaires: qs,
        features: feats,
        pricingRules: rules,
        coupons,
        templates: tpls,
        paymentConfigs: payCfgs,
        devClients: clients,
        drafts,
        dynamicRequests: reqs,
        quotations: quotes,
        payments: pays,
        documents: docs,
        projects: projs,
      };

      if (payload.dryRun) {
        return apiOk({
          dryRun: true,
          dbName: safety.activeDbName,
          wouldDeleteCounts: previewCounts,
          preserved: ["Admin users", "Developer portfolio", "Creative portal", "Legacy website requests"],
        });
      }

      if (payload.confirmPhrase.trim() !== "CLEAR-UAT") {
        return apiFail(
          ONBOARDING_ERROR_CODES.VALIDATION_ERROR,
          'Type "CLEAR-UAT" to confirm clearing all onboarding demo data in this isolated UAT database.',
          400
        );
      }

      const devClients = await DevelopmentClient.find().select("userId").lean();
      const devUserIds = devClients.map((c) => c.userId).filter(Boolean);

      const delResults = await Promise.all([
        ProjectChangeRequest.deleteMany({}),
        ProjectMilestone.deleteMany({}),
        DevelopmentProject.deleteMany({}),
        DocumentVersion.deleteMany({}),
        ProjectDocument.deleteMany({}),
        Receipt.deleteMany({}),
        PaymentEvidence.deleteMany({}),
        QuoteVersion.deleteMany({}),
        Quotation.deleteMany({}),
        RequestVersion.deleteMany({}),
        WebsiteRequest.deleteMany({ onboardingMode: "DYNAMIC_V2" }),
        OnboardingDraft.deleteMany({}),
        NotificationOutbox.deleteMany({}),
        ServiceMembership.deleteMany({ serviceCategory: "DEVELOPMENT" }),
        DevelopmentClient.deleteMany({}),
        devUserIds.length > 0
          ? User.deleteMany({ _id: { $in: devUserIds }, role: "user" })
          : Promise.resolve({ deletedCount: 0 }),
        PaymentConfigVersion.deleteMany({}),
        DocumentTemplateVersion.deleteMany({}),
        CouponVersion.deleteMany({}),
        PricingRuleVersion.deleteMany({}),
        CatalogFeature.deleteMany({}),
        QuestionnaireVersion.deleteMany({}),
        BusinessType.deleteMany({}),
        BusinessCategory.deleteMany({}),
      ]);

      await UatFixtureRun.updateMany(
        { status: "ACTIVE" },
        { $set: { status: "RESET", resetAt: new Date(), resetByAdminId: adminObjId } }
      );

      const deletedTotal = delResults.reduce(
        (sum: number, r) => sum + (r.deletedCount || 0),
        0
      );

      await recordActivityEvent({
        actorId: admin.userId,
        actorRole: "admin",
        entityType: "UatFixtureRun",
        entityId: "CLEAR_ALL_UAT_DEMO",
        action: "UAT_ALL_DEMO_DATA_CLEARED",
        metadata: { dbName: safety.activeDbName, deletedTotal },
      });

      return apiOk({
        cleared: true,
        dbName: safety.activeDbName,
        deletedTotal,
      });
    }

    // action === "seed_demo" (idempotent, manifest-tracked synthetic UAT fixtures)
    const runId = makeRunId();
    const manifest: IUatFixtureManifest = {
      categoryIds: [],
      typeIds: [],
      questionnaireIds: [],
      featureIds: [],
      pricingRuleIds: [],
      couponIds: [],
      templateIds: [],
      paymentConfigIds: [],
      userIds: [],
      clientIds: [],
      membershipIds: [],
      draftIds: [],
      requestIds: [],
      requestVersionIds: [],
      quotationIds: [],
      quoteVersionIds: [],
      paymentEvidenceIds: [],
      receiptIds: [],
      projectDocumentIds: [],
      documentVersionIds: [],
      projectIds: [],
      milestoneIds: [],
      changeRequestIds: [],
      notificationIds: [],
    };

    const now = new Date();

    // 1. Taxonomy + Questionnaires (published for UAT; leaves existing rows untouched)
    let photoCatId: Types.ObjectId | null = null;
    let photoTypeId: Types.ObjectId | null = null;

    for (const catDef of INITIAL_DRAFT_TAXONOMY) {
      let cat = await BusinessCategory.findOne({ key: catDef.key });
      if (!cat) {
        cat = await BusinessCategory.create({
          key: catDef.key,
          name: catDef.name,
          description: catDef.description,
          icon: catDef.icon,
          sortOrder: catDef.sortOrder,
          isOther: Boolean(catDef.isOther),
          status: "PUBLISHED",
          publishedVersion: 1,
          publishedAt: now,
          publishedBy: adminObjId,
          createdBy: adminObjId,
        });
        manifest.categoryIds.push(String(cat._id));
      }
      if (catDef.key === "creative-media") photoCatId = cat._id;

      for (let i = 0; i < catDef.types.length; i++) {
        const tDef = catDef.types[i];
        let bType = await BusinessType.findOne({ key: tDef.key });
        if (!bType) {
          bType = await BusinessType.create({
            categoryId: cat._id,
            key: tDef.key,
            name: tDef.name,
            description: tDef.description,
            sortOrder: i + 1,
            isOther: Boolean(tDef.isOther),
            requiresCustomDetails: Boolean(tDef.requiresCustomDetails),
            defaultTemplateKey: tDef.defaultTemplateKey,
            status: "PUBLISHED",
            publishedVersion: 1,
            publishedAt: now,
            publishedBy: adminObjId,
            createdBy: adminObjId,
          });
          manifest.typeIds.push(String(bType._id));
        }
        if (tDef.key === "photography-studio") photoTypeId = bType._id;

        const sampleQ = SAMPLE_DRAFT_QUESTIONNAIRES[tDef.key];
        if (sampleQ) {
          const existsQ = await QuestionnaireVersion.findOne({
            scope: "BUSINESS_TYPE",
            businessTypeId: bType._id,
          });
          if (!existsQ) {
            const qv = await QuestionnaireVersion.create({
              scope: "BUSINESS_TYPE",
              businessTypeId: bType._id,
              versionNumber: 1,
              status: "PUBLISHED",
              sections: sampleQ.sections,
              questions: sampleQ.questions,
              checksum: computeSnapshotChecksum(sampleQ),
              publishedAt: now,
              publishedBy: adminObjId,
              createdBy: adminObjId,
            });
            manifest.questionnaireIds.push(String(qv._id));
            bType.activeQuestionnaireVersionId = qv._id;
            await bType.save();
          }
        }
      }
    }

    // 2. Catalog Features (published for UAT)
    for (const item of INITIAL_DRAFT_CATALOG) {
      const exists = await CatalogFeature.exists({ key: item.key });
      if (!exists) {
        const f = await CatalogFeature.create({
          ...item,
          status: "PUBLISHED",
          publishedVersion: 1,
          publishedAt: now,
          publishedBy: adminObjId,
          createdBy: adminObjId,
        });
        manifest.featureIds.push(String(f._id));
      }
    }

    // 3. Synthetic Test Pricing Rules (published in isolated UAT only)
    for (const rule of SAMPLE_TEST_PRICING_DRAFTS) {
      const exists = await PricingRuleVersion.exists({
        featureKey: rule.featureKey,
        scope: rule.scope,
        businessTypeKey: rule.businessTypeKey ?? null,
        tierKey: rule.tierKey ?? null,
      });
      if (!exists) {
        const created = await PricingRuleVersion.create({
          ...rule,
          currency: "INR",
          effectiveFrom: now,
          effectiveTo: null,
          versionNumber: 1,
          status: "PUBLISHED",
          publishedAt: now,
          publishedBy: adminObjId,
          createdBy: adminObjId,
        });
        manifest.pricingRuleIds.push(String(created._id));
      }
    }

    // 4. Synthetic Test Coupons: DEMO10 (₹1,000 off) & EXPIRED10
    if (!(await CouponVersion.exists({ code: "DEMO10" }))) {
      const c1 = await CouponVersion.create({
        code: "DEMO10",
        versionNumber: 1,
        discountType: "FIXED_PAISE",
        value: 100000, // ₹1,000
        validFrom: now,
        validTo: new Date(now.getTime() + 60 * 86400_000),
        minEligibleSubtotalPaise: 500000,
        globalUsageLimit: 100,
        perClientUsageLimit: 5,
        status: "PUBLISHED",
        publishedAt: now,
        createdBy: adminObjId,
      });
      manifest.couponIds.push(String(c1._id));
    }
    if (!(await CouponVersion.exists({ code: "EXPIRED10" }))) {
      const c2 = await CouponVersion.create({
        code: "EXPIRED10",
        versionNumber: 1,
        discountType: "PERCENTAGE",
        value: 10,
        validFrom: new Date(now.getTime() - 30 * 86400_000),
        validTo: new Date(now.getTime() - 2 * 86400_000),
        status: "PUBLISHED",
        publishedAt: now,
        createdBy: adminObjId,
      });
      manifest.couponIds.push(String(c2._id));
    }

    // 5. Draft/Test Document Templates & Placeholder Payment Config
    let compactTemplateId: Types.ObjectId | null = null;
    for (const [key, def] of Object.entries(DEFAULT_DRAFT_TEMPLATES)) {
      let tpl = await DocumentTemplateVersion.findOne({ templateKey: key });
      if (!tpl) {
        tpl = await DocumentTemplateVersion.create({
          templateKey: key,
          versionNumber: 1,
          name: def.name,
          description: def.description,
          policyVersion: "uat-draft-policy-v1",
          blocks: def.blocks,
          allowedPlaceholders: [...ALLOWED_DOCUMENT_PLACEHOLDERS],
          requireSignature: true,
          isPlaceholderTerms: true,
          status: "PUBLISHED",
          publishedAt: now,
          publishedBy: adminObjId,
          checksum: computeSnapshotChecksum(def),
          createdBy: adminObjId,
        });
        manifest.templateIds.push(String(tpl._id));
      }
      if (key === "COMPACT_PROPOSAL") compactTemplateId = tpl._id;
    }

    if (!(await PaymentConfigVersion.exists({ enabled: true }))) {
      const pcfg = await PaymentConfigVersion.create({
        versionNumber: 1,
        payeeLabel: "Bhargav Tech Solutions — TEST PLACEHOLDER ONLY",
        upiHandleOrAccountLabel: "bts-non-scannable-uat@example.test",
        instructionsEn:
          "SYNTHETIC UAT ONLY — Do not send real money. Upload any sample PNG and enter a synthetic UTR like UTR-UAT-001.",
        instructionsTe:
          "UAT పరీక్ష కోసం మాత్రమే — నిజమైన నగదు పంపవద్దు. నమూనా PNG మరియు UTR-UAT-001 నమోదు చేయండి.",
        isPlaceholderTestConfig: true,
        enabled: true,
        configuredBy: adminObjId,
      });
      manifest.paymentConfigIds.push(String(pcfg._id));
    }

    // 6. Synthetic Verified Clients (Lotus Lens Studio + Empty Client)
    const testPasswordHash = await bcrypt.hash("UatTest#2026", 10);
    const ensureUatClient = async (email: string, fullName: string, org: string) => {
      let user = await User.findOne({ email });
      if (!user) {
        user = await User.create({
          name: fullName,
          email,
          password: testPasswordHash,
          role: "user",
        });
        manifest.userIds.push(String(user._id));
      }
      let client = await DevelopmentClient.findOne({ email });
      if (!client) {
        client = await DevelopmentClient.create({
          userId: user._id,
          clientCode: generateClientCode(),
          fullName,
          organizationName: org,
          authorizedRepresentative: fullName,
          email,
          phone: "+91 9000000001",
          location: "Malikipuram (UAT)",
          accountStatus: "ACTIVE",
          emailVerifiedAt: now,
          preferredLanguage: "en",
          sessionVersion: 1,
        });
        manifest.clientIds.push(String(client._id));
      }
      const hasMem = await ServiceMembership.exists({
        userId: user._id,
        serviceCategory: "DEVELOPMENT",
      });
      if (!hasMem) {
        const mem = await ServiceMembership.create({
          userId: user._id,
          serviceCategory: "DEVELOPMENT",
          status: "ACTIVE",
          approvedAt: now,
        });
        manifest.membershipIds.push(String(mem._id));
      }
      return { user, client };
    };

    const lotus = await ensureUatClient(
      `lotus-${runId.toLowerCase()}@example.test`,
      "Ravi (Lotus Lens Demo)",
      "Lotus Lens Studio"
    );
    const emptyClient = await ensureUatClient(
      `empty-${runId.toLowerCase()}@example.test`,
      "New Empty Client (UAT)",
      "Fresh Startup Demo"
    );

    // 7. Synthetic Draft + Request + Issued Quote + Active Project (distinct requests!)
    const draft = await OnboardingDraft.create({
      draftCode: generateDraftCode(),
      ownerType: "CLIENT",
      clientId: lotus.client._id,
      userId: lotus.user._id,
      language: "en",
      currentStep: 3,
      revision: 1,
      status: "ACTIVE",
      categoryId: photoCatId,
      businessTypeId: photoTypeId,
      stepData: {
        client_name: "Lotus Lens Studio",
        authorized_representative: "Ravi (Lotus Lens Demo)",
        email: lotus.client.email,
        phone: "+91 9000000001",
        business_name: "Lotus Lens Studio",
        service_area: "Malikipuram",
      },
      answers: { studio_offerings: ["wedding", "portrait"], studio_online_booking: true },
      selectedFeatures: [
        { featureKey: "base_website" },
        { featureKey: "portfolio_gallery" },
        { featureKey: "booking_inquiry" },
      ],
    });
    manifest.draftIds.push(String(draft._id));

    // Request 1: Issued Quote ready for acceptance
    const req1Code = generateRequestCode();
    const req1 = await WebsiteRequest.create({
      onboardingMode: "DYNAMIC_V2",
      requestCode: req1Code,
      reference_id: req1Code,
      clientId: lotus.client._id,
      userId: lotus.user._id,
      source: "CLIENT_FORM",
      createdBy: lotus.user._id,
      categoryId: photoCatId,
      businessTypeId: photoTypeId,
      currentVersionNumber: 1,
      workflowState: "UNDER_REVIEW",
      status: "pending",
      client_name: "Lotus Lens Studio",
      contact_person: "Ravi (Lotus Lens Demo)",
      email: lotus.client.email,
      phone: "+91 9000000001",
      business_type: "Photography Studio",
      business_name: "Lotus Lens Studio",
      project_title: "Lotus Lens Studio Website (UAT)",
      purpose_of_website: "Portfolio & Booking",
      business_description: "Synthetic UAT photography studio request.",
      website_type: ["Portfolio", "Booking"],
      features: ["base_website", "portfolio_gallery", "booking_inquiry"],
      design_preference: "Clean Modern Emerald",
      start_date: now.toISOString().slice(0, 10),
      expected_deadline: new Date(now.getTime() + 21 * 86400_000).toISOString().slice(0, 10),
      budget_range: "UAT Synthetic",
      authorization_date: now.toISOString().slice(0, 10),
      terms_and_conditions: true,
    });
    manifest.requestIds.push(String(req1._id));

    const q1 = await Quotation.create({
      quoteCode: generateQuoteCode(),
      requestId: req1._id,
      clientId: lotus.client._id,
      currentVersionNumber: 1,
    });
    manifest.quotationIds.push(String(q1._id));

    const qv1 = await QuoteVersion.create({
      quotationId: q1._id,
      quoteCode: q1.quoteCode,
      requestId: req1._id,
      clientId: lotus.client._id,
      versionNumber: 1,
      state: "ISSUED",
      pricingSnapshot: {
        ok: true,
        currency: "INR",
        categoryTotalsPaise: { base: 300000, page: 200000, function: 400000, integration: 100000 },
        oneTimeSubtotalPaise: 1000000,
        couponDiscountTotalPaise: 100000,
        manualDiscountPaise: 0,
        finalDevelopmentTotalPaise: 900000,
        advancePercentage: 50,
        advanceDuePaise: 450000,
        remainingBalancePaise: 450000,
        recurringTotals: [{ billingGroup: "RECURRING_MAINTENANCE", period: "ANNUAL", totalPaise: 100000 }],
        passThroughTotalPaise: 0,
        requiresCustomQuote: false,
        customQuoteReasons: [],
        lines: [],
        appliedCoupons: [{ code: "DEMO10", discountPaise: 100000 }],
      },
      termsVersion: "uat-draft-v1",
      termsSummary: "SYNTHETIC UAT TERMS PLACEHOLDER — Non-binding test fixture.",
      validUntil: new Date(now.getTime() + 14 * 86400_000),
      issuedAt: now,
      issuedBy: adminObjId,
      checksum: computeSnapshotChecksum({ req1Code, runId }),
    });
    manifest.quoteVersionIds.push(String(qv1._id));
    q1.currentVersionId = qv1._id;
    await q1.save();

    // Request 2: Active Project with Verified Payment, Receipt, 4 Milestones & Change Request
    const req2Code = generateRequestCode();
    const req2 = await WebsiteRequest.create({
      onboardingMode: "DYNAMIC_V2",
      requestCode: req2Code,
      reference_id: req2Code,
      clientId: lotus.client._id,
      userId: lotus.user._id,
      source: "CLIENT_FORM",
      createdBy: lotus.user._id,
      categoryId: photoCatId,
      businessTypeId: photoTypeId,
      currentVersionNumber: 1,
      workflowState: "ACCEPTED",
      status: "approved",
      client_name: "Lotus Lens Studio",
      contact_person: "Ravi (Lotus Lens Demo)",
      email: lotus.client.email,
      phone: "+91 9000000001",
      business_type: "Photography Studio",
      business_name: "Lotus Lens Studio",
      project_title: "Lotus Lens Active Demo Project (UAT)",
      purpose_of_website: "Active Project Demo",
      business_description: "Synthetic active project for UAT milestone and CR testing.",
      website_type: ["Business Website"],
      features: ["base_website", "portfolio_gallery"],
      design_preference: "Clean Modern Emerald",
      start_date: now.toISOString().slice(0, 10),
      expected_deadline: new Date(now.getTime() + 21 * 86400_000).toISOString().slice(0, 10),
      budget_range: "UAT Synthetic",
      authorization_date: now.toISOString().slice(0, 10),
      terms_and_conditions: true,
    });
    manifest.requestIds.push(String(req2._id));

    const q2 = await Quotation.create({
      quoteCode: generateQuoteCode(),
      requestId: req2._id,
      clientId: lotus.client._id,
      currentVersionNumber: 1,
    });
    manifest.quotationIds.push(String(q2._id));

    const qv2 = await QuoteVersion.create({
      quotationId: q2._id,
      quoteCode: q2.quoteCode,
      requestId: req2._id,
      clientId: lotus.client._id,
      versionNumber: 1,
      state: "ACCEPTED",
      pricingSnapshot: qv1.pricingSnapshot,
      termsVersion: "uat-draft-v1",
      termsSummary: "SYNTHETIC UAT TERMS PLACEHOLDER",
      validUntil: new Date(now.getTime() + 14 * 86400_000),
      issuedAt: now,
      issuedBy: adminObjId,
      acceptedAt: now,
      checksum: computeSnapshotChecksum({ req2Code, runId }),
    });
    manifest.quoteVersionIds.push(String(qv2._id));
    q2.currentVersionId = qv2._id;
    await q2.save();

    const payEv = await PaymentEvidence.create({
      paymentCode: generatePaymentCode(now),
      requestId: req2._id,
      quoteVersionId: qv2._id,
      clientId: lotus.client._id,
      method: "UPI_QR",
      rawReference: `UTR-UAT-${runId.slice(-6)}`,
      normalizedReference: `UTRUAT${runId.slice(-6)}`,
      reportedAmountPaise: 450000,
      reportedPaidAt: now,
      proofAssetId: new Types.ObjectId(),
      verifiedAmountPaise: 450000,
      verifiedBankReference: `UTR-UAT-${runId.slice(-6)}`,
      verifiedAt: now,
      verifiedBy: adminObjId,
      state: "VERIFIED",
      decisionReason: "Synthetic UAT verified fixture",
    });
    manifest.paymentEvidenceIds.push(String(payEv._id));

    const receipt = await Receipt.create({
      receiptCode: generateReceiptCode(now),
      paymentEvidenceId: payEv._id,
      requestId: req2._id,
      quoteVersionId: qv2._id,
      clientId: lotus.client._id,
      verifiedAmountPaise: 450000,
      verifiedAt: now,
      verifiedBy: adminObjId,
      snapshot: { syntheticUat: true, runId, amountPaise: 450000 },
      checksum: computeSnapshotChecksum({ payEv: String(payEv._id), runId }),
    });
    manifest.receiptIds.push(String(receipt._id));
    payEv.receiptId = receipt._id;
    await payEv.save();

    const docCode = generateDocumentCode(now);
    const projDoc = await ProjectDocument.create({
      documentCode: docCode,
      requestId: req2._id,
      quoteVersionId: qv2._id,
      clientId: lotus.client._id,
      templateKey: "COMPACT_PROPOSAL",
      currentVersionNumber: 1,
      releasedByAdminAt: now,
      releasedByAdminId: adminObjId,
    });
    manifest.projectDocumentIds.push(String(projDoc._id));

    const docContentHash = computeSnapshotChecksum({ docCode, req2Code, runId });
    const docVer = await DocumentVersion.create({
      projectDocumentId: projDoc._id,
      documentCode: docCode,
      requestId: req2._id,
      quoteVersionId: qv2._id,
      clientId: lotus.client._id,
      templateVersionId: compactTemplateId || new Types.ObjectId(),
      templateKey: "COMPACT_PROPOSAL",
      versionNumber: 1,
      language: "en",
      state: "APPROVED",
      renderSnapshot: { syntheticUat: true, runId },
      renderedBlocks: [
        {
          key: "summary",
          title: "Synthetic UAT Proposal Summary",
          body: "Non-binding UAT fixture document for Lotus Lens Active Demo Project.",
        },
      ],
      contentHash: docContentHash,
      issueDateIso: now.toISOString(),
      publishedAt: now,
      publishedBy: adminObjId,
      createdBy: adminObjId,
    });
    manifest.documentVersionIds.push(String(docVer._id));
    projDoc.currentVersionId = docVer._id;
    await projDoc.save();

    const proj = await DevelopmentProject.create({
      projectCode: generateProjectCode(now),
      requestId: req2._id,
      clientId: lotus.client._id,
      quoteVersionId: qv2._id,
      documentVersionId: docVer._id,
      title: "Lotus Lens Active Demo Project (UAT)",
      businessName: "Lotus Lens Studio",
      status: "ACTIVE",
      kickoffDate: now,
      activatedAt: now,
      activatedBy: adminObjId,
      activationAudit: {
        verifiedAdvancePaise: 450000,
        advanceDuePaise: 450000,
        documentHash: docContentHash,
        quoteChecksum: qv2.checksum,
      },
    });
    manifest.projectIds.push(String(proj._id));

    const msDocs = await ProjectMilestone.insertMany(
      buildDefaultProjectMilestones(now).map((m) => ({ ...m, projectId: proj._id }))
    );
    manifest.milestoneIds.push(...msDocs.map((m) => String(m._id)));

    const cr = await ProjectChangeRequest.create({
      projectId: proj._id,
      requestId: req2._id,
      clientId: lotus.client._id,
      title: "Add Wedding Reel Video Section (UAT)",
      description: "Synthetic change request for UAT admin approval testing.",
      requestedByRole: "development_client",
      requestedByUserId: lotus.user._id,
      state: "SUBMITTED",
    });
    manifest.changeRequestIds.push(String(cr._id));

    const runRecord = await UatFixtureRun.create({
      runId,
      pack: "FULL_DEMO",
      dbName: safety.activeDbName,
      status: "ACTIVE",
      createdByAdminId: adminObjId,
      manifest,
      summary: {
        categories: manifest.categoryIds.length,
        types: manifest.typeIds.length,
        features: manifest.featureIds.length,
        pricingRules: manifest.pricingRuleIds.length,
        clients: manifest.clientIds.length,
        requests: manifest.requestIds.length,
        projects: manifest.projectIds.length,
      },
      references: {
        lotusEmail: lotus.client.email,
        lotusClientCode: lotus.client.clientCode,
        emptyClientEmail: emptyClient.client.email,
        emptyClientCode: emptyClient.client.clientCode,
        draftCode: draft.draftCode,
        quotedRequestCode: req1Code,
        quoteCode: q1.quoteCode,
        activeRequestCode: req2Code,
        projectCode: proj.projectCode,
        receiptCode: receipt.receiptCode,
      },
    });

    await recordActivityEvent({
      actorId: admin.userId,
      actorRole: "admin",
      entityType: "UatFixtureRun",
      entityId: String(runRecord._id),
      action: "UAT_DEMO_SEEDED",
      metadata: { runId, dbName: safety.activeDbName },
    });

    return apiOk({ run: runRecord }, 201);
  } catch (err) {
    console.error("POST /api/admin/onboarding/uat error:", err);
    return apiFail(ONBOARDING_ERROR_CODES.INTERNAL_ERROR, "Unable to execute UAT action.", 500);
  }
}
