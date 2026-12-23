import zlib from "zlib";
import { validateQuestionnaireGraph } from "@/lib/onboarding/rule-engine";
import type {
  QuestionnaireQuestion,
  QuestionnaireSection,
} from "@/models/onboarding/taxonomy";
import type {
  BillingGroup,
  FeatureCategory,
  PricingMode,
  RecurringPeriod,
} from "@/models/onboarding/commercial";

export type BulkImportTarget = "taxonomy" | "questionnaire" | "catalog" | "pricing";

export interface ParsedTaxonomyPayload {
  categories: Array<{
    key: string;
    name: { en: string; te: string };
    description: { en: string; te: string };
    sortOrder: number;
    isOther: boolean;
  }>;
  types: Array<{
    categoryKey: string;
    key: string;
    name: { en: string; te: string };
    description: { en: string; te: string };
    sortOrder: number;
    requiresCustomDetails: boolean;
    defaultTemplateKey: "COMPACT_PROPOSAL" | "DETAILED_PHASED_PROPOSAL";
  }>;
}

export interface ParsedQuestionnairePayload {
  sections: QuestionnaireSection[];
  questions: QuestionnaireQuestion[];
}

export interface ParsedCatalogFeature {
  key: string;
  category: FeatureCategory;
  billingGroup: BillingGroup;
  name: { en: string; te: string };
  description: { en: string; te: string };
  isRequired: boolean;
  isRecommended: boolean;
  isDefaultSelected: boolean;
  dependencyKeys: string[];
  sortOrder: number;
}

export interface ParsedPricingRule {
  featureKey: string;
  mode: PricingMode;
  scope: "GLOBAL" | "BUSINESS_TYPE";
  businessTypeKey: string | null;
  tierKey: string | null;
  amountPaise: number | null;
  recurringPeriod: RecurringPeriod;
  discountEligible: boolean;
  includedInBase: boolean;
}

export interface BulkParseResult {
  ok: boolean;
  target: BulkImportTarget;
  sourceFormat: "json" | "csv" | "pdf" | "text";
  extractedTextPreview: string;
  warnings: string[];
  errors: string[];
  counts: Record<string, number>;
  taxonomy?: ParsedTaxonomyPayload;
  questionnaire?: ParsedQuestionnairePayload;
  catalog?: ParsedCatalogFeature[];
  pricing?: ParsedPricingRule[];
}

const VALID_CATEGORIES = new Set<FeatureCategory>([
  "base",
  "page",
  "function",
  "design",
  "integration",
  "infrastructure",
  "maintenance",
]);

const VALID_BILLING = new Set<BillingGroup>([
  "ONE_TIME_DEVELOPMENT",
  "RECURRING_INFRASTRUCTURE",
  "RECURRING_MAINTENANCE",
  "PASS_THROUGH",
]);

const VALID_PRICING_MODES = new Set<PricingMode>([
  "FIXED",
  "FREE",
  "QUANTITY",
  "TIER",
  "CUSTOM",
  "RECURRING",
]);

const VALID_INPUT_TYPES = new Set<QuestionnaireQuestion["inputType"]>([
  "short_text",
  "long_text",
  "integer",
  "decimal",
  "yes_no",
  "single_select",
  "multi_select",
  "checkbox",
  "radio",
  "date",
  "url",
]);

export function slugifyKey(raw: string, separator: "-" | "_" = "-"): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, separator)
    .replace(new RegExp(`^${separator}+|${separator}+$`, "g"), "")
    .slice(0, 60);
  return cleaned || `item${separator}${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Lightweight, zero-dependency PDF text extractor.
 * Decompresses FlateDecode streams with Node zlib and extracts PDF text operators (Tj / TJ).
 * Never executes arbitrary code or external binaries.
 */
export function extractTextFromPdfBuffer(buffer: Buffer): string {
  const raw = buffer.toString("latin1");
  const chunks: string[] = [];

  const collectTextOps = (streamText: string) => {
    // Match (text) Tj
    const tjRegex = /\(([^()]*)\)\s*Tj/g;
    let m: RegExpExecArray | null;
    while ((m = tjRegex.exec(streamText)) !== null) {
      const cleaned = m[1]
        .replace(/\\n/g, "\n")
        .replace(/\\r/g, "")
        .replace(/\\t/g, " ")
        .replace(/\\\(/g, "(")
        .replace(/\\\)/g, ")")
        .replace(/\\\\/g, "\\");
      if (cleaned.trim()) chunks.push(cleaned);
    }

    // Match [(a) -10 (b)] TJ
    const tjArrRegex = /\[([^\]]+)\]\s*TJ/g;
    while ((m = tjArrRegex.exec(streamText)) !== null) {
      const inner = m[1];
      const parts: string[] = [];
      const partRx = /\(([^()]*)\)/g;
      let pm: RegExpExecArray | null;
      while ((pm = partRx.exec(inner)) !== null) {
        parts.push(
          pm[1]
            .replace(/\\\(/g, "(")
            .replace(/\\\)/g, ")")
            .replace(/\\\\/g, "\\")
        );
      }
      const joined = parts.join("").trim();
      if (joined) chunks.push(joined);
    }
  };

  // Decompress FlateDecode streams
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let sm: RegExpExecArray | null;
  while ((sm = streamRegex.exec(raw)) !== null) {
    const streamBytes = Buffer.from(sm[1], "latin1");
    try {
      const inflated = zlib.inflateSync(streamBytes).toString("utf8");
      collectTextOps(inflated);
    } catch {
      // Uncompressed stream fallback
      collectTextOps(sm[1]);
    }
  }

  // Also check top-level uncompressed text operators
  if (chunks.length === 0) {
    collectTextOps(raw);
  }

  return chunks
    .join("\n")
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * RFC-4180 compliant CSV parser (handles quoted fields & commas).
 */
export function parseCsvRows(csvText: string): Array<Record<string, string>> {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  const text = csvText.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((cols) => {
    const rec: Record<string, string> = {};
    headers.forEach((h, idx) => {
      rec[h] = cols[idx] ?? "";
    });
    return rec;
  });
}

function parseBool(v: unknown): boolean {
  if (typeof v === "boolean") return v;
  const s = String(v || "").trim().toLowerCase();
  return s === "true" || s === "yes" || s === "1";
}

function parseQuestionnaireFromFreeText(text: string): {
  sections: QuestionnaireSection[];
  questions: QuestionnaireQuestion[];
  warnings: string[];
} {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const sections: QuestionnaireSection[] = [];
  const questions: QuestionnaireQuestion[] = [];
  const warnings: string[] = [];

  let currentSectionKey = "imported_requirements";
  const ensureDefaultSection = () => {
    if (sections.length === 0) {
      sections.push({
        key: currentSectionKey,
        title: { en: "Imported Requirements", te: "" },
        order: 1,
      });
    }
  };

  const usedKeys = new Set<string>();
  const uniqueKey = (base: string) => {
    let k = slugifyKey(base, "_");
    let n = 2;
    while (usedKeys.has(k)) {
      k = `${slugifyKey(base, "_")}_${n++}`;
    }
    usedKeys.add(k);
    return k;
  };

  for (const line of lines) {
    // Heading line -> Section
    if (/^#{1,3}\s+/.test(line) || /^section\s*:/i.test(line)) {
      const title = line.replace(/^#{1,3}\s+/, "").replace(/^section\s*:\s*/i, "").trim();
      if (title.length >= 2) {
        currentSectionKey = uniqueKey(title);
        sections.push({
          key: currentSectionKey,
          title: { en: title, te: "" },
          order: sections.length + 1,
        });
      }
      continue;
    }

    // Question line: ends with ? OR starts with bullet / number / Q:
    const isQuestionLine =
      line.endsWith("?") ||
      /^(?:q\d*[:.)]|[-*•]|\d+[.)])\s+/i.test(line);

    if (!isQuestionLine) continue;

    ensureDefaultSection();
    let cleaned = line.replace(/^(?:q\d*[:.)]|[-*•]|\d+[.)])\s+/i, "").trim();
    if (cleaned.length < 4) continue;

    // Extract inline options in brackets: e.g. "Menu type? [Digital, PDF, Both]"
    let options: Array<{ value: string; label: { en: string; te: string } }> = [];
    const optMatch = cleaned.match(/\[([^\]]+)\]\s*$/);
    if (optMatch) {
      cleaned = cleaned.replace(/\[([^\]]+)\]\s*$/, "").trim();
      options = optMatch[1]
        .split(/[,|;]/)
        .map((o) => o.trim())
        .filter(Boolean)
        .map((o) => ({ value: slugifyKey(o, "_"), label: { en: o, te: "" } }));
    }

    const isRequired = /\(required\)|\*$/i.test(cleaned);
    cleaned = cleaned.replace(/\(required\)|\*$/i, "").trim();

    let inputType: QuestionnaireQuestion["inputType"] = "short_text";
    if (options.length > 0) {
      inputType = /multiple|which|select all|services|offer/i.test(cleaned)
        ? "checkbox"
        : "single_select";
    } else if (/^(do you|does|should|need|would you|are you|will you|want)/i.test(cleaned)) {
      inputType = "yes_no";
    } else if (/how many|count|number of|years/i.test(cleaned)) {
      inputType = "integer";
    } else if (/describe|details|explain|notes|goals/i.test(cleaned)) {
      inputType = "long_text";
    }

    questions.push({
      key: uniqueKey(cleaned.slice(0, 40)),
      sectionKey: currentSectionKey,
      order: questions.length + 1,
      title: { en: cleaned, te: "" },
      inputType,
      options: options.length > 0 ? options : undefined,
      validation: { required: isRequired },
      featureMappings: [],
    });
  }

  if (questions.length === 0) {
    warnings.push(
      "No questions detected automatically. Format lines with '?' or numbered bullets (1. Question? [Opt A, Opt B]) or upload JSON/CSV."
    );
  }

  return { sections, questions, warnings };
}

export function parseBulkOnboardingInput(params: {
  target: BulkImportTarget;
  fileName?: string;
  mimeType?: string;
  rawText?: string;
  pdfBuffer?: Buffer;
}): BulkParseResult {
  const warnings: string[] = [];
  const errors: string[] = [];
  const nameLower = (params.fileName || "").toLowerCase();

  let sourceFormat: BulkParseResult["sourceFormat"] = "text";
  let text = params.rawText || "";

  if (params.pdfBuffer || nameLower.endsWith(".pdf") || params.mimeType === "application/pdf") {
    sourceFormat = "pdf";
    if (params.pdfBuffer) {
      text = extractTextFromPdfBuffer(params.pdfBuffer);
    }
    if (!text.trim()) {
      errors.push(
        "Could not extract readable text from this PDF (it may be a scanned image-only PDF). Export as selectable PDF, CSV, JSON, or TXT."
      );
      return {
        ok: false,
        target: params.target,
        sourceFormat,
        extractedTextPreview: "",
        warnings,
        errors,
        counts: {},
      };
    }
  } else if (
    nameLower.endsWith(".json") ||
    params.mimeType === "application/json" ||
    text.trim().startsWith("{") ||
    text.trim().startsWith("[")
  ) {
    sourceFormat = "json";
  } else if (nameLower.endsWith(".csv") || params.mimeType === "text/csv") {
    sourceFormat = "csv";
  }

  const preview = text.slice(0, 1200);

  // ── 1. QUESTIONNAIRE ───────────────────────────────────────────────────────
  if (params.target === "questionnaire") {
    let sections: QuestionnaireSection[] = [];
    let questions: QuestionnaireQuestion[] = [];

    if (sourceFormat === "json") {
      try {
        const parsed = JSON.parse(text);
        sections = Array.isArray(parsed.sections) ? parsed.sections : [];
        questions = Array.isArray(parsed.questions) ? parsed.questions : [];
        if (sections.length === 0 && questions.length > 0) {
          sections = [{ key: "general", title: { en: "General Requirements", te: "" }, order: 1 }];
        }
      } catch {
        errors.push("Invalid JSON syntax for questionnaire.");
      }
    } else if (sourceFormat === "csv") {
      const rows = parseCsvRows(text);
      const secMap = new Map<string, QuestionnaireSection>();
      rows.forEach((r, idx) => {
        const secKey = slugifyKey(r.sectionKey || r.sectionTitleEn || "general", "_");
        if (!secMap.has(secKey)) {
          secMap.set(secKey, {
            key: secKey,
            title: { en: r.sectionTitleEn || secKey, te: r.sectionTitleTe || "" },
            order: secMap.size + 1,
          });
        }
        const rawType = (r.inputType || "short_text").trim() as QuestionnaireQuestion["inputType"];
        const inputType = VALID_INPUT_TYPES.has(rawType) ? rawType : "short_text";
        const opts = (r.options || "")
          .split("|")
          .map((o) => o.trim())
          .filter(Boolean)
          .map((o) => {
            const [val, en, te] = o.split(":");
            return {
              value: slugifyKey(val || en || o, "_"),
              label: { en: (en || val || o).trim(), te: (te || "").trim() },
            };
          });

        questions.push({
          key: slugifyKey(r.key || r.titleEn || `q_${idx + 1}`, "_"),
          sectionKey: secKey,
          order: Number(r.order) || idx + 1,
          title: { en: r.titleEn || r.key || `Question ${idx + 1}`, te: r.titleTe || "" },
          inputType,
          options: opts.length > 0 ? opts : undefined,
          validation: { required: parseBool(r.required) },
          visibilityRule: r.visibilityField
            ? {
                field: r.visibilityField.trim(),
                op: "eq",
                value:
                  r.visibilityValue === "true"
                    ? true
                    : r.visibilityValue === "false"
                    ? false
                    : r.visibilityValue || true,
              }
            : null,
          featureMappings: r.recommendFeatureKey
            ? [
                {
                  when: {
                    field: slugifyKey(r.key || r.titleEn || `q_${idx + 1}`, "_"),
                    op: "eq",
                    value: true,
                  },
                  featureKey: r.recommendFeatureKey.trim().toLowerCase(),
                  mode: "RECOMMENDED",
                },
              ]
            : [],
        });
      });
      sections = Array.from(secMap.values());
    } else {
      const extracted = parseQuestionnaireFromFreeText(text);
      sections = extracted.sections;
      questions = extracted.questions;
      warnings.push(...extracted.warnings);
    }

    if (questions.length > 0) {
      const check = validateQuestionnaireGraph(sections, questions);
      if (!check.valid) {
        errors.push(...check.errors.map((e) => e.message));
      }
    } else if (errors.length === 0) {
      errors.push("No valid questions found in the uploaded file.");
    }

    return {
      ok: errors.length === 0,
      target: "questionnaire",
      sourceFormat,
      extractedTextPreview: preview,
      warnings,
      errors,
      counts: { sections: sections.length, questions: questions.length },
      questionnaire: { sections, questions },
    };
  }

  // ── 2. TAXONOMY ────────────────────────────────────────────────────────────
  if (params.target === "taxonomy") {
    const categories: ParsedTaxonomyPayload["categories"] = [];
    const types: ParsedTaxonomyPayload["types"] = [];

    if (sourceFormat === "json") {
      try {
        const parsed = JSON.parse(text);
        for (const c of parsed.categories || []) {
          categories.push({
            key: slugifyKey(c.key || c.name?.en || "category", "-"),
            name: { en: c.name?.en || c.nameEn || c.key, te: c.name?.te || c.nameTe || "" },
            description: { en: c.description?.en || "", te: c.description?.te || "" },
            sortOrder: Number(c.sortOrder) || categories.length + 1,
            isOther: Boolean(c.isOther),
          });
        }
        for (const t of parsed.types || []) {
          types.push({
            categoryKey: slugifyKey(t.categoryKey || "", "-"),
            key: slugifyKey(t.key || t.name?.en || "type", "-"),
            name: { en: t.name?.en || t.nameEn || t.key, te: t.name?.te || t.nameTe || "" },
            description: { en: t.description?.en || "", te: t.description?.te || "" },
            sortOrder: Number(t.sortOrder) || types.length + 1,
            requiresCustomDetails: Boolean(t.requiresCustomDetails),
            defaultTemplateKey:
              t.defaultTemplateKey === "DETAILED_PHASED_PROPOSAL"
                ? "DETAILED_PHASED_PROPOSAL"
                : "COMPACT_PROPOSAL",
          });
        }
      } catch {
        errors.push("Invalid JSON syntax for taxonomy.");
      }
    } else if (sourceFormat === "csv") {
      const rows = parseCsvRows(text);
      for (const r of rows) {
        const kind = (r.kind || "").toLowerCase();
        if (kind === "category" || !r.categoryKey) {
          categories.push({
            key: slugifyKey(r.key || r.nameEn, "-"),
            name: { en: r.nameEn || r.key, te: r.nameTe || "" },
            description: { en: r.descriptionEn || "", te: r.descriptionTe || "" },
            sortOrder: Number(r.sortOrder) || categories.length + 1,
            isOther: parseBool(r.isOther),
          });
        } else {
          types.push({
            categoryKey: slugifyKey(r.categoryKey, "-"),
            key: slugifyKey(r.key || r.nameEn, "-"),
            name: { en: r.nameEn || r.key, te: r.nameTe || "" },
            description: { en: r.descriptionEn || "", te: r.descriptionTe || "" },
            sortOrder: Number(r.sortOrder) || types.length + 1,
            requiresCustomDetails: parseBool(r.requiresCustomDetails),
            defaultTemplateKey:
              r.defaultTemplateKey === "DETAILED_PHASED_PROPOSAL"
                ? "DETAILED_PHASED_PROPOSAL"
                : "COMPACT_PROPOSAL",
          });
        }
      }
    } else {
      // Free text / PDF: "# Category" and "- Business Type"
      let activeCatKey = "imported-category";
      for (const rawLine of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
        if (/^#{1,3}\s+/.test(rawLine) || /^category\s*:/i.test(rawLine)) {
          const title = rawLine.replace(/^#{1,3}\s+/, "").replace(/^category\s*:\s*/i, "").trim();
          activeCatKey = slugifyKey(title, "-");
          categories.push({
            key: activeCatKey,
            name: { en: title, te: "" },
            description: { en: "", te: "" },
            sortOrder: categories.length + 1,
            isOther: false,
          });
        } else if (/^([-*•]|\d+[.)])\s+/.test(rawLine)) {
          const title = rawLine.replace(/^([-*•]|\d+[.)])\s+/, "").trim();
          if (categories.length === 0) {
            categories.push({
              key: activeCatKey,
              name: { en: "Imported Category", te: "" },
              description: { en: "", te: "" },
              sortOrder: 1,
              isOther: false,
            });
          }
          types.push({
            categoryKey: activeCatKey,
            key: slugifyKey(title, "-"),
            name: { en: title, te: "" },
            description: { en: "", te: "" },
            sortOrder: types.length + 1,
            requiresCustomDetails: false,
            defaultTemplateKey: "COMPACT_PROPOSAL",
          });
        }
      }
    }

    if (categories.length === 0 && types.length === 0 && errors.length === 0) {
      errors.push("No categories or business types found in the file.");
    }

    return {
      ok: errors.length === 0,
      target: "taxonomy",
      sourceFormat,
      extractedTextPreview: preview,
      warnings,
      errors,
      counts: { categories: categories.length, types: types.length },
      taxonomy: { categories, types },
    };
  }

  // ── 3. CATALOG ─────────────────────────────────────────────────────────────
  if (params.target === "catalog") {
    const features: ParsedCatalogFeature[] = [];
    if (sourceFormat === "json") {
      try {
        const parsed = JSON.parse(text);
        const list = Array.isArray(parsed) ? parsed : parsed.features || [];
        for (const f of list) {
          const cat = VALID_CATEGORIES.has(f.category) ? f.category : "function";
          const bg = VALID_BILLING.has(f.billingGroup) ? f.billingGroup : "ONE_TIME_DEVELOPMENT";
          features.push({
            key: slugifyKey(f.key || f.name?.en || "feature", "_"),
            category: cat,
            billingGroup: bg,
            name: { en: f.name?.en || f.nameEn || f.key, te: f.name?.te || f.nameTe || "" },
            description: { en: f.description?.en || f.descriptionEn || "", te: f.description?.te || "" },
            isRequired: Boolean(f.isRequired),
            isRecommended: Boolean(f.isRecommended),
            isDefaultSelected: Boolean(f.isDefaultSelected),
            dependencyKeys: Array.isArray(f.dependencyKeys) ? f.dependencyKeys : [],
            sortOrder: Number(f.sortOrder) || features.length + 1,
          });
        }
      } catch {
        errors.push("Invalid JSON syntax for catalog features.");
      }
    } else if (sourceFormat === "csv") {
      for (const r of parseCsvRows(text)) {
        const cat = VALID_CATEGORIES.has(r.category as FeatureCategory)
          ? (r.category as FeatureCategory)
          : "function";
        const bg = VALID_BILLING.has(r.billingGroup as BillingGroup)
          ? (r.billingGroup as BillingGroup)
          : "ONE_TIME_DEVELOPMENT";
        features.push({
          key: slugifyKey(r.key || r.nameEn, "_"),
          category: cat,
          billingGroup: bg,
          name: { en: r.nameEn || r.key, te: r.nameTe || "" },
          description: { en: r.descriptionEn || "", te: r.descriptionTe || "" },
          isRequired: parseBool(r.isRequired),
          isRecommended: parseBool(r.isRecommended),
          isDefaultSelected: parseBool(r.isDefaultSelected),
          dependencyKeys: (r.dependencyKeys || "")
            .split("|")
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean),
          sortOrder: Number(r.sortOrder) || features.length + 1,
        });
      }
    } else {
      for (const rawLine of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
        if (/^([-*•]|\d+[.)])\s+/.test(rawLine)) {
          const cleaned = rawLine.replace(/^([-*•]|\d+[.)])\s+/, "").trim();
          const [namePart, descPart] = cleaned.split(/\s+[-—:]\s+/);
          if (namePart && namePart.length >= 2) {
            features.push({
              key: slugifyKey(namePart, "_"),
              category: "function",
              billingGroup: "ONE_TIME_DEVELOPMENT",
              name: { en: namePart.trim(), te: "" },
              description: { en: (descPart || "").trim(), te: "" },
              isRequired: false,
              isRecommended: false,
              isDefaultSelected: false,
              dependencyKeys: [],
              sortOrder: features.length + 1,
            });
          }
        }
      }
    }

    if (features.length === 0 && errors.length === 0) {
      errors.push("No catalog features found in the uploaded file.");
    }

    return {
      ok: errors.length === 0,
      target: "catalog",
      sourceFormat,
      extractedTextPreview: preview,
      warnings,
      errors,
      counts: { features: features.length },
      catalog: features,
    };
  }

  // ── 4. PRICING (ALWAYS DRAFT) ──────────────────────────────────────────────
  const rules: ParsedPricingRule[] = [];
  if (sourceFormat === "json") {
    try {
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed) ? parsed : parsed.rules || [];
      for (const r of list) {
        const mode = VALID_PRICING_MODES.has(r.mode) ? (r.mode as PricingMode) : "FIXED";
        const amountPaise =
          mode === "CUSTOM"
            ? null
            : mode === "FREE"
            ? 0
            : typeof r.amountPaise === "number"
            ? Math.round(r.amountPaise)
            : Math.round(Number(r.amountInr || 0) * 100);
        rules.push({
          featureKey: slugifyKey(r.featureKey || "", "_"),
          mode,
          scope: r.scope === "BUSINESS_TYPE" ? "BUSINESS_TYPE" : "GLOBAL",
          businessTypeKey: r.businessTypeKey || null,
          tierKey: r.tierKey || null,
          amountPaise,
          recurringPeriod:
            r.recurringPeriod === "MONTHLY" || r.recurringPeriod === "ANNUAL"
              ? r.recurringPeriod
              : "NONE",
          discountEligible: r.discountEligible !== false,
          includedInBase: mode === "FREE" || Boolean(r.includedInBase),
        });
      }
    } catch {
      errors.push("Invalid JSON syntax for pricing rules.");
    }
  } else if (sourceFormat === "csv") {
    for (const r of parseCsvRows(text)) {
      const rawMode = (r.mode || "FIXED").toUpperCase() as PricingMode;
      const mode = VALID_PRICING_MODES.has(rawMode) ? rawMode : "FIXED";
      const amountPaise =
        mode === "CUSTOM"
          ? null
          : mode === "FREE"
          ? 0
          : Math.round(Number(r.amountInr || 0) * 100);
      rules.push({
        featureKey: slugifyKey(r.featureKey || "", "_"),
        mode,
        scope: r.scope === "BUSINESS_TYPE" ? "BUSINESS_TYPE" : "GLOBAL",
        businessTypeKey: r.businessTypeKey?.trim() || null,
        tierKey: r.tierKey?.trim() || null,
        amountPaise,
        recurringPeriod:
          r.recurringPeriod === "MONTHLY" || r.recurringPeriod === "ANNUAL"
            ? r.recurringPeriod
            : "NONE",
        discountEligible: r.discountEligible ? parseBool(r.discountEligible) : true,
        includedInBase: mode === "FREE",
      });
    }
  } else {
    warnings.push("Pricing import requires structured JSON or CSV to prevent accidental rate misparsing.");
    errors.push("Upload a JSON or CSV file for bulk pricing rules.");
  }

  if (rules.length === 0 && errors.length === 0) {
    errors.push("No pricing rules found in the uploaded file.");
  }

  return {
    ok: errors.length === 0,
    target: "pricing",
    sourceFormat,
    extractedTextPreview: preview,
    warnings,
    errors,
    counts: { pricingRules: rules.length },
    pricing: rules,
  };
}
