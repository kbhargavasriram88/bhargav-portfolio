import fs from "fs";
import path from "path";
import { describe, it, expect } from "vitest";
import {
  DEFAULT_DRAFT_TEMPLATES,
  canClientApproveDocumentVersion,
  canReleaseDocumentForQuote,
  formatPaiseToINR,
  formatSingleSourceDate,
  renderTemplateBlocks,
  type DocumentRenderContext,
} from "@/lib/onboarding/document-service";
import { generateBrandedProposalPdf } from "@/lib/onboarding/pdf-generator";
import { buildProposalHtml, escapeHtml } from "@/lib/onboarding/pdf-renderer";
import { computeSnapshotChecksum } from "@/lib/onboarding/codes";

const sampleCtx: DocumentRenderContext = {
  document_code: "DOC-20261219-TEST01",
  document_version: "1",
  issue_date: formatSingleSourceDate("2026-12-19T06:00:00Z"),
  quote_code: "QTE-20261219-TEST01",
  quote_version: "1",
  client_name: "Synthetic Studio Client",
  client_code: "DEV-TEST0001",
  business_name: "Synthetic Photography Studio",
  client_representative: "Ravi Kumar (Synthetic Owner)",
  client_email: "synthetic-client@example.com",
  client_phone: "+91 9000000001",
  agency_name: "Bhargav Tech Solutions",
  agency_representative: "Kadali Bhargava Sri Ram",
  project_title: "Portfolio & Booking Website (Test Data)",
  development_total_inr: formatPaiseToINR(900_000),
  coupon_discount_inr: formatPaiseToINR(100_000),
  manual_discount_inr: formatPaiseToINR(0),
  advance_percentage: "50",
  advance_due_inr: formatPaiseToINR(450_000),
  verified_paid_inr: formatPaiseToINR(450_000),
  remaining_balance_inr: formatPaiseToINR(450_000),
  recurring_summary: "Annual Hosting: ₹3,500 (Separate)",
  verified_payment_refs: "UTR-SYNTHETIC-0001",
  terms_version: "draft-v1",
  terms_summary: "Placeholder commercial terms for Gate G4/G5 review only.",
  phases_summary:
    "Phase 1: Public Website & Admissions (₹12,000)\nPhase 2: LMS Core Modules (₹5,000)\nPhase 3: Testing & Handover (₹3,000)",
  notice_banner: "SYNTHETIC SAMPLE — Not a real client agreement.",
};

const sampleCtxTelugu: DocumentRenderContext = {
  ...sampleCtx,
  business_name: "సింథటిక్ ఫోటోగ్రఫీ స్టూడియో (Synthetic Studio)",
  project_title: "వెబ్‌సైట్ & బుకింగ్ పోర్టల్ ప్రతిపాదన (₹9,000)",
  terms_summary:
    "భార్గవ్ టెక్ సొల్యూషన్స్ — వెబ్‌సైట్ ప్రాజెక్ట్ ప్రతిపాదన, ధృవీకరణ, సౌలభ్యాలు మరియు క్లయింట్ ఆమోదం. ఇది పరీక్ష డ్రాఫ్ట్ నిబంధనలు మాత్రమే.",
  phases_summary:
    "దశ 1: పబ్లిక్ వెబ్‌సైట్ & అడ్మిషన్లు (₹12,000)\nదశ 2: LMS మాడ్యూల్స్ & విద్యార్థి పోర్టల్ (₹5,000)\nదశ 3: పరీక్ష & తుది డెలివరీ (₹3,000)",
  notice_banner: "పరీక్ష నమూనా — ఇది అసలు చట్టపరమైన ఒప్పందం కాదు.",
};

describe("Phase 6 — Template validation, escaping, single-source dates & distinct parties", () => {
  it("formats INR paise and single-source dates consistently", () => {
    expect(formatPaiseToINR(900_000)).toBe("₹9,000");
    expect(formatPaiseToINR(450_050)).toBe("₹4,500.50");
    expect(sampleCtx.issue_date).toContain("2026");
  });

  it("safely escapes client HTML/script input and embeds local Noto fonts without external links", () => {
    expect(escapeHtml('<script>alert("xss")</script>')).toBe(
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;"
    );

    const { html, loadedFonts } = buildProposalHtml({
      documentCode: "DOC-XSS-1",
      versionNumber: 1,
      templateTitle: "Test <img src=x onerror=alert(1)>",
      issueDateFormatted: sampleCtx.issue_date,
      statusLabel: "DRAFT",
      clientName: "<b>Evil</b>",
      clientCode: "DEV-00000001",
      businessName: "Test Biz",
      clientRepresentative: "Client Rep",
      agencyName: "Bhargav Tech Solutions",
      agencyRepresentative: "Kadali Bhargava Sri Ram",
      quoteCode: "QTE-1",
      quoteVersionNumber: 1,
      blocks: [{ key: "b1", title: "Scope", body: "<script>bad()</script> ₹9,000 ప్రతిపాదన" }],
      contentHash: "a".repeat(64),
      isDraftOrPlaceholderTerms: true,
    });

    expect(html).not.toContain("<script>");
    expect(html).not.toContain("https://");
    expect(html).not.toContain("http://");
    expect(html).toContain("data:font/woff2;base64,");
    expect(loadedFonts.length).toBeGreaterThanOrEqual(2);
  });

  it("rejects disallowed placeholders and identical client/agency representatives", () => {
    const badTpl = renderTemplateBlocks({
      blocks: [
        {
          key: "bad",
          order: 1,
          title: { en: "Unsafe", te: "" },
          body: { en: "Secret: {{process.env.SECRET}}", te: "" },
        },
      ],
      context: sampleCtx,
      language: "en",
      flags: { hasRecurring: false, hasDiscount: false, hasPhases: false },
    });
    expect(badTpl.ok).toBe(false);
    expect(badTpl.errors.some((e) => e.includes("Disallowed placeholder"))).toBe(true);

    const sameRep = renderTemplateBlocks({
      blocks: DEFAULT_DRAFT_TEMPLATES.COMPACT_PROPOSAL.blocks,
      context: {
        ...sampleCtx,
        client_representative: sampleCtx.agency_representative,
      },
      language: "en",
      flags: { hasRecurring: false, hasDiscount: false, hasPhases: false },
    });
    expect(sameRep.ok).toBe(false);
    expect(sameRep.errors.some((e) => e.includes("distinct entities"))).toBe(true);
  });

  it("enforces verified advance gate before release and blocks stale/superseded/hash-mismatched approval", () => {
    expect(
      canReleaseDocumentForQuote({
        requestWorkflowState: "ACCEPTED",
        quoteState: "ACCEPTED",
        quoteRequiresCustomQuote: false,
        advanceMet: false,
      })
    ).toMatchObject({ allowed: false, code: "ADVANCE_NOT_VERIFIED" });

    expect(
      canReleaseDocumentForQuote({
        requestWorkflowState: "ACCEPTED",
        quoteState: "ACCEPTED",
        quoteRequiresCustomQuote: false,
        advanceMet: true,
      }).allowed
    ).toBe(true);

    expect(
      canClientApproveDocumentVersion({
        state: "SUPERSEDED",
        isCurrentVersion: false,
        quoteState: "ACCEPTED",
        actualHash: "abc123",
      })
    ).toMatchObject({ allowed: false, code: "DOCUMENT_STALE" });

    expect(
      canClientApproveDocumentVersion({
        state: "PUBLISHED",
        isCurrentVersion: true,
        quoteState: "ACCEPTED",
        expectedHash: "wrong_hash",
        actualHash: "abc123",
      })
    ).toMatchObject({ allowed: false, code: "DOCUMENT_STALE" });

    expect(
      canClientApproveDocumentVersion({
        state: "PUBLISHED",
        isCurrentVersion: true,
        quoteState: "ACCEPTED",
        expectedHash: "abc123",
        actualHash: "abc123",
      }).allowed
    ).toBe(true);
  });
});

describe("Phase 6 — Playwright/Chromium HTML-to-PDF generation (4 English & Telugu samples)", () => {
  it("generates all 4 sample PDFs with bundled Noto Sans + Noto Sans Telugu and INR symbol", async () => {
    const outDir = path.resolve(process.cwd(), "docs/onboarding/samples");
    fs.mkdirSync(outDir, { recursive: true });

    const specs: Array<{
      filename: string;
      templateKey: "COMPACT_PROPOSAL" | "DETAILED_PHASED_PROPOSAL";
      language: "en" | "te";
      ctx: DocumentRenderContext;
      docCode: string;
      title: string;
    }> = [
      {
        filename: "sample-compact-proposal-en.pdf",
        templateKey: "COMPACT_PROPOSAL",
        language: "en",
        ctx: sampleCtx,
        docCode: "DOC-20261219-CMP-EN",
        title: DEFAULT_DRAFT_TEMPLATES.COMPACT_PROPOSAL.name.en,
      },
      {
        filename: "sample-compact-proposal-te.pdf",
        templateKey: "COMPACT_PROPOSAL",
        language: "te",
        ctx: sampleCtxTelugu,
        docCode: "DOC-20261219-CMP-TE",
        title: DEFAULT_DRAFT_TEMPLATES.COMPACT_PROPOSAL.name.te,
      },
      {
        filename: "sample-detailed-phased-proposal-en.pdf",
        templateKey: "DETAILED_PHASED_PROPOSAL",
        language: "en",
        ctx: sampleCtx,
        docCode: "DOC-20261219-DET-EN",
        title: DEFAULT_DRAFT_TEMPLATES.DETAILED_PHASED_PROPOSAL.name.en,
      },
      {
        filename: "sample-detailed-phased-proposal-te.pdf",
        templateKey: "DETAILED_PHASED_PROPOSAL",
        language: "te",
        ctx: sampleCtxTelugu,
        docCode: "DOC-20261219-DET-TE",
        title: DEFAULT_DRAFT_TEMPLATES.DETAILED_PHASED_PROPOSAL.name.te,
      },
    ];

    for (const s of specs) {
      const rendered = renderTemplateBlocks({
        blocks: DEFAULT_DRAFT_TEMPLATES[s.templateKey].blocks,
        context: { ...s.ctx, document_code: s.docCode },
        language: s.language,
        flags: {
          hasRecurring: true,
          hasDiscount: s.templateKey === "COMPACT_PROPOSAL",
          hasPhases: s.templateKey === "DETAILED_PHASED_PROPOSAL",
        },
      });
      expect(rendered.ok, `Render failed for ${s.filename}: ${rendered.errors.join("; ")}`).toBe(true);

      const contentHash = computeSnapshotChecksum(rendered.renderedBlocks);
      const pdf = await generateBrandedProposalPdf({
        documentCode: s.docCode,
        versionNumber: 1,
        templateTitle: s.title,
        issueDateFormatted: s.ctx.issue_date,
        statusLabel: "PUBLISHED (SAMPLE)",
        clientName: s.ctx.client_name,
        clientCode: s.ctx.client_code,
        businessName: s.ctx.business_name,
        clientRepresentative: s.ctx.client_representative,
        agencyName: s.ctx.agency_name,
        agencyRepresentative: s.ctx.agency_representative,
        quoteCode: s.ctx.quote_code,
        quoteVersionNumber: 1,
        blocks: rendered.renderedBlocks,
        contentHash,
        isDraftOrPlaceholderTerms: true,
        approvalFooter: {
          typedName: s.ctx.client_representative,
          typedRole: "Authorized Representative",
          actedAtIso: "2026-12-19T06:00:00Z",
          outcome: "APPROVED",
        },
      });

      expect(pdf.buffer.subarray(0, 5).toString("ascii")).toBe("%PDF-");
      expect(pdf.pageCount).toBeGreaterThanOrEqual(1);
      expect(pdf.sha256).toMatch(/^[a-f0-9]{64}$/);
      expect(pdf.fontEngine.supportsInrSymbol).toBe(true);
      expect(pdf.fontEngine.teluguShapingVerified).toBe(true);

      fs.writeFileSync(path.join(outDir, s.filename), pdf.buffer);
    }
  }, 60_000);
});
