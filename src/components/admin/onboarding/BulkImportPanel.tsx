"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  OB_TOKENS,
  StatusBadge,
} from "@/components/onboarding/ui/OnboardingPrimitives";
import type { AdminTypeItem } from "./TaxonomyQuestionnairePanel";
import type { BulkImportTarget, BulkParseResult } from "@/lib/onboarding/bulk-import";
import { AlertCircle, CheckCircle2, Download, FileUp, Sparkles } from "lucide-react";

const SAMPLE_TEMPLATES: Record<BulkImportTarget, { filename: string; content: string }> = {
  questionnaire: {
    filename: "sample-questionnaire.csv",
    content: [
      "sectionKey,sectionTitleEn,key,titleEn,titleTe,inputType,required,options,visibilityField,visibilityValue,recommendFeatureKey",
      "studio_core,Studio Services,offerings,Which services do you provide?,మీరు ఏ సేవలు అందిస్తారు?,checkbox,true,wedding:Wedding|portrait:Portraits|frames:Photo Frames,,,portfolio_gallery",
      "studio_core,Studio Services,online_booking,Do you want online booking inquiries?,ఆన్‌లైన్ బుకింగ్ కావాలా?,yes_no,true,,,,booking_inquiry",
      "studio_core,Studio Services,private_gallery,Need password-protected client galleries?,పాస్‌వర్డ్ గ్యాలరీ కావాలా?,yes_no,false,,online_booking,true,",
    ].join("\n"),
  },
  taxonomy: {
    filename: "sample-taxonomy.csv",
    content: [
      "kind,key,categoryKey,nameEn,nameTe,descriptionEn,sortOrder",
      "category,healthcare,,Healthcare & Clinics,ఆరోగ్యం & క్లినిక్స్,Clinics diagnostics and pharmacies,7",
      "type,dental-clinic,healthcare,Dental Clinic,డెంటల్ క్లినిక్,Dental appointment and treatment showcase,1",
      "type,diagnostic-lab,healthcare,Diagnostic Lab,డయాగ్నస్టిక్ ల్యాబ్,Lab tests and report inquiry,2",
    ].join("\n"),
  },
  catalog: {
    filename: "sample-catalog.csv",
    content: [
      "key,category,billingGroup,nameEn,nameTe,descriptionEn,isRequired,isRecommended,dependencyKeys",
      "appointment_calendar,function,ONE_TIME_DEVELOPMENT,Appointment Calendar,అపాయింట్‌మెంట్ క్యాలెండర్,Interactive slot picker,false,true,contact_page",
      "blog_news,page,ONE_TIME_DEVELOPMENT,Blog & Updates,బ్లాగ్ & అప్‌డేట్లు,Articles and announcements,false,false,",
    ].join("\n"),
  },
  pricing: {
    filename: "sample-pricing-drafts.csv",
    content: [
      "featureKey,mode,scope,businessTypeKey,tierKey,amountInr,recurringPeriod,discountEligible",
      "appointment_calendar,FIXED,GLOBAL,,,4500,NONE,true",
      "blog_news,FIXED,GLOBAL,,,2500,NONE,true",
    ].join("\n"),
  },
};

export function BulkImportPanel({
  types,
  onRefresh,
  onNotice,
  onError,
}: {
  types: AdminTypeItem[];
  onRefresh: () => Promise<void>;
  onNotice: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [target, setTarget] = useState<BulkImportTarget>("questionnaire");
  const [businessTypeId, setBusinessTypeId] = useState<string>("");
  const [file, setFile] = useState<File | null>(null);
  const [rawText, setRawText] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<BulkParseResult | null>(null);

  const downloadSample = () => {
    const sample = SAMPLE_TEMPLATES[target];
    const blob = new Blob([sample.content], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = sample.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const runImport = async (dryRun: boolean) => {
    if (!file && !rawText.trim()) {
      onError("Upload a PDF/CSV/JSON/TXT/MD file or paste content first.");
      return;
    }
    if (target === "questionnaire" && !dryRun && !businessTypeId) {
      onError("Select a Business Type (or Global) before committing a questionnaire draft.");
      return;
    }

    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("target", target);
      if (businessTypeId) fd.append("businessTypeId", businessTypeId);
      fd.append("dryRun", dryRun ? "true" : "false");
      if (file) {
        fd.append("file", file);
      } else {
        fd.append("rawText", rawText);
        fd.append("fileName", rawText.trim().startsWith("{") ? "pasted.json" : "pasted.csv");
      }

      const res = await fetch("/api/admin/onboarding/import", {
        method: "POST",
        body: fd,
      }).then((r) => r.json());

      if (!res.success) {
        onError(res.error?.message || "Bulk import failed.");
        return;
      }

      setPreview(res.data.parsed);
      if (!dryRun) {
        onNotice(
          `Bulk import committed as DRAFT (${JSON.stringify(res.data.committed)}). Review and publish from the corresponding tab.`
        );
        setFile(null);
        setRawText("");
        await onRefresh();
      }
    } catch {
      onError("Network error while processing bulk import.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className={`${OB_TOKENS.surface} p-5 space-y-4`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold flex items-center gap-2">
              <FileUp className="w-5 h-5 text-[#087E59] dark:text-[#6EE7B7]" />
              Bulk Data Fetch &amp; File Import (PDF / CSV / JSON / TXT / MD)
            </h2>
            <p className={`text-xs mt-0.5 ${OB_TOKENS.muted}`}>
              Extract dynamic questionnaires, taxonomy, catalog features, or draft pricing rules from uploaded files. All imported records are saved strictly as <strong>DRAFT</strong> for admin review.
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={downloadSample}>
            <Download className="w-3.5 h-3.5 mr-1.5" /> Download Sample CSV
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-xs">1. Import Target</Label>
            <select
              aria-label="Import target"
              className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
              value={target}
              onChange={(e) => {
                setTarget(e.target.value as BulkImportTarget);
                setPreview(null);
              }}
            >
              <option value="questionnaire">Dynamic Questionnaire (PDF / TXT / MD / CSV / JSON)</option>
              <option value="taxonomy">Business Categories &amp; Types (PDF / TXT / CSV / JSON)</option>
              <option value="catalog">Feature Catalog Items (PDF / TXT / CSV / JSON)</option>
              <option value="pricing">Pricing Rules — Draft Only (CSV / JSON)</option>
            </select>
          </div>

          {target === "questionnaire" && (
            <div className="space-y-1.5">
              <Label className="text-xs">2. Target Business Type</Label>
              <select
                aria-label="Target business type"
                className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                value={businessTypeId}
                onChange={(e) => setBusinessTypeId(e.target.value)}
              >
                <option value="">-- Choose Business Type --</option>
                <option value="__GLOBAL__">Global Inherited Questions</option>
                {types.map((bt) => (
                  <option key={bt._id} value={bt._id}>
                    {bt.name.en} ({bt.key})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className={`rounded-xl border border-dashed ${OB_TOKENS.divider} p-4 space-y-2`}>
            <Label htmlFor="bulk-import-file" className="text-xs font-semibold">
              Upload File (.pdf, .csv, .json, .txt, .md — max 5 MB)
            </Label>
            <input
              id="bulk-import-file"
              type="file"
              accept=".pdf,.csv,.json,.txt,.md,application/pdf,text/csv,application/json,text/plain"
              className="block w-full text-xs file:mr-3 file:rounded-md file:border-0 file:bg-[#E8F5EF] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[#065943]"
              onChange={(e) => {
                setFile(e.target.files?.[0] || null);
                setPreview(null);
              }}
            />
            {file && (
              <p className="text-xs font-mono text-[#087E59] dark:text-[#6EE7B7]">
                Selected: {file.name} ({Math.round(file.size / 1024)} KB)
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bulk-import-paste" className="text-xs font-semibold">
              Or Paste JSON / CSV / Question Outline Directly
            </Label>
            <Textarea
              id="bulk-import-paste"
              rows={4}
              className="font-mono text-xs"
              placeholder={
                target === "questionnaire"
                  ? "# Studio Services\n1. Which services do you offer? [Wedding, Portraits, Video]\n2. Do you need online booking inquiries? *"
                  : "Paste CSV or JSON rows here..."
              }
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                setPreview(null);
              }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => runImport(true)}
          >
            <Sparkles className="w-3.5 h-3.5 mr-1.5" />
            {busy ? "Parsing..." : "Preview & Validate"}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={busy || !preview?.ok}
            onClick={() => runImport(false)}
            className={OB_TOKENS.primaryBtn}
          >
            <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
            Import as Drafts
          </Button>
        </div>
      </div>

      {/* Preview & Validation Output */}
      {preview && (
        <div className={`${OB_TOKENS.surface} p-5 space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-sm">
              Parsed Preview ({preview.sourceFormat.toUpperCase()})
            </h3>
            <div className="flex items-center gap-2">
              <StatusBadge status={preview.ok ? "READY" : "FAILED"} label={preview.ok ? "VALIDATED" : "NEEDS FIX"} />
              <span className="text-xs font-mono text-muted-foreground">
                {JSON.stringify(preview.counts)}
              </span>
            </div>
          </div>

          {preview.errors.length > 0 && (
            <div className="rounded-lg border border-[#F7B9B5] bg-[#FEECEC] dark:bg-[#381616] p-3 text-xs text-[#B42318] dark:text-[#FCA5A5] space-y-1">
              {preview.errors.map((e, i) => (
                <p key={i} className="flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {e}
                </p>
              ))}
            </div>
          )}

          {preview.warnings.length > 0 && (
            <div className="rounded-lg border border-[#F5DBA7] bg-[#FEF6E7] dark:bg-[#332611] p-3 text-xs text-[#9A5B13] dark:text-[#FBBF24]">
              {preview.warnings.join(" ")}
            </div>
          )}

          {preview.questionnaire && preview.questionnaire.questions.length > 0 && (
            <div className="space-y-1.5 text-xs">
              <p className="font-semibold">Detected Questions ({preview.questionnaire.questions.length}):</p>
              <div className="max-h-60 overflow-y-auto divide-y divide-[#DFE8E1] dark:divide-[#22352D] rounded-lg border border-[#DFE8E1] dark:border-[#22352D]">
                {preview.questionnaire.questions.map((q, idx) => (
                  <div key={idx} className="p-2.5 flex flex-wrap justify-between gap-2">
                    <span>
                      <strong>{idx + 1}. {q.title.en}</strong>{" "}
                      <span className="font-mono text-[11px] text-muted-foreground">({q.key})</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <StatusBadge status="DRAFT" label={q.inputType} />
                      {q.validation?.required && <StatusBadge status="PENDING" label="Required" />}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {preview.catalog && preview.catalog.length > 0 && (
            <div className="max-h-48 overflow-y-auto text-xs divide-y rounded-lg border">
              {preview.catalog.map((f, i) => (
                <div key={i} className="p-2 flex justify-between">
                  <span><strong>{f.name.en}</strong> <span className="font-mono text-muted-foreground">({f.key})</span></span>
                  <StatusBadge status="DRAFT" label={f.category} />
                </div>
              ))}
            </div>
          )}

          {preview.pricing && preview.pricing.length > 0 && (
            <div className="max-h-48 overflow-y-auto text-xs divide-y rounded-lg border">
              {preview.pricing.map((r, i) => (
                <div key={i} className="p-2 flex justify-between font-mono">
                  <span>{r.featureKey} [{r.mode}]</span>
                  <span>{r.amountPaise === null ? "CUSTOM" : `₹${r.amountPaise / 100}`}</span>
                </div>
              ))}
            </div>
          )}

          {preview.extractedTextPreview && preview.sourceFormat === "pdf" && (
            <details className="text-xs">
              <summary className="cursor-pointer font-medium text-[#087E59]">
                View extracted PDF text snippet
              </summary>
              <pre className="mt-2 rounded bg-[#F5F7F5] dark:bg-[#0E1613] p-3 whitespace-pre-wrap font-mono text-[11px]">
                {preview.extractedTextPreview}
              </pre>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
