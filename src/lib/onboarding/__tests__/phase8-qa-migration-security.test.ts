import { describe, it, expect } from "vitest";
import {
  assertMigrationWriteAllowed,
  buildLegacyMigrationPlan,
  type LegacyRequestRecord,
} from "@/lib/onboarding/migration";
import { evaluateQuestionnaire } from "@/lib/onboarding/rule-engine";
import { SAMPLE_DRAFT_QUESTIONNAIRES } from "@/lib/onboarding/seed-draft-taxonomy";
import { calculateQuotationPricing } from "@/lib/onboarding/pricing-engine";
import {
  resolvePricingAudience,
  serializePricingForAudience,
} from "@/lib/onboarding/redaction";
import {
  canAcceptQuoteVersion,
  canDisplayPaymentInstructions,
} from "@/lib/onboarding/quote-service";
import {
  computeVerifiedAdvanceSummary,
  normalizePaymentReference,
} from "@/lib/onboarding/payment-service";
import {
  DEFAULT_DRAFT_TEMPLATES,
  canClientApproveDocumentVersion,
  canReleaseDocumentForQuote,
  formatPaiseToINR,
  formatSingleSourceDate,
  renderTemplateBlocks,
} from "@/lib/onboarding/document-service";
import {
  evaluatePostActivationHold,
  evaluateProjectActivationEligibility,
} from "@/lib/onboarding/activation-service";
import {
  DevelopmentClient,
  OnboardingIdempotencyKey,
  RequestVersion,
} from "@/models/onboarding/core";
import { Receipt } from "@/models/onboarding/payments";
import {
  DevelopmentProject,
  NotificationOutbox,
} from "@/models/onboarding/projects";

describe("Phase 8.1 — Legacy migration dry-run, safeguards, idempotency & PII masking", () => {
  const syntheticLegacy: LegacyRequestRecord[] = [
    {
      _id: "507f1f77bcf86cd799439101",
      reference_id: "WR-20261216-4028",
      client_name: "Synthetic Studio One",
      email: "owner.one@example.com",
      phone: "+91 9000011111",
      business_type: "Small Business",
      status: "approved",
    },
    {
      _id: "507f1f77bcf86cd799439102",
      reference_id: "WR-20261217-9002",
      client_name: "Synthetic Studio Repeat",
      email: "OWNER.ONE@example.com", // duplicate email — MUST flag, NEVER auto-merge
      phone: "90000-11111", // duplicate phone
      business_type: "Startup",
      status: "pending",
    },
    {
      _id: "507f1f77bcf86cd799439103",
      reference_id: "WR-20261218-3333",
      client_name: "Already Migrated",
      email: "clean@example.com",
      phone: "+91 9000022222",
      business_type: "Corporate",
      legacyOrganizationType: "Corporate",
      onboardingMode: "LEGACY",
    },
  ];

  it("blocks write mode in production and when ALLOW_LEGACY_MIGRATION_WRITE is unset", () => {
    expect(assertMigrationWriteAllowed({ NODE_ENV: "production", ALLOW_LEGACY_MIGRATION_WRITE: "true" }).allowed).toBe(false);
    expect(assertMigrationWriteAllowed({ NODE_ENV: "development" }).allowed).toBe(false);
    expect(assertMigrationWriteAllowed({ NODE_ENV: "test", ALLOW_LEGACY_MIGRATION_WRITE: "true" }).allowed).toBe(true);
  });

  it("produces an idempotent dry-run plan with nullable taxonomy, preserved reference IDs, duplicate flags & masked PII", () => {
    const report = buildLegacyMigrationPlan(syntheticLegacy);
    expect(report.mode).toBe("DRY_RUN");
    expect(report.totalScanned).toBe(3);
    expect(report.eligibleForUpdate).toBe(2);
    expect(report.skippedAlreadyMigrated).toBe(1);
    expect(report.appliedUpdates).toBe(0);

    // Every legacy record preserves reference_id and keeps categoryId/businessTypeId strictly null
    for (const item of report.items) {
      expect(item.categoryId).toBeNull();
      expect(item.businessTypeId).toBeNull();
      expect(item.referenceId).toMatch(/^WR-/);
    }

    // Duplicate email & phone detected WITHOUT automatic client merging
    expect(report.duplicateGroupsDetected.length).toBe(2);
    expect(
      report.duplicateGroupsDetected.every(
        (g) => g.actionTaken === "FLAGGED_FOR_ADMIN_REVIEW_NO_AUTO_MERGE"
      )
    ).toBe(true);

    // Sanitized report never exposes raw emails or full phone numbers
    const json = JSON.stringify(report);
    expect(json).not.toContain("owner.one@example.com");
    expect(json).not.toContain("9000011111");
  });
});

describe("Phase 8.2 — Full SRS end-to-end workflow & race invariants", () => {
  it("executes the complete 21-step SRS lifecycle deterministically and catches concurrent reversal/supersession races", () => {
    // 1. Questionnaire evaluation (Photography Studio sample)
    const studioQ = SAMPLE_DRAFT_QUESTIONNAIRES["photography-studio"];
    const qEval = evaluateQuestionnaire(studioQ.sections, studioQ.questions, {
      studio_offerings: ["wedding"],
      studio_online_booking: true,
      studio_private_galleries: true,
    });
    expect(Object.keys(qEval.fieldErrors)).toHaveLength(0);
    expect(qEval.featureRecommendations.recommended).toContain("portfolio_gallery");
    expect(qEval.featureRecommendations.defaultSelected).toContain("booking_inquiry");

    // 2. Pricing calculation + coupon + redaction (disclosure PENDING -> APPROVED -> REVOKED)
    const calc = calculateQuotationPricing({
      catalog: [
        {
          key: "base_site",
          category: "base",
          billingGroup: "ONE_TIME_DEVELOPMENT",
          name: { en: "Base Site", te: "" },
          applicableBusinessTypeKeys: [],
          isBase: true,
          dependencyKeys: [],
          conflictKeys: [],
        },
        {
          key: "booking_inquiry",
          category: "function",
          billingGroup: "ONE_TIME_DEVELOPMENT",
          name: { en: "Booking", te: "" },
          applicableBusinessTypeKeys: [],
          dependencyKeys: [],
          conflictKeys: [],
        },
      ],
      pricingRules: [
        {
          id: "r1",
          featureKey: "base_site",
          mode: "FIXED",
          scope: "GLOBAL",
          amountPaise: 600_000,
          recurringPeriod: "NONE",
          discountEligible: true,
          includedInBase: false,
          effectiveFrom: new Date("2026-01-01T00:00:00Z"),
          versionNumber: 1,
        },
        {
          id: "r2",
          featureKey: "booking_inquiry",
          mode: "FIXED",
          scope: "GLOBAL",
          amountPaise: 400_000,
          recurringPeriod: "NONE",
          discountEligible: true,
          includedInBase: false,
          effectiveFrom: new Date("2026-01-01T00:00:00Z"),
          versionNumber: 1,
        },
      ],
      businessTypeKey: "photography-studio",
      categoryKey: "creative-media",
      selections: [{ featureKey: "booking_inquiry" }],
      asOf: new Date("2026-12-19T06:00:00Z"),
    });
    expect(calc.ok).toBe(true);
    expect(calc.finalDevelopmentTotalPaise).toBe(1_000_000);
    expect(calc.advanceDuePaise).toBe(500_000);

    const pendingDto = serializePricingForAudience(
      calc,
      resolvePricingAudience({
        actorRole: "development_client",
        actorClientId: "c1",
        requestClientId: "c1",
        disclosureState: "PENDING",
      }),
      "PENDING"
    );
    expect(pendingDto.itemizedLines).toBeUndefined();

    const approvedDto = serializePricingForAudience(
      calc,
      resolvePricingAudience({
        actorRole: "development_client",
        actorClientId: "c1",
        requestClientId: "c1",
        disclosureState: "APPROVED",
      }),
      "APPROVED"
    );
    expect(approvedDto.itemizedLines).toHaveLength(2);

    // 3. Quote acceptance & payment gate
    const quoteValidUntil = new Date("2027-01-02T06:00:00Z");
    expect(
      canAcceptQuoteVersion(
        { state: "ISSUED", validUntil: quoteValidUntil, requiresCustomQuote: false },
        new Date("2026-12-19T06:00:00Z")
      ).allowed
    ).toBe(true);
    expect(
      canDisplayPaymentInstructions({
        state: "ACCEPTED",
        validUntil: quoteValidUntil,
        requiresCustomQuote: false,
      }).allowed
    ).toBe(true);

    // 4. Duplicate reference normalization + manual verification reconciliation
    expect(normalizePaymentReference("UTR 11-22-33")).toBe("UTR112233");
    const paidSummary = computeVerifiedAdvanceSummary(500_000, 1_000_000, [
      { state: "VERIFIED", reportedAmountPaise: 500_000, verifiedAmountPaise: 500_000 },
    ]);
    expect(paidSummary.advanceMet).toBe(true);

    // 5. Document release + render + exact-version approval
    expect(
      canReleaseDocumentForQuote({
        requestWorkflowState: "ACCEPTED",
        quoteState: "ACCEPTED",
        quoteRequiresCustomQuote: false,
        advanceMet: paidSummary.advanceMet,
      }).allowed
    ).toBe(true);

    const rendered = renderTemplateBlocks({
      blocks: DEFAULT_DRAFT_TEMPLATES.COMPACT_PROPOSAL.blocks,
      context: {
        document_code: "DOC-E2E-1",
        document_version: "1",
        issue_date: formatSingleSourceDate("2026-12-19T06:00:00Z"),
        quote_code: "QTE-E2E-1",
        quote_version: "1",
        client_name: "Studio E2E",
        client_code: "DEV-E2E00001",
        business_name: "Studio E2E",
        client_representative: "Owner E2E",
        client_email: "e2e@example.com",
        client_phone: "+91 9000000000",
        agency_name: "Bhargav Tech Solutions",
        agency_representative: "Kadali Bhargava Sri Ram",
        project_title: "Studio Site",
        development_total_inr: formatPaiseToINR(1_000_000),
        coupon_discount_inr: formatPaiseToINR(0),
        manual_discount_inr: formatPaiseToINR(0),
        advance_percentage: "50",
        advance_due_inr: formatPaiseToINR(500_000),
        verified_paid_inr: formatPaiseToINR(500_000),
        remaining_balance_inr: formatPaiseToINR(500_000),
        recurring_summary: "None",
        verified_payment_refs: "UTR112233",
        terms_version: "draft-v1",
        terms_summary: "Draft terms",
        phases_summary: "N/A",
        notice_banner: "SYNTHETIC",
      },
      language: "en",
      flags: { hasRecurring: false, hasDiscount: false, hasPhases: false },
    });
    expect(rendered.ok).toBe(true);

    expect(
      canClientApproveDocumentVersion({
        state: "PUBLISHED",
        isCurrentVersion: true,
        quoteState: "ACCEPTED",
        actualHash: "hash_v1",
        expectedHash: "hash_v1",
      }).allowed
    ).toBe(true);

    // 6. Concurrent activation race checks:
    // (a) Concurrent payment reversal invalidates activation eligibility
    const reversedBeforeActivate = evaluateProjectActivationEligibility({
      requestWorkflowState: "ACCEPTED",
      quoteVersionId: "qv1",
      quoteState: "ACCEPTED",
      quoteSuperseded: false,
      quoteRequiresCustomQuote: false,
      advanceDuePaise: 500_000,
      verifiedAdvancePaise: 0, // reversed right before activation!
      documentReleasedByAdmin: true,
      documentVersionId: "dv1",
      documentState: "APPROVED",
      documentIsCurrentVersion: true,
      documentSuperseded: false,
      documentQuoteVersionId: "qv1",
      approvalExistsOnCurrentVersion: true,
      existingProjectId: null,
    });
    expect(reversedBeforeActivate.eligible).toBe(false);

    // (b) Concurrent document supersession invalidates activation eligibility
    const docSupersededBeforeActivate = evaluateProjectActivationEligibility({
      requestWorkflowState: "ACCEPTED",
      quoteVersionId: "qv1",
      quoteState: "ACCEPTED",
      quoteSuperseded: false,
      quoteRequiresCustomQuote: false,
      advanceDuePaise: 500_000,
      verifiedAdvancePaise: 500_000,
      documentReleasedByAdmin: true,
      documentVersionId: "dv1",
      documentState: "APPROVED",
      documentIsCurrentVersion: false, // superseded concurrently!
      documentSuperseded: true,
      documentQuoteVersionId: "qv1",
      approvalExistsOnCurrentVersion: true,
      existingProjectId: null,
    });
    expect(docSupersededBeforeActivate.eligible).toBe(false);

    // (c) Post-activation payment reversal triggers ON_HOLD (never deletes)
    expect(
      evaluatePostActivationHold({
        currentProjectStatus: "ACTIVE",
        verifiedAdvancePaise: 0,
        advanceDuePaise: 500_000,
        hasOpenRevisionOnApprovedDoc: false,
      }).shouldHold
    ).toBe(true);
  });
});

describe("Phase 8.3 — Mandatory MongoDB unique index declarations", () => {
  it("declares unique indexes on critical identity, receipt, activation, idempotency & notification schemas", () => {
    const hasUniqueIndex = (
      indexes: Array<[Record<string, unknown>, Record<string, unknown>]>,
      keys: string[]
    ) =>
      indexes.some(
        ([spec, opts]) =>
          Boolean(opts?.unique) &&
          keys.every((k) => k in spec) &&
          Object.keys(spec).length === keys.length
      );

    expect(hasUniqueIndex(DevelopmentClient.schema.indexes(), ["email"])).toBe(true);
    expect(hasUniqueIndex(RequestVersion.schema.indexes(), ["requestId", "versionNumber"])).toBe(true);
    expect(hasUniqueIndex(OnboardingIdempotencyKey.schema.indexes(), ["key", "scope", "actorKey"])).toBe(true);
    expect(DevelopmentProject.schema.path("requestId").options.unique).toBe(true);
    expect(Receipt.schema.path("paymentEvidenceId").options.unique).toBe(true);
    expect(NotificationOutbox.schema.path("dedupKey").options.unique).toBe(true);
  });
});
