import type {
  DocumentTemplateBlock,
  DocumentTemplateKey,
} from "@/models/onboarding/documents";
import type { DocumentVersionState, LocalizedText } from "@/lib/onboarding/types";

/**
 * Strict allowlist of template placeholders (SRS §8.3).
 * Never executes arbitrary scripts or code.
 */
export const ALLOWED_DOCUMENT_PLACEHOLDERS = [
  "document_code",
  "document_version",
  "issue_date",
  "quote_code",
  "quote_version",
  "client_name",
  "client_code",
  "business_name",
  "client_representative",
  "client_email",
  "client_phone",
  "agency_name",
  "agency_representative",
  "project_title",
  "development_total_inr",
  "coupon_discount_inr",
  "manual_discount_inr",
  "advance_percentage",
  "advance_due_inr",
  "verified_paid_inr",
  "remaining_balance_inr",
  "recurring_summary",
  "verified_payment_refs",
  "terms_version",
  "terms_summary",
  "phases_summary",
  "notice_banner",
] as const;

export const ALLOWED_PLACEHOLDER_SET = new Set<string>(
  ALLOWED_DOCUMENT_PLACEHOLDERS
);

const TOKEN_REGEX = /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g;

export interface DocumentRenderContext {
  document_code: string;
  document_version: string;
  issue_date: string;
  quote_code: string;
  quote_version: string;
  client_name: string;
  client_code: string;
  business_name: string;
  client_representative: string;
  client_email: string;
  client_phone: string;
  agency_name: string;
  agency_representative: string;
  project_title: string;
  development_total_inr: string;
  coupon_discount_inr: string;
  manual_discount_inr: string;
  advance_percentage: string;
  advance_due_inr: string;
  verified_paid_inr: string;
  remaining_balance_inr: string;
  recurring_summary: string;
  verified_payment_refs: string;
  terms_version: string;
  terms_summary: string;
  phases_summary: string;
  notice_banner: string;
}

export function formatPaiseToINR(paise: number): string {
  const rupees = paise / 100;
  return `₹${rupees.toLocaleString("en-IN", {
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatSingleSourceDate(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) {
    throw new Error(`Invalid issue date: ${isoDate}`);
  }
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

/**
 * Validates that a template block uses ONLY allowlisted placeholders and detects missing values.
 */
export function extractPlaceholders(text: string): string[] {
  const found = new Set<string>();
  let match: RegExpExecArray | null;
  const regex = new RegExp(TOKEN_REGEX.source, "g");
  while ((match = regex.exec(text)) !== null) {
    found.add(match[1]);
  }
  return [...found];
}

export function renderTemplateBlocks(params: {
  blocks: DocumentTemplateBlock[];
  context: DocumentRenderContext;
  language: "en" | "te" | "bilingual";
  flags: {
    hasRecurring: boolean;
    hasDiscount: boolean;
    hasPhases: boolean;
  };
}): {
  ok: boolean;
  errors: string[];
  renderedBlocks: Array<{ key: string; title: string; body: string }>;
} {
  const errors: string[] = [];
  const ctxRecord = params.context as unknown as Record<string, string>;

  // Safeguard from Reference Anantha PDF: client representative and agency representative must be distinct
  if (
    params.context.client_representative.trim().toLowerCase() ===
    params.context.agency_representative.trim().toLowerCase()
  ) {
    errors.push(
      "Client representative and agency representative must be distinct entities."
    );
  }

  const pick = (t: LocalizedText): string => {
    if (params.language === "te") return t.te?.trim() ? t.te : t.en;
    if (params.language === "bilingual" && t.te?.trim()) {
      return `${t.en}\n${t.te}`;
    }
    return t.en;
  };

  const replaceTokens = (raw: string, blockKey: string): string => {
    return raw.replace(TOKEN_REGEX, (_full, key: string) => {
      if (!ALLOWED_PLACEHOLDER_SET.has(key)) {
        errors.push(`Disallowed placeholder '{{${key}}}' in block '${blockKey}'.`);
        return `{{${key}}}`;
      }
      const val = ctxRecord[key];
      if (val === undefined || val === null) {
        errors.push(`Missing value for placeholder '{{${key}}}' in block '${blockKey}'.`);
        return "";
      }
      return String(val);
    });
  };

  const sorted = [...params.blocks].sort((a, b) => a.order - b.order);
  const renderedBlocks: Array<{ key: string; title: string; body: string }> = [];

  for (const block of sorted) {
    if (block.includeWhen === "HAS_RECURRING" && !params.flags.hasRecurring) continue;
    if (block.includeWhen === "HAS_DISCOUNT" && !params.flags.hasDiscount) continue;
    if (block.includeWhen === "HAS_PHASES" && !params.flags.hasPhases) continue;

    const title = replaceTokens(pick(block.title), block.key);
    const body = replaceTokens(pick(block.body), block.key);

    if (/\{\{.*?\}\}/.test(title) || /\{\{.*?\}\}/.test(body)) {
      errors.push(`Unresolved placeholder remains in block '${block.key}'.`);
    }

    renderedBlocks.push({ key: block.key, title, body });
  }

  return {
    ok: errors.length === 0,
    errors,
    renderedBlocks,
  };
}

// ── Release & Approval Guards ───────────────────────────────────────────────

export function canReleaseDocumentForQuote(params: {
  requestWorkflowState: string;
  quoteState: string;
  quoteRequiresCustomQuote: boolean;
  quoteSupersededByVersionId?: string | null;
  advanceMet: boolean;
}): { allowed: boolean; code?: string; message?: string } {
  if (params.quoteState !== "ACCEPTED" || params.quoteSupersededByVersionId) {
    return {
      allowed: false,
      code: "QUOTE_SUPERSEDED",
      message: "Documents can only be released for the current accepted quotation version.",
    };
  }
  if (params.quoteRequiresCustomQuote) {
    return {
      allowed: false,
      code: "UNPRICED_FEATURE",
      message: "Unresolved custom pricing blocks document release.",
    };
  }
  if (!params.advanceMet) {
    return {
      allowed: false,
      code: "ADVANCE_NOT_VERIFIED",
      message:
        "Required advance payment must be manually verified before releasing project documents.",
    };
  }
  if (params.requestWorkflowState === "CANCELLED" || params.requestWorkflowState === "REJECTED") {
    return {
      allowed: false,
      code: "CONFLICT",
      message: "Documents cannot be released for a cancelled or rejected request.",
    };
  }
  return { allowed: true };
}

export function canClientApproveDocumentVersion(params: {
  state: DocumentVersionState;
  supersededByVersionId?: string | null;
  isCurrentVersion: boolean;
  quoteState: string;
  quoteSupersededByVersionId?: string | null;
  expectedHash?: string;
  actualHash: string;
}): { allowed: boolean; code?: string; message?: string } {
  if (!params.isCurrentVersion || params.state === "SUPERSEDED" || params.supersededByVersionId) {
    return {
      allowed: false,
      code: "DOCUMENT_STALE",
      message: "This document version has been superseded. Please review the latest published version.",
    };
  }
  if (params.quoteState !== "ACCEPTED" || params.quoteSupersededByVersionId) {
    return {
      allowed: false,
      code: "QUOTE_SUPERSEDED",
      message: "The underlying quotation version is no longer current.",
    };
  }
  if (params.state === "APPROVED") {
    return {
      allowed: false,
      code: "CONFLICT",
      message: "This document version has already been approved.",
    };
  }
  if (params.state !== "PUBLISHED") {
    return {
      allowed: false,
      code: "DOCUMENT_STALE",
      message: `Only PUBLISHED document versions can be approved (current: ${params.state}).`,
    };
  }
  if (params.expectedHash && params.expectedHash !== params.actualHash) {
    return {
      allowed: false,
      code: "DOCUMENT_STALE",
      message: "Document content hash mismatch. Reload the latest version before approving.",
    };
  }
  return { allowed: true };
}

// ── Default Draft Templates (Placeholders Only — SRS §8.2) ──────────────────

export const DEFAULT_DRAFT_TEMPLATES: Record<
  "COMPACT_PROPOSAL" | "DETAILED_PHASED_PROPOSAL",
  {
    name: LocalizedText;
    description: LocalizedText;
    blocks: DocumentTemplateBlock[];
  }
> = {
  COMPACT_PROPOSAL: {
    name: {
      en: "Compact Project Proposal & Client Approval Agreement (Draft)",
      te: "సంక్షిప్త ప్రాజెక్ట్ ప్రతిపాదన & క్లయింట్ ఆమోద ఒప్పందం (డ్రాఫ్ట్)",
    },
    description: {
      en: "4-part compact agreement for business websites. Uses draft/placeholder terms pending owner review.",
      te: "వ్యాపార వెబ్‌సైట్ల కోసం సంక్షిప్త ప్రతిపాదన.",
    },
    blocks: [
      {
        key: "header_meta",
        order: 1,
        title: { en: "Project Metadata & Reference", te: "ప్రాజెక్ట్ వివరాలు & రిఫరెన్స్" },
        body: {
          en: "Document: {{document_code}} (v{{document_version}})\nIssue Date: {{issue_date}}\nQuotation: {{quote_code}} (v{{quote_version}})\nNotice: {{notice_banner}}",
          te: "డాక్యుమెంట్: {{document_code}} (v{{document_version}})\nతేదీ: {{issue_date}}\nకొటేషన్: {{quote_code}} (v{{quote_version}})\nగమనిక: {{notice_banner}}",
        },
        includeWhen: "ALWAYS",
      },
      {
        key: "parties",
        order: 2,
        title: { en: "Client & Agency Parties", te: "క్లయింట్ & ఏజెన్సీ వివరాలు" },
        body: {
          en: "Client / Business: {{client_name}} / {{business_name}} ({{client_code}})\nClient Representative: {{client_representative}}\nContact: {{client_email}} | {{client_phone}}\nAgency: {{agency_name}}\nAgency Representative: {{agency_representative}}",
          te: "క్లయింట్: {{client_name}} / {{business_name}} ({{client_code}})\nక్లయింట్ ప్రతినిధి: {{client_representative}}\nసంప్రదింపు: {{client_email}} | {{client_phone}}\nఏజెన్సీ: {{agency_name}}\nఏజెన్సీ ప్రతినిధి: {{agency_representative}}",
        },
        includeWhen: "ALWAYS",
      },
      {
        key: "scope_summary",
        order: 3,
        title: { en: "Project Scope & Objectives", te: "ప్రాజెక్ట్ పరిధి & లక్ష్యాలు" },
        body: {
          en: "Project Title: {{project_title}}\nThis proposal covers the accepted scope snapshot associated with quotation {{quote_code}} v{{quote_version}}. Any changes outside the approved scope require a formal Change Request.",
          te: "ప్రాజెక్ట్ పేరు: {{project_title}}\nకొటేషన్ {{quote_code}} v{{quote_version}} ప్రకారం ఆమోదించబడిన ఫీచర్లు మాత్రమే ఈ ప్రతిపాదనలో ఉన్నాయి.",
        },
        includeWhen: "ALWAYS",
      },
      {
        key: "commercial_summary",
        order: 4,
        title: { en: "Commercial Summary & Verified Payment", te: "వాణిజ్య సారాంశం & ధృవీకరించిన చెల్లింపు" },
        body: {
          en: "Final Development Total: {{development_total_inr}}\nAdvance Required ({{advance_percentage}}%): {{advance_due_inr}}\nVerified Advance Received: {{verified_paid_inr}} (Ref: {{verified_payment_refs}})\nRemaining Balance: {{remaining_balance_inr}}",
          te: "తుది డెవలప్‌మెంట్ మొత్తం: {{development_total_inr}}\nఅడ్వాన్స్ ({{advance_percentage}}%): {{advance_due_inr}}\nధృవీకరించిన అడ్వాన్స్: {{verified_paid_inr}} (రిఫరెన్స్: {{verified_payment_refs}})\nమిగిలిన బ్యాలెన్స్: {{remaining_balance_inr}}",
        },
        includeWhen: "ALWAYS",
      },
      {
        key: "discounts",
        order: 5,
        title: { en: "Approved Discounts", te: "ఆమోదించిన డిస్కౌంట్లు" },
        body: {
          en: "Coupon Discount: {{coupon_discount_inr}}\nManual Adjustment: {{manual_discount_inr}}",
          te: "కూపన్ డిస్కౌంట్: {{coupon_discount_inr}}\nమాన్యువల్ సర్దుబాటు: {{manual_discount_inr}}",
        },
        includeWhen: "HAS_DISCOUNT",
      },
      {
        key: "recurring",
        order: 6,
        title: { en: "Separate Recurring / Third-Party Charges", te: "ప్రత్యేక పునరావృత / థర్డ్-పార్టీ ఛార్జీలు" },
        body: {
          en: "{{recurring_summary}}",
          te: "{{recurring_summary}}",
        },
        includeWhen: "HAS_RECURRING",
      },
      {
        key: "terms_authorization",
        order: 7,
        title: { en: "Terms & Client Authorization", te: "నిబంధనలు & క్లయింట్ ఆమోదం" },
        body: {
          en: "Terms Version: {{terms_version}}\n{{terms_summary}}\nClient approval recorded inside the application constitutes electronic approval evidence for this exact version and does not assert formal statutory legal sufficiency.",
          te: "నిబంధనల వెర్షన్: {{terms_version}}\n{{terms_summary}}",
        },
        includeWhen: "ALWAYS",
      },
    ],
  },
  DETAILED_PHASED_PROPOSAL: {
    name: {
      en: "Detailed Phased Website / Web Application Proposal (Draft)",
      te: "వివరణాత్మక దశలవారీ వెబ్‌సైట్ / LMS ప్రతిపాదన (డ్రాఫ్ట్)",
    },
    description: {
      en: "Extended modular phased proposal for education/LMS or complex multi-module platforms. Uses draft/placeholder terms.",
      te: "విద్య/LMS మరియు పెద్ద వెబ్ అప్లికేషన్ల కోసం వివరణాత్మక ప్రతిపాదన.",
    },
    blocks: [
      {
        key: "exec_summary",
        order: 1,
        title: { en: "Executive Summary & Reference", te: "కార్యనిర్వాహక సారాంశం" },
        body: {
          en: "Document: {{document_code}} (v{{document_version}}) | Issue Date: {{issue_date}}\nProject: {{project_title}}\nClient: {{client_name}} ({{business_name}}, {{client_code}})\nClient Representative: {{client_representative}} | Agency Representative: {{agency_representative}}\n{{notice_banner}}",
          te: "డాక్యుమెంట్: {{document_code}} (v{{document_version}}) | తేదీ: {{issue_date}}\nప్రాజెక్ట్: {{project_title}}\nక్లయింట్: {{client_name}} ({{business_name}}, {{client_code}})",
        },
        includeWhen: "ALWAYS",
      },
      {
        key: "phased_plan",
        order: 2,
        title: { en: "Phased Delivery & Milestones", te: "దశలవారీ డెలివరీ & మైలురాళ్ళు" },
        body: {
          en: "{{phases_summary}}",
          te: "{{phases_summary}}",
        },
        includeWhen: "HAS_PHASES",
      },
      {
        key: "commercial_milestones",
        order: 3,
        title: { en: "Project Cost & Verified Payment Schedule", te: "ప్రాజెక్ట్ వ్యయం & చెల్లింపు షెడ్యూల్" },
        body: {
          en: "Quotation: {{quote_code}} v{{quote_version}}\nFinal Development Total: {{development_total_inr}}\nAdvance ({{advance_percentage}}%): {{advance_due_inr}}\nVerified Received: {{verified_paid_inr}} (Ref: {{verified_payment_refs}})\nRemaining Balance: {{remaining_balance_inr}}\nRecurring / Pass-Through: {{recurring_summary}}",
          te: "కొటేషన్: {{quote_code}} v{{quote_version}}\nతుది మొత్తం: {{development_total_inr}}\nఅడ్వాన్స్ ({{advance_percentage}}%): {{advance_due_inr}}\nధృవీకరించిన మొత్తం: {{verified_paid_inr}}\nమిగిలిన బ్యాలెన్స్: {{remaining_balance_inr}}",
        },
        includeWhen: "ALWAYS",
      },
      {
        key: "acceptance_terms",
        order: 4,
        title: { en: "Responsibilities, Terms & Acceptance", te: "బాధ్యతలు, నిబంధనలు & ఆమోదం" },
        body: {
          en: "Terms Version: {{terms_version}}\n{{terms_summary}}\nNote: All phase totals reconcile to the accepted quotation snapshot. Formal agreement terms require review by authorized business/legal parties.",
          te: "నిబంధనల వెర్షన్: {{terms_version}}\n{{terms_summary}}",
        },
        includeWhen: "ALWAYS",
      },
    ],
  },
};
