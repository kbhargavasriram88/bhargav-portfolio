"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AlertCircle, CheckCircle2, Download, FileText, Plus, RefreshCw } from "lucide-react";

interface TemplateBlock {
  key: string;
  order: number;
  title: { en: string; te?: string };
  body: { en: string; te?: string };
  includeWhen: "ALWAYS" | "HAS_RECURRING" | "HAS_DISCOUNT" | "HAS_PHASES";
}

interface TemplateRow {
  _id: string;
  templateKey: "COMPACT_PROPOSAL" | "DETAILED_PHASED_PROPOSAL";
  versionNumber: number;
  name: { en: string; te?: string };
  description?: { en: string; te?: string };
  policyVersion?: string;
  blocks?: TemplateBlock[];
  status: string;
  isPlaceholderTerms: boolean;
}

interface DocumentVersionRow {
  _id: string;
  documentCode: string;
  versionNumber: number;
  templateKey: string;
  language: string;
  state: string;
  contentHash: string;
  issueDateIso: string;
}

interface ApprovalRow {
  _id: string;
  documentVersionId: string;
  outcome: string;
  typedName: string;
  note?: string;
  actedAt: string;
}

interface EligibleQuoteRow {
  quoteVersionId: string;
  requestId: string;
  requestCode: string;
  businessName: string;
  projectTitle: string;
  quoteCode: string;
  versionNumber: number;
  advanceDuePaise: number;
  verifiedTotalPaise: number;
  advanceMet: boolean;
}

function formatINR(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export function DocumentsAdminPanel() {
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [versions, setVersions] = useState<DocumentVersionRow[]>([]);
  const [approvals, setApprovals] = useState<ApprovalRow[]>([]);
  const [eligibleQuotes, setEligibleQuotes] = useState<EligibleQuoteRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Template editor state
  const [showTplEditor, setShowTplEditor] = useState(false);
  const [tplKey, setTplKey] = useState<"COMPACT_PROPOSAL" | "DETAILED_PHASED_PROPOSAL">("COMPACT_PROPOSAL");
  const [tplNameEn, setTplNameEn] = useState("Compact Project Proposal");
  const [tplNameTe, setTplNameTe] = useState("సంక్షిప్త ప్రాజెక్ట్ ప్రతిపాదన");
  const [tplPolicy, setTplPolicy] = useState("draft-policy-v1");
  const [tplBlocks, setTplBlocks] = useState<TemplateBlock[]>([]);

  // Proposal generation state (uses human-readable quote picker, never raw ObjectId)
  const [selectedQuoteId, setSelectedQuoteId] = useState("");
  const [genTemplateKey, setGenTemplateKey] = useState<"COMPACT_PROPOSAL" | "DETAILED_PHASED_PROPOSAL">(
    "COMPACT_PROPOSAL"
  );
  const [genLanguage, setGenLanguage] = useState<"en" | "te" | "bilingual">("en");
  const [genPhases, setGenPhases] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [tplRes, docRes] = await Promise.all([
        fetch("/api/admin/onboarding/document-templates").then((r) => r.json()),
        fetch("/api/admin/onboarding/documents").then((r) => r.json()),
      ]);
      if (!tplRes.success || !docRes.success) {
        setError(tplRes.error?.message || docRes.error?.message || "Failed to load documents.");
        return;
      }
      setTemplates(tplRes.data.templates || []);
      setVersions(docRes.data.versions || []);
      setApprovals(docRes.data.approvals || []);
      setEligibleQuotes(docRes.data.eligibleQuotes || []);
    } catch {
      setError("Network error while loading document templates and versions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const seedTemplates = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/onboarding/document-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "seed_default_templates" }),
      }).then((r) => r.json());
      if (res.success) {
        setNotice(`Seeded ${res.data.created} draft proposal template(s).`);
        await loadAll();
      } else {
        setError(res.error?.message || "Failed to seed templates.");
      }
    } finally {
      setBusy(false);
    }
  };

  const openEditorFromTemplate = (tpl?: TemplateRow) => {
    if (tpl) {
      setTplKey(tpl.templateKey);
      setTplNameEn(tpl.name.en);
      setTplNameTe(tpl.name.te || "");
      setTplPolicy(tpl.policyVersion || "draft-policy-v1");
      setTplBlocks(tpl.blocks || []);
    } else {
      setTplKey("COMPACT_PROPOSAL");
      setTplNameEn("Compact Project Proposal");
      setTplNameTe("సంక్షిప్త ప్రాజెక్ట్ ప్రతిపాదన");
      setTplPolicy("draft-policy-v1");
      setTplBlocks([
        {
          key: "summary",
          order: 1,
          title: { en: "Project Summary", te: "ప్రాజెక్ట్ సారాంశం" },
          body: {
            en: "Prepared for {{business_name}} ({{client_code}}) against {{quote_code}} v{{quote_version}}. Total: {{development_total_inr}}.",
            te: "{{business_name}} కోసం ప్రాజెక్ట్ ప్రతిపాదన. మొత్తం: {{development_total_inr}}.",
          },
          includeWhen: "ALWAYS",
        },
      ]);
    }
    setShowTplEditor(true);
  };

  const saveTemplateDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/onboarding/document-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_draft",
          templateKey: tplKey,
          name: { en: tplNameEn, te: tplNameTe },
          policyVersion: tplPolicy,
          isPlaceholderTerms: true,
          blocks: tplBlocks,
        }),
      }).then((r) => r.json());
      if (res.success) {
        setNotice(`Saved draft template ${tplKey} v${res.data.template.versionNumber}.`);
        setShowTplEditor(false);
        await loadAll();
      } else {
        setError(res.error?.message || "Template validation failed.");
      }
    } finally {
      setBusy(false);
    }
  };

  const templateStatusAction = async (id: string, action: "publish" | "archive") => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/onboarding/document-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id }),
      }).then((r) => r.json());
      if (res.success) {
        setNotice(`Template ${action === "publish" ? "published" : "archived"}.`);
        await loadAll();
      } else {
        setError(res.error?.message || "Template update failed.");
      }
    } finally {
      setBusy(false);
    }
  };

  const generateDraftDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosen = eligibleQuotes.find((q) => q.quoteVersionId === selectedQuoteId);
    if (!chosen) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/onboarding/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate_draft",
          requestId: chosen.requestId,
          quoteVersionId: chosen.quoteVersionId,
          templateKey: genTemplateKey,
          language: genLanguage,
          phasesSummary: genPhases,
        }),
      }).then((r) => r.json());
      if (res.success) {
        setNotice(
          `Generated immutable PDF draft ${res.data.version.documentCode} v${res.data.version.versionNumber}.`
        );
        await loadAll();
      } else {
        setError(res.error?.message || "Unable to generate proposal PDF.");
      }
    } finally {
      setBusy(false);
    }
  };

  const publishDocVersion = async (documentVersionId: string) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/onboarding/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "publish_version", documentVersionId }),
      }).then((r) => r.json());
      if (res.success) {
        setNotice("Document version released to client for exact-version approval.");
        await loadAll();
      } else {
        setError(res.error?.message || "Unable to release document version.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2 text-sm text-destructive flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Templates CRUD */}
      <Card>
        <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">Document Templates (Versioned EN/TE)</CardTitle>
            <CardDescription>
              Create, edit, publish, or archive Compact and Detailed Phased proposal templates. Placeholder terms remain clearly labeled.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => openEditorFromTemplate()} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              <Plus className="w-4 h-4 mr-1" /> New Draft Version
            </Button>
            <Button size="sm" variant="outline" onClick={seedTemplates} disabled={busy}>
              Seed Default Templates
            </Button>
            <Button size="sm" variant="outline" onClick={loadAll} disabled={loading}>
              <RefreshCw className={`w-4 h-4 mr-1 ${loading ? "animate-spin" : ""}`} /> Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {showTplEditor && (
            <form onSubmit={saveTemplateDraft} className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-sm">Template Version Editor</h4>
                <Button type="button" size="sm" variant="ghost" onClick={() => setShowTplEditor(false)}>
                  Cancel
                </Button>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label className="text-xs">Template Key</Label>
                  <select
                    className="w-full h-10 rounded-md border border-input bg-background px-2 text-sm"
                    value={tplKey}
                    onChange={(e) => setTplKey(e.target.value as "COMPACT_PROPOSAL" | "DETAILED_PHASED_PROPOSAL")}
                  >
                    <option value="COMPACT_PROPOSAL">COMPACT_PROPOSAL</option>
                    <option value="DETAILED_PHASED_PROPOSAL">DETAILED_PHASED_PROPOSAL</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Name (EN) *</Label>
                  <Input value={tplNameEn} onChange={(e) => setTplNameEn(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Name (TE)</Label>
                  <Input value={tplNameTe} onChange={(e) => setTplNameTe(e.target.value)} />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Template Blocks ({tplBlocks.length})</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setTplBlocks([
                        ...tplBlocks,
                        {
                          key: `block_${tplBlocks.length + 1}`,
                          order: tplBlocks.length + 1,
                          title: { en: "New Section", te: "" },
                          body: { en: "", te: "" },
                          includeWhen: "ALWAYS",
                        },
                      ])
                    }
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" /> Add Block
                  </Button>
                </div>
                {tplBlocks.map((b, idx) => (
                  <div key={idx} className="rounded border bg-background p-3 space-y-2">
                    <div className="grid gap-2 sm:grid-cols-3">
                      <Input
                        placeholder="Block Key"
                        value={b.key}
                        onChange={(e) =>
                          setTplBlocks((prev) => prev.map((x, i) => (i === idx ? { ...x, key: e.target.value } : x)))
                        }
                      />
                      <Input
                        placeholder="Title (EN)"
                        value={b.title.en}
                        onChange={(e) =>
                          setTplBlocks((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, title: { ...x.title, en: e.target.value } } : x))
                          )
                        }
                      />
                      <Input
                        placeholder="Title (TE)"
                        value={b.title.te || ""}
                        onChange={(e) =>
                          setTplBlocks((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, title: { ...x.title, te: e.target.value } } : x))
                          )
                        }
                      />
                    </div>
                    <Textarea
                      rows={2}
                      placeholder="Body (EN — supports {{business_name}}, {{development_total_inr}}, etc.)"
                      value={b.body.en}
                      onChange={(e) =>
                        setTplBlocks((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, body: { ...x.body, en: e.target.value } } : x))
                        )
                      }
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-end">
                <Button type="submit" size="sm" disabled={busy} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                  Save New Template Draft Version
                </Button>
              </div>
            </form>
          )}

          {templates.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No templates seeded yet. Click &ldquo;Seed Default Templates&rdquo; or &ldquo;New Draft Version&rdquo;.
            </p>
          ) : (
            templates.map((tpl) => (
              <div key={tpl._id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm">
                <div>
                  <p className="font-medium">{tpl.name.en}</p>
                  <p className="text-xs font-mono text-muted-foreground">
                    {tpl.templateKey} • v{tpl.versionNumber} • {tpl.blocks?.length || 0} blocks
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {tpl.isPlaceholderTerms && <Badge variant="outline" className="text-[10px]">Draft Terms</Badge>}
                  <Badge variant={tpl.status === "PUBLISHED" ? "default" : "secondary"}>{tpl.status}</Badge>
                  <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => openEditorFromTemplate(tpl)}>
                    Clone / Edit
                  </Button>
                  {tpl.status === "DRAFT" && (
                    <Button size="sm" variant="outline" className="h-7 px-2 text-xs" disabled={busy} onClick={() => templateStatusAction(tpl._id, "publish")}>
                      Publish
                    </Button>
                  )}
                  {tpl.status === "PUBLISHED" && (
                    <Button size="sm" variant="outline" className="h-7 px-2 text-xs" disabled={busy} onClick={() => templateStatusAction(tpl._id, "archive")}>
                      Archive
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Generate Proposal PDF from Eligible Quote Picker */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Generate Branded Proposal PDF</CardTitle>
          <CardDescription>
            Select an accepted quotation whose advance payment has been verified. Uses Playwright Chromium renderer with bundled Noto Sans / Noto Sans Telugu fonts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {eligibleQuotes.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No accepted quotations yet. Once a client accepts a quote and advance is verified, it appears here for proposal generation.
            </p>
          ) : (
            <form onSubmit={generateDraftDoc} className="grid gap-3 sm:grid-cols-3 items-end">
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs">Accepted Quotation (with Advance Status)</Label>
                <select
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                  value={selectedQuoteId}
                  onChange={(e) => setSelectedQuoteId(e.target.value)}
                  required
                >
                  <option value="">-- Select Accepted Quotation --</option>
                  {eligibleQuotes.map((q) => (
                    <option key={q.quoteVersionId} value={q.quoteVersionId} disabled={!q.advanceMet}>
                      {q.requestCode} / {q.quoteCode} v{q.versionNumber} — {q.businessName} (Verified {formatINR(q.verifiedTotalPaise)} / Due {formatINR(q.advanceDuePaise)} {q.advanceMet ? "✓ READY" : "— ADVANCE PENDING"})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Template</Label>
                <select
                  className="w-full h-10 rounded-md border border-input bg-background px-2 text-sm"
                  value={genTemplateKey}
                  onChange={(e) => setGenTemplateKey(e.target.value as "COMPACT_PROPOSAL" | "DETAILED_PHASED_PROPOSAL")}
                >
                  <option value="COMPACT_PROPOSAL">Compact Proposal</option>
                  <option value="DETAILED_PHASED_PROPOSAL">Detailed Phased Proposal</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Document Language</Label>
                <select
                  className="w-full h-10 rounded-md border border-input bg-background px-2 text-sm"
                  value={genLanguage}
                  onChange={(e) => setGenLanguage(e.target.value as "en" | "te" | "bilingual")}
                >
                  <option value="en">English</option>
                  <option value="te">Telugu (తెలుగు)</option>
                  <option value="bilingual">Bilingual (EN + TE)</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Phases Summary (optional)</Label>
                <Input placeholder="Phase 1: Discovery, Phase 2: Build..." value={genPhases} onChange={(e) => setGenPhases(e.target.value)} />
              </div>
              <Button type="submit" size="sm" disabled={busy || !selectedQuoteId} className="h-10 bg-emerald-600 hover:bg-emerald-700 text-white">
                Generate Immutable PDF Draft
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Generated Versions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Generated Document Versions ({versions.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {versions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No document versions generated yet.</p>
          ) : (
            versions.map((v) => (
              <div key={v._id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <p className="font-mono font-medium">
                      {v.documentCode} v{v.versionNumber}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {v.templateKey} • {v.language} • Hash {v.contentHash.slice(0, 12)}...
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={v.state === "APPROVED" ? "default" : "secondary"}>{v.state}</Badge>
                  <a
                    href={`/api/onboarding/documents/versions/${v._id}/download`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium hover:bg-muted"
                  >
                    <Download className="w-3.5 h-3.5 mr-1" /> PDF
                  </a>
                  {v.state === "DRAFT" && (
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => publishDocVersion(v._id)}>
                      Release to Client
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {approvals.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Approval &amp; Revision Audit ({approvals.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {approvals.map((a) => (
              <div key={a._id} className="rounded-md border px-3 py-2 text-xs flex flex-wrap justify-between gap-2">
                <span>
                  <strong>{a.outcome}</strong> by {a.typedName}
                  {a.note ? ` — "${a.note}"` : ""}
                </span>
                <span className="text-muted-foreground font-mono">
                  {new Date(a.actedAt).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
