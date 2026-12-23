import { defaultPdfRenderer } from "@/lib/onboarding/pdf-renderer";

export interface BrandedPdfInput {
  documentCode: string;
  versionNumber: number;
  templateTitle: string;
  issueDateFormatted: string;
  statusLabel: string;
  clientName: string;
  clientCode: string;
  businessName: string;
  clientRepresentative: string;
  agencyName: string;
  agencyRepresentative: string;
  quoteCode: string;
  quoteVersionNumber: number;
  blocks: Array<{ key: string; title: string; body: string }>;
  contentHash: string;
  isDraftOrPlaceholderTerms: boolean;
  approvalFooter?: {
    typedName: string;
    typedRole: string;
    actedAtIso: string;
    outcome: "APPROVED" | "REVISION_REQUESTED";
  } | null;
}

export interface GeneratedPdfResult {
  buffer: Buffer;
  sha256: string;
  pageCount: number;
  fontEngine: {
    latinFont: string;
    supportsInrSymbol: boolean;
    teluguShapingVerified: boolean;
    warning?: string;
  };
}

/**
 * Generates a branded A4 PDF using the configured PdfRenderer (Playwright/Chromium
 * with bundled Noto Sans & Noto Sans Telugu for reliable HarfBuzz shaping and INR rendering).
 */
export async function generateBrandedProposalPdf(
  input: BrandedPdfInput
): Promise<GeneratedPdfResult> {
  return defaultPdfRenderer.renderProposalPdf(input);
}
