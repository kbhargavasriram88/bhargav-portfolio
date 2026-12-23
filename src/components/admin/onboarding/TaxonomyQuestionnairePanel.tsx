"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Eye,
  FileSpreadsheet,
  Plus,
  Search,
  Sliders,
  Trash2,
} from "lucide-react";
import { evaluateQuestionnaire } from "@/lib/onboarding/rule-engine";
import type {
  QuestionnaireQuestion,
  QuestionnaireSection,
} from "@/models/onboarding/taxonomy";

interface LocalizedText {
  en: string;
  te?: string;
}

export interface AdminCategoryItem {
  _id: string;
  key: string;
  name: LocalizedText;
  description?: LocalizedText;
  icon?: string;
  status: string;
  sortOrder: number;
  isOther?: boolean;
}

export interface AdminTypeItem {
  _id: string;
  categoryId: string;
  key: string;
  name: LocalizedText;
  description?: LocalizedText;
  status: string;
  sortOrder?: number;
  isOther?: boolean;
  requiresCustomDetails?: boolean;
  defaultTemplateKey: "COMPACT_PROPOSAL" | "DETAILED_PHASED_PROPOSAL";
}

interface QuestionnaireVersionRow {
  _id: string;
  scope: "GLOBAL" | "BUSINESS_TYPE";
  businessTypeId?: string | null;
  versionNumber: number;
  status: string;
  sections: QuestionnaireSection[];
  questions: QuestionnaireQuestion[];
}

interface Props {
  categories: AdminCategoryItem[];
  types: AdminTypeItem[];
  locale: "en" | "te";
  onRefresh: () => Promise<void>;
  onNotice: (msg: string) => void;
  onError: (msg: string) => void;
}

const INPUT_TYPES: QuestionnaireQuestion["inputType"][] = [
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
];

export function TaxonomyQuestionnairePanel({
  categories,
  types,
  locale,
  onRefresh,
  onNotice,
  onError,
}: Props) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [busy, setBusy] = useState(false);

  // Category Form State
  const [showCatForm, setShowCatForm] = useState(false);
  const [editCatId, setEditCatId] = useState<string | undefined>(undefined);
  const [catKey, setCatKey] = useState("");
  const [catNameEn, setCatNameEn] = useState("");
  const [catNameTe, setCatNameTe] = useState("");
  const [catDescEn, setCatDescEn] = useState("");
  const [catDescTe, setCatDescTe] = useState("");
  const [catOrder, setCatOrder] = useState("0");
  const [catIsOther, setCatIsOther] = useState(false);

  // Type Form State
  const [showTypeForm, setShowTypeForm] = useState(false);
  const [editTypeId, setEditTypeId] = useState<string | undefined>(undefined);
  const [typeCategoryId, setTypeCategoryId] = useState("");
  const [typeKey, setTypeKey] = useState("");
  const [typeNameEn, setTypeNameEn] = useState("");
  const [typeNameTe, setTypeNameTe] = useState("");
  const [typeDescEn, setTypeDescEn] = useState("");
  const [typeDescTe, setTypeDescTe] = useState("");
  const [typeOrder, setTypeOrder] = useState("0");
  const [typeTemplate, setTypeTemplate] = useState<"COMPACT_PROPOSAL" | "DETAILED_PHASED_PROPOSAL">(
    "COMPACT_PROPOSAL"
  );
  const [typeRequiresCustom, setTypeRequiresCustom] = useState(false);

  // Questionnaire Builder State
  const [selectedQTypeId, setSelectedQTypeId] = useState<string>("");
  const [qVersions, setQVersions] = useState<QuestionnaireVersionRow[]>([]);
  const [qLoading, setQLoading] = useState(false);
  const [editingVersionId, setEditingVersionId] = useState<string | undefined>(undefined);
  const [sections, setSections] = useState<QuestionnaireSection[]>([]);
  const [questions, setQuestions] = useState<QuestionnaireQuestion[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [previewAnswers, setPreviewAnswers] = useState<Record<string, unknown>>({});

  const pick = (t?: LocalizedText) => (locale === "te" && t?.te ? t.te : t?.en || "");

  const loadQuestionnaires = useCallback(async (typeId: string) => {
    if (!typeId) {
      setQVersions([]);
      setSections([]);
      setQuestions([]);
      setEditingVersionId(undefined);
      return;
    }
    setQLoading(true);
    try {
      const url =
        typeId === "__GLOBAL__"
          ? "/api/admin/onboarding/questionnaires"
          : `/api/admin/onboarding/questionnaires?businessTypeId=${encodeURIComponent(typeId)}`;
      const res = await fetch(url).then((r) => r.json());
      if (res.success) {
        const list = (res.data.versions || []).filter((v: QuestionnaireVersionRow) =>
          typeId === "__GLOBAL__" ? v.scope === "GLOBAL" : v.scope === "BUSINESS_TYPE"
        );
        setQVersions(list);
        const latest = list[0];
        if (latest) {
          setEditingVersionId(latest.status === "DRAFT" ? latest._id : undefined);
          setSections(latest.sections || []);
          setQuestions(latest.questions || []);
        } else {
          setEditingVersionId(undefined);
          setSections([
            {
              key: "general_requirements",
              title: { en: "Business Requirements", te: "వ్యాపార అవసరాలు" },
              order: 1,
            },
          ]);
          setQuestions([]);
        }
      }
    } catch {
      onError("Failed to load questionnaire versions.");
    } finally {
      setQLoading(false);
    }
  }, [onError]);

  useEffect(() => {
    if (selectedQTypeId) {
      loadQuestionnaires(selectedQTypeId);
    }
  }, [selectedQTypeId, loadQuestionnaires]);

  const previewEval = useMemo(
    () => evaluateQuestionnaire(sections, questions, previewAnswers),
    [sections, questions, previewAnswers]
  );

  const openCreateCategory = () => {
    setEditCatId(undefined);
    setCatKey("");
    setCatNameEn("");
    setCatNameTe("");
    setCatDescEn("");
    setCatDescTe("");
    setCatOrder(String(categories.length + 1));
    setCatIsOther(false);
    setShowCatForm(true);
  };

  const openEditCategory = (cat: AdminCategoryItem) => {
    setEditCatId(cat._id);
    setCatKey(cat.key);
    setCatNameEn(cat.name.en);
    setCatNameTe(cat.name.te || "");
    setCatDescEn(cat.description?.en || "");
    setCatDescTe(cat.description?.te || "");
    setCatOrder(String(cat.sortOrder ?? 0));
    setCatIsOther(Boolean(cat.isOther));
    setShowCatForm(true);
  };

  const saveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const descEn = catDescEn.trim();
      const descTe = catDescTe.trim();
      const payload: Record<string, unknown> = {
        action: "upsert_category",
        id: editCatId,
        key: catKey.trim().toLowerCase(),
        name: { en: catNameEn.trim(), te: catNameTe.trim() },
        sortOrder: Number(catOrder) || 0,
        isOther: catIsOther,
      };
      if (descEn || descTe) {
        payload.description = { en: descEn, te: descTe };
      }
      const res = await fetch("/api/admin/onboarding/taxonomy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).then((r) => r.json());
      if (res.success) {
        onNotice(editCatId ? "Category updated." : "Draft category created.");
        setShowCatForm(false);
        await onRefresh();
      } else {
        onError(res.error?.message || "Failed to save category.");
      }
    } finally {
      setBusy(false);
    }
  };

  const openCreateType = (defaultCatId?: string) => {
    setEditTypeId(undefined);
    setTypeCategoryId(defaultCatId || categories[0]?._id || "");
    setTypeKey("");
    setTypeNameEn("");
    setTypeNameTe("");
    setTypeDescEn("");
    setTypeDescTe("");
    setTypeOrder(String(types.length + 1));
    setTypeTemplate("COMPACT_PROPOSAL");
    setTypeRequiresCustom(false);
    setShowTypeForm(true);
  };

  const openEditType = (bt: AdminTypeItem) => {
    setEditTypeId(bt._id);
    setTypeCategoryId(bt.categoryId);
    setTypeKey(bt.key);
    setTypeNameEn(bt.name.en);
    setTypeNameTe(bt.name.te || "");
    setTypeDescEn(bt.description?.en || "");
    setTypeDescTe(bt.description?.te || "");
    setTypeOrder(String(bt.sortOrder ?? 0));
    setTypeTemplate(bt.defaultTemplateKey || "COMPACT_PROPOSAL");
    setTypeRequiresCustom(Boolean(bt.requiresCustomDetails));
    setShowTypeForm(true);
  };

  const saveType = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const descEn = typeDescEn.trim();
      const descTe = typeDescTe.trim();
      const payload: Record<string, unknown> = {
        action: "upsert_type",
        id: editTypeId,
        categoryId: typeCategoryId,
        key: typeKey.trim().toLowerCase(),
        name: { en: typeNameEn.trim(), te: typeNameTe.trim() },
        sortOrder: Number(typeOrder) || 0,
        requiresCustomDetails: typeRequiresCustom,
        isOther: typeRequiresCustom,
        defaultTemplateKey: typeTemplate,
      };
      if (descEn || descTe) {
        payload.description = { en: descEn, te: descTe };
      }
      const res = await fetch("/api/admin/onboarding/taxonomy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).then((r) => r.json());
      if (res.success) {
        onNotice(editTypeId ? "Business type updated." : "Draft business type created.");
        setShowTypeForm(false);
        await onRefresh();
      } else {
        onError(res.error?.message || "Failed to save business type.");
      }
    } finally {
      setBusy(false);
    }
  };

  const setCategoryStatus = async (id: string, status: "DRAFT" | "PUBLISHED" | "ARCHIVED") => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/onboarding/taxonomy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "set_category_status", id, status }),
      }).then((r) => r.json());
      if (res.success) {
        onNotice(`Category marked ${status}.`);
        await onRefresh();
      } else {
        onError(res.error?.message || "Failed to update status.");
      }
    } finally {
      setBusy(false);
    }
  };

  const setTypeStatus = async (id: string, status: "DRAFT" | "PUBLISHED" | "ARCHIVED") => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/onboarding/taxonomy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "set_type_status", id, status }),
      }).then((r) => r.json());
      if (res.success) {
        onNotice(`Business type marked ${status}.`);
        await onRefresh();
      } else {
        onError(res.error?.message || "Failed to update status.");
      }
    } finally {
      setBusy(false);
    }
  };

  const seedDraftTaxonomy = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/onboarding/taxonomy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "seed_draft_taxonomy" }),
      }).then((r) => r.json());
      if (res.success) {
        onNotice(
          `Seeded draft taxonomy: ${res.data.createdCategories} categories, ${res.data.createdTypes} types, ${res.data.createdQuestionnaires} sample questionnaires.`
        );
        await onRefresh();
      } else {
        onError(res.error?.message || "Seed failed.");
      }
    } finally {
      setBusy(false);
    }
  };

  // Questionnaire builder helpers
  const addSection = () => {
    const idx = sections.length + 1;
    setSections([
      ...sections,
      {
        key: `section_${idx}`,
        title: { en: `Section ${idx}`, te: "" },
        order: idx,
      },
    ]);
  };

  const addQuestion = () => {
    const secKey = sections[0]?.key || "general_requirements";
    const idx = questions.length + 1;
    setQuestions([
      ...questions,
      {
        key: `question_${idx}`,
        sectionKey: secKey,
        order: idx,
        title: { en: `New Question ${idx}`, te: "" },
        inputType: "yes_no",
        validation: { required: false },
        options: [],
        featureMappings: [],
      },
    ]);
  };

  const updateQuestion = (index: number, patch: Partial<QuestionnaireQuestion>) => {
    setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  };

  const removeQuestion = (index: number) => {
    setQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  const saveQuestionnaireDraft = async () => {
    if (!selectedQTypeId) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/onboarding/questionnaires", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_draft",
          id: editingVersionId,
          scope: selectedQTypeId === "__GLOBAL__" ? "GLOBAL" : "BUSINESS_TYPE",
          businessTypeId: selectedQTypeId === "__GLOBAL__" ? null : selectedQTypeId,
          sections,
          questions,
        }),
      }).then((r) => r.json());
      if (res.success) {
        onNotice(`Questionnaire draft v${res.data.version.versionNumber} saved (validated acyclic rules).`);
        await loadQuestionnaires(selectedQTypeId);
      } else {
        onError(res.error?.message || "Questionnaire validation failed.");
      }
    } finally {
      setBusy(false);
    }
  };

  const publishQuestionnaireVersion = async (id: string) => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/onboarding/questionnaires", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "publish", id }),
      }).then((r) => r.json());
      if (res.success) {
        onNotice("Questionnaire version published and linked to business type.");
        await loadQuestionnaires(selectedQTypeId);
        await onRefresh();
      } else {
        onError(res.error?.message || "Unable to publish questionnaire.");
      }
    } finally {
      setBusy(false);
    }
  };

  const archiveQuestionnaireVersion = async (id: string) => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/onboarding/questionnaires", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "archive", id }),
      }).then((r) => r.json());
      if (res.success) {
        onNotice("Questionnaire version archived.");
        await loadQuestionnaires(selectedQTypeId);
      } else {
        onError(res.error?.message || "Unable to archive questionnaire.");
      }
    } finally {
      setBusy(false);
    }
  };

  const filteredCategories = categories.filter((c) => {
    const matchesSearch =
      !search.trim() ||
      c.name.en.toLowerCase().includes(search.toLowerCase()) ||
      c.key.toLowerCase().includes(search.toLowerCase()) ||
      types.some(
        (t) =>
          t.categoryId === c._id &&
          (t.name.en.toLowerCase().includes(search.toLowerCase()) ||
            t.key.toLowerCase().includes(search.toLowerCase()))
      );
    const matchesStatus = statusFilter === "ALL" || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Taxonomy Management */}
      <Card>
        <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">Business Categories &amp; Types</CardTitle>
            <CardDescription>
              Create, edit, publish, or archive categories and business types. Both parent category and child type must be PUBLISHED to appear on the public intake form.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={openCreateCategory} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              <Plus className="w-4 h-4 mr-1" /> Add Category
            </Button>
            <Button size="sm" variant="outline" onClick={() => openCreateType()} disabled={categories.length === 0}>
              <Plus className="w-4 h-4 mr-1" /> Add Business Type
            </Button>
            <Button size="sm" variant="outline" onClick={seedDraftTaxonomy} disabled={busy}>
              <FileSpreadsheet className="w-4 h-4 mr-1" /> Seed Draft Taxonomy
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search & Filter */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Search categories or business types..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              aria-label="Filter taxonomy status"
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>

          {/* Create / Edit Category Form */}
          {showCatForm && (
            <form onSubmit={saveCategory} className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm">{editCatId ? "Edit Category" : "New Business Category (Draft)"}</h3>
                <Button type="button" size="sm" variant="ghost" onClick={() => setShowCatForm(false)}>
                  Cancel
                </Button>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label>Unique Key (slug) *</Label>
                  <Input
                    placeholder="e.g. creative-media"
                    value={catKey}
                    onChange={(e) => setCatKey(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label>Name (English) *</Label>
                  <Input value={catNameEn} onChange={(e) => setCatNameEn(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <Label>Name (Telugu)</Label>
                  <Input value={catNameTe} onChange={(e) => setCatNameTe(e.target.value)} />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label>Description (English)</Label>
                  <Input value={catDescEn} onChange={(e) => setCatDescEn(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Sort Order</Label>
                  <Input type="number" value={catOrder} onChange={(e) => setCatOrder(e.target.value)} />
                </div>
              </div>
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={catIsOther} onChange={(e) => setCatIsOther(e.target.checked)} />
                  Mark as &ldquo;Other / Custom&rdquo; fallback category
                </label>
                <Button type="submit" size="sm" disabled={busy} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                  {editCatId ? "Update Category" : "Create Draft Category"}
                </Button>
              </div>
            </form>
          )}

          {/* Create / Edit Business Type Form */}
          {showTypeForm && (
            <form onSubmit={saveType} className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm">{editTypeId ? "Edit Business Type" : "New Business Type (Draft)"}</h3>
                <Button type="button" size="sm" variant="ghost" onClick={() => setShowTypeForm(false)}>
                  Cancel
                </Button>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label>Parent Category *</Label>
                  <select
                    className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                    value={typeCategoryId}
                    onChange={(e) => setTypeCategoryId(e.target.value)}
                    required
                  >
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name.en} ({c.status})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label>Unique Key (slug) *</Label>
                  <Input
                    placeholder="e.g. photography-studio"
                    value={typeKey}
                    onChange={(e) => setTypeKey(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label>Default Proposal Template</Label>
                  <select
                    className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                    value={typeTemplate}
                    onChange={(e) =>
                      setTypeTemplate(e.target.value as "COMPACT_PROPOSAL" | "DETAILED_PHASED_PROPOSAL")
                    }
                  >
                    <option value="COMPACT_PROPOSAL">Compact Proposal</option>
                    <option value="DETAILED_PHASED_PROPOSAL">Detailed Phased Proposal</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label>Name (English) *</Label>
                  <Input value={typeNameEn} onChange={(e) => setTypeNameEn(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <Label>Name (Telugu)</Label>
                  <Input value={typeNameTe} onChange={(e) => setTypeNameTe(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Sort Order</Label>
                  <Input type="number" value={typeOrder} onChange={(e) => setTypeOrder(e.target.value)} />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label>Description (English, optional)</Label>
                  <Input value={typeDescEn} onChange={(e) => setTypeDescEn(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Description (Telugu, optional)</Label>
                  <Input value={typeDescTe} onChange={(e) => setTypeDescTe(e.target.value)} />
                </div>
              </div>
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={typeRequiresCustom}
                    onChange={(e) => setTypeRequiresCustom(e.target.checked)}
                  />
                  Requires custom business description (&ldquo;Other&rdquo; flow)
                </label>
                <Button type="submit" size="sm" disabled={busy} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                  {editTypeId ? "Update Business Type" : "Create Draft Type"}
                </Button>
              </div>
            </form>
          )}

          {/* Taxonomy Tree */}
          {filteredCategories.length === 0 ? (
            <div className="rounded-lg border border-dashed p-6 text-center space-y-2">
              <p className="text-sm text-muted-foreground">
                No business categories match your filter. Add a category or seed the reviewable draft taxonomy.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredCategories.map((cat) => {
                const childTypes = types.filter((t) => t.categoryId === cat._id);
                return (
                  <div key={cat._id} className="rounded-lg border p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold">{pick(cat.name)}</span>{" "}
                        <span className="text-xs font-mono text-muted-foreground">
                          ({cat.key} • order {cat.sortOrder})
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={cat.status === "PUBLISHED" ? "default" : "secondary"}>
                          {cat.status}
                        </Badge>
                        <Button size="sm" variant="ghost" onClick={() => openEditCategory(cat)}>
                          <Edit3 className="w-3.5 h-3.5 mr-1" /> Edit
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => openCreateType(cat._id)}>
                          <Plus className="w-3.5 h-3.5 mr-1" /> Type
                        </Button>
                        {cat.status !== "PUBLISHED" ? (
                          <Button size="sm" variant="outline" disabled={busy} onClick={() => setCategoryStatus(cat._id, "PUBLISHED")}>
                            Publish
                          </Button>
                        ) : (
                          <Button size="sm" variant="outline" disabled={busy} onClick={() => setCategoryStatus(cat._id, "ARCHIVED")}>
                            Archive
                          </Button>
                        )}
                      </div>
                    </div>

                    {childTypes.length > 0 && (
                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 pt-1">
                        {childTypes.map((bt) => (
                          <div
                            key={bt._id}
                            className="flex flex-col justify-between gap-2 rounded-md border bg-muted/30 p-3 text-sm"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="font-medium truncate">{pick(bt.name)}</p>
                                <p className="text-xs text-muted-foreground font-mono">{bt.key}</p>
                              </div>
                              <Badge variant={bt.status === "PUBLISHED" ? "default" : "outline"} className="text-[10px]">
                                {bt.status}
                              </Badge>
                            </div>
                            {bt.status === "PUBLISHED" && cat.status !== "PUBLISHED" && (
                              <p className="text-[11px] text-amber-600 dark:text-amber-400">
                                Hidden publicly until parent category is PUBLISHED.
                              </p>
                            )}
                            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t">
                              <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => openEditType(bt)}>
                                Edit
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2 text-xs text-emerald-700 dark:text-emerald-400"
                                onClick={() => setSelectedQTypeId(bt._id)}
                              >
                                <Sliders className="w-3 h-3 mr-1" /> Questions
                              </Button>
                              {bt.status !== "PUBLISHED" ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 px-2 text-xs ml-auto"
                                  disabled={busy}
                                  onClick={() => setTypeStatus(bt._id, "PUBLISHED")}
                                >
                                  Publish
                                </Button>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 px-2 text-xs ml-auto"
                                  disabled={busy}
                                  onClick={() => setTypeStatus(bt._id, "ARCHIVED")}
                                >
                                  Archive
                                </Button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dynamic Questionnaire Builder (B2) */}
      <Card className="border-emerald-500/20">
        <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">Dynamic Questionnaire Builder (Versioned &amp; Conditional)</CardTitle>
            <CardDescription>
              Select any business type (or Global) to author sections, questions, EN/TE labels, declarative visibility rules, and feature mappings. Publish creates an immutable snapshot.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Select business type for questionnaire"
              className="h-9 rounded-md border border-input bg-background px-3 text-sm min-w-[240px]"
              value={selectedQTypeId}
              onChange={(e) => setSelectedQTypeId(e.target.value)}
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
        </CardHeader>
        <CardContent className="space-y-4">
          {!selectedQTypeId ? (
            <p className="text-sm text-muted-foreground">
              Select a business type above (or click &ldquo;Questions&rdquo; on any type card) to edit and publish its dynamic Step 3 questionnaire.
            </p>
          ) : qLoading ? (
            <p className="text-sm text-muted-foreground">Loading questionnaire versions...</p>
          ) : (
            <>
              {/* Version History Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 p-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold">Versions ({qVersions.length}):</span>
                  {qVersions.length === 0 ? (
                    <span className="text-muted-foreground">None yet — save below to create Draft v1</span>
                  ) : (
                    qVersions.map((v) => (
                      <div key={v._id} className="inline-flex items-center gap-1 rounded border bg-background px-2 py-1">
                        <span className="font-mono">v{v.versionNumber}</span>
                        <Badge variant={v.status === "PUBLISHED" ? "default" : "secondary"} className="text-[10px]">
                          {v.status}
                        </Badge>
                        {v.status === "DRAFT" && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-5 px-1.5 text-[11px] text-emerald-700 dark:text-emerald-400"
                            disabled={busy}
                            onClick={() => publishQuestionnaireVersion(v._id)}
                          >
                            Publish
                          </Button>
                        )}
                        {v.status === "PUBLISHED" && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-5 px-1.5 text-[11px]"
                            disabled={busy}
                            onClick={() => archiveQuestionnaireVersion(v._id)}
                          >
                            Archive
                          </Button>
                        )}
                      </div>
                    ))
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => setShowPreview((p) => !p)}>
                    <Eye className="w-3.5 h-3.5 mr-1" /> {showPreview ? "Hide Preview" : "Live Preview"}
                  </Button>
                  <Button type="button" size="sm" onClick={saveQuestionnaireDraft} disabled={busy} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                    Save Draft Version
                  </Button>
                </div>
              </div>

              {/* Sections */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold">Sections ({sections.length})</h4>
                  <Button type="button" size="sm" variant="outline" onClick={addSection}>
                    <Plus className="w-3.5 h-3.5 mr-1" /> Add Section
                  </Button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {sections.map((sec, sIdx) => (
                    <div key={sIdx} className="rounded border p-2.5 grid gap-2 sm:grid-cols-3 items-end">
                      <div className="space-y-1">
                        <Label className="text-xs">Key</Label>
                        <Input
                          value={sec.key}
                          onChange={(e) =>
                            setSections((prev) =>
                              prev.map((s, i) => (i === sIdx ? { ...s, key: e.target.value } : s))
                            )
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Title (EN)</Label>
                        <Input
                          value={sec.title.en}
                          onChange={(e) =>
                            setSections((prev) =>
                              prev.map((s, i) =>
                                i === sIdx ? { ...s, title: { ...s.title, en: e.target.value } } : s
                              )
                            )
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Title (TE)</Label>
                        <Input
                          value={sec.title.te || ""}
                          onChange={(e) =>
                            setSections((prev) =>
                              prev.map((s, i) =>
                                i === sIdx ? { ...s, title: { ...s.title, te: e.target.value } } : s
                              )
                            )
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Questions */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold">Questions ({questions.length})</h4>
                  <Button type="button" size="sm" variant="outline" onClick={addQuestion}>
                    <Plus className="w-3.5 h-3.5 mr-1" /> Add Question
                  </Button>
                </div>
                {questions.map((q, qIdx) => {
                  const visRule = q.visibilityRule && "field" in q.visibilityRule ? q.visibilityRule : null;
                  const firstMap = q.featureMappings?.[0] || null;
                  const mapWhen = firstMap && "field" in firstMap.when ? firstMap.when : null;
                  return (
                    <div key={qIdx} className="rounded-lg border p-3.5 space-y-3 bg-card">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-mono text-muted-foreground">
                          #{qIdx + 1} • {q.key}
                        </span>
                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-1.5 text-xs">
                            <input
                              type="checkbox"
                              checked={Boolean(q.validation?.required)}
                              onChange={(e) =>
                                updateQuestion(qIdx, {
                                  validation: { ...q.validation, required: e.target.checked },
                                })
                              }
                            />
                            Required
                          </label>
                          <Button type="button" size="sm" variant="ghost" className="h-7 text-destructive" onClick={() => removeQuestion(qIdx)}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-4">
                        <div className="space-y-1">
                          <Label className="text-xs">Question Key</Label>
                          <Input
                            value={q.key}
                            onChange={(e) => updateQuestion(qIdx, { key: e.target.value.trim() })}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Section</Label>
                          <select
                            className="w-full h-10 rounded-md border border-input bg-background px-2 text-xs"
                            value={q.sectionKey}
                            onChange={(e) => updateQuestion(qIdx, { sectionKey: e.target.value })}
                          >
                            {sections.map((s) => (
                              <option key={s.key} value={s.key}>
                                {s.title.en}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Input Type</Label>
                          <select
                            className="w-full h-10 rounded-md border border-input bg-background px-2 text-xs"
                            value={q.inputType}
                            onChange={(e) =>
                              updateQuestion(qIdx, {
                                inputType: e.target.value as QuestionnaireQuestion["inputType"],
                              })
                            }
                          >
                            {INPUT_TYPES.map((it) => (
                              <option key={it} value={it}>
                                {it}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Order</Label>
                          <Input
                            type="number"
                            value={q.order}
                            onChange={(e) => updateQuestion(qIdx, { order: Number(e.target.value) || 1 })}
                          />
                        </div>
                        <div className="space-y-1 sm:col-span-2">
                          <Label className="text-xs">Question Label (EN)</Label>
                          <Input
                            value={q.title.en}
                            onChange={(e) =>
                              updateQuestion(qIdx, { title: { ...q.title, en: e.target.value } })
                            }
                          />
                        </div>
                        <div className="space-y-1 sm:col-span-2">
                          <Label className="text-xs">Question Label (TE)</Label>
                          <Input
                            value={q.title.te || ""}
                            onChange={(e) =>
                              updateQuestion(qIdx, { title: { ...q.title, te: e.target.value } })
                            }
                          />
                        </div>
                      </div>

                      {/* Options editor for select/checkbox */}
                      {(q.inputType === "single_select" ||
                        q.inputType === "multi_select" ||
                        q.inputType === "checkbox") && (
                        <div className="space-y-1">
                          <Label className="text-xs">Options (one per line: value|English Label|Telugu Label)</Label>
                          <Textarea
                            rows={2}
                            value={(q.options || [])
                              .map((o) => `${o.value}|${o.label.en}|${o.label.te || ""}`)
                              .join("\n")}
                            onChange={(e) => {
                              const parsed = e.target.value
                                .split("\n")
                                .map((line) => line.trim())
                                .filter(Boolean)
                                .map((line) => {
                                  const [val, en, te] = line.split("|");
                                  return {
                                    value: (val || "").trim(),
                                    label: { en: (en || val || "").trim(), te: (te || "").trim() },
                                  };
                                });
                              updateQuestion(qIdx, { options: parsed });
                            }}
                          />
                        </div>
                      )}

                      {/* Visibility Rule & Feature Mapping */}
                      <div className="grid gap-2.5 sm:grid-cols-2 pt-2 border-t text-xs">
                        <div className="space-y-1">
                          <Label className="text-xs">Show Only When (field = true/value)</Label>
                          <div className="flex gap-1.5">
                            <Input
                              placeholder="field key (optional)"
                              value={visRule ? String((visRule as { field?: unknown }).field ?? "") : ""}
                              onChange={(e) => {
                                const f = e.target.value.trim();
                                updateQuestion(qIdx, {
                                  visibilityRule: f
                                    ? { field: f, op: "eq", value: (visRule as { value?: unknown })?.value ?? true }
                                    : null,
                                });
                              }}
                            />
                            <Input
                              placeholder="true or value"
                              value={visRule ? String((visRule as { value?: unknown }).value ?? "") : ""}
                              onChange={(e) => {
                                if (!visRule?.field) return;
                                const raw = e.target.value.trim();
                                const val = raw === "true" ? true : raw === "false" ? false : raw;
                                updateQuestion(qIdx, {
                                  visibilityRule: { field: visRule.field, op: "eq", value: val },
                                });
                              }}
                            />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Recommend Feature Key (when this question = true/value)</Label>
                          <div className="flex gap-1.5">
                            <Input
                              placeholder="featureKey (e.g. booking_inquiry)"
                              value={firstMap?.featureKey || ""}
                              onChange={(e) => {
                                const fk = e.target.value.trim();
                                updateQuestion(qIdx, {
                                  featureMappings: fk
                                    ? [
                                        {
                                          when: mapWhen || { field: q.key, op: "eq", value: true },
                                          featureKey: fk,
                                          mode: firstMap?.mode || "RECOMMENDED",
                                        },
                                      ]
                                    : [],
                                });
                              }}
                            />
                            <select
                              className="h-10 rounded-md border border-input bg-background px-2 text-xs"
                              value={firstMap?.mode || "RECOMMENDED"}
                              onChange={(e) => {
                                if (!firstMap) return;
                                updateQuestion(qIdx, {
                                  featureMappings: [
                                    {
                                      ...firstMap,
                                      mode: e.target.value as "RECOMMENDED" | "DEFAULT_SELECTED" | "REQUIRED",
                                    },
                                  ],
                                });
                              }}
                            >
                              <option value="RECOMMENDED">RECOMMENDED</option>
                              <option value="DEFAULT_SELECTED">DEFAULT_SELECTED</option>
                              <option value="REQUIRED">REQUIRED</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Live Rule Preview */}
              {showPreview && (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-sm flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Interactive Rule Engine Preview ({previewEval.visibleQuestionKeys.length} visible)
                    </h4>
                    <Button size="sm" variant="ghost" onClick={() => setPreviewAnswers({})}>
                      Reset Sample Answers
                    </Button>
                  </div>
                  {questions
                    .filter((q) => previewEval.visibleQuestionKeys.includes(q.key))
                    .map((q) => (
                      <div key={q.key} className="flex flex-wrap items-center justify-between gap-2 rounded bg-background border p-2.5 text-xs">
                        <span className="font-medium">
                          {pick(q.title)} {previewEval.requiredQuestionKeys.includes(q.key) ? "*" : ""}
                        </span>
                        {q.inputType === "yes_no" ? (
                          <div className="flex gap-1.5">
                            <Button
                              size="sm"
                              variant={previewAnswers[q.key] === true ? "default" : "outline"}
                              className="h-7 text-xs"
                              onClick={() => setPreviewAnswers({ ...previewAnswers, [q.key]: true })}
                            >
                              Yes
                            </Button>
                            <Button
                              size="sm"
                              variant={previewAnswers[q.key] === false ? "default" : "outline"}
                              className="h-7 text-xs"
                              onClick={() => setPreviewAnswers({ ...previewAnswers, [q.key]: false })}
                            >
                              No
                            </Button>
                          </div>
                        ) : (
                          <Input
                            className="h-8 max-w-xs text-xs"
                            placeholder="Test answer..."
                            value={String(previewAnswers[q.key] || "")}
                            onChange={(e) =>
                              setPreviewAnswers({ ...previewAnswers, [q.key]: e.target.value })
                            }
                          />
                        )}
                      </div>
                    ))}
                  <div className="text-xs text-muted-foreground flex flex-wrap gap-3">
                    <span>
                      <strong>Recommended:</strong>{" "}
                      {previewEval.featureRecommendations.recommended.join(", ") || "None"}
                    </span>
                    <span>
                      <strong>Default Selected:</strong>{" "}
                      {previewEval.featureRecommendations.defaultSelected.join(", ") || "None"}
                    </span>
                    <span>
                      <strong>Required:</strong>{" "}
                      {previewEval.featureRecommendations.required.join(", ") || "None"}
                    </span>
                  </div>
                  {Object.keys(previewEval.fieldErrors).length > 0 && (
                    <p className="text-xs text-amber-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      Validation preview: {Object.keys(previewEval.fieldErrors).length} required field(s) unfilled.
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
