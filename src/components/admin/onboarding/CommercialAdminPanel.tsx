"use client";

import React, { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Database, Lock, Plus, Sparkles, Tag, Ticket } from "lucide-react";

interface LocalizedText {
  en: string;
  te?: string;
}

export interface AdminFeatureItem {
  _id: string;
  key: string;
  category: string;
  billingGroup: string;
  name: LocalizedText;
  description?: LocalizedText;
  isBase?: boolean;
  isRequired?: boolean;
  isRecommended?: boolean;
  isDefaultSelected?: boolean;
  dependencyKeys?: string[];
  conflictKeys?: string[];
  status: string;
  sortOrder?: number;
}

const FEATURE_FIELD_LABELS: Record<string, string> = {
  key: "Feature Key",
  category: "Category",
  billingGroup: "Billing Group",
  "name.en": "Name (English)",
  "name.te": "Name (Telugu)",
  "description.en": "Description (English)",
  "description.te": "Description (Telugu)",
  dependencyKeys: "Dependencies",
};

export interface AdminPricingRuleItem {
  _id: string;
  featureKey: string;
  mode: string;
  scope: string;
  businessTypeKey?: string | null;
  tierKey?: string | null;
  amountPaise: number | null;
  recurringPeriod?: string;
  discountEligible?: boolean;
  includedInBase?: boolean;
  status: string;
  versionNumber: number;
}

export interface AdminCouponItem {
  _id: string;
  code: string;
  discountType: string;
  value: number;
  minEligibleSubtotalPaise?: number;
  maxDiscountPaise?: number | null;
  currentUsageCount: number;
  globalUsageLimit?: number | null;
  perClientUsageLimit?: number;
  validTo?: string | null;
  status: string;
}

export interface AdminDisclosureItem {
  _id: string;
  requestId: string;
  requestCode?: string;
  businessName?: string;
  clientId: string;
  clientCode?: string;
  clientName?: string;
  state: string;
  clientReason?: string;
  adminNote?: string;
  requestedAt: string;
}

interface Props {
  features: AdminFeatureItem[];
  rules: AdminPricingRuleItem[];
  coupons: AdminCouponItem[];
  disclosures: AdminDisclosureItem[];
  locale: "en" | "te";
  onRefresh: () => Promise<void>;
  onNotice: (msg: string) => void;
  onError: (msg: string) => void;
}

const FEATURE_CATEGORIES = [
  "base",
  "page",
  "function",
  "design",
  "integration",
  "infrastructure",
  "maintenance",
];

const BILLING_GROUPS = [
  "ONE_TIME_DEVELOPMENT",
  "RECURRING_INFRASTRUCTURE",
  "RECURRING_MAINTENANCE",
  "PASS_THROUGH",
];

function formatINR(paise: number | null | undefined): string {
  if (paise === null || paise === undefined) return "Custom Quote";
  return `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function CommercialAdminPanel({
  features,
  rules,
  coupons,
  disclosures,
  locale,
  onRefresh,
  onNotice,
  onError,
}: Props) {
  const [busy, setBusy] = useState(false);

  // Feature form
  const [showFeatureForm, setShowFeatureForm] = useState(false);
  const [fId, setFId] = useState<string | undefined>(undefined);
  const [fKey, setFKey] = useState("");
  const [fCat, setFCat] = useState("page");
  const [fBilling, setFBilling] = useState("ONE_TIME_DEVELOPMENT");
  const [fNameEn, setFNameEn] = useState("");
  const [fNameTe, setFNameTe] = useState("");
  const [fDescEn, setFDescEn] = useState("");
  const [fDescTe, setFDescTe] = useState("");
  const [fRequired, setFRequired] = useState(false);
  const [fRecommended, setFRecommended] = useState(false);
  const [fDefaultSel, setFDefaultSel] = useState(false);
  const [fDeps, setFDeps] = useState("");
  const [featureErrors, setFeatureErrors] = useState<Record<string, string>>({});

  // Pricing rule form
  const [showRuleForm, setShowRuleForm] = useState(false);
  const [rFeatureKey, setRFeatureKey] = useState("");
  const [rMode, setRMode] = useState("FIXED");
  const [rScope, setRScope] = useState("GLOBAL");
  const [rTypeKey, setRTypeKey] = useState("");
  const [rTierKey, setRTierKey] = useState("");
  const [rAmountInr, setRAmountInr] = useState("");
  const [rRecurring, setRRecurring] = useState("NONE");
  const [rDiscountEligible, setRDiscountEligible] = useState(true);

  // Coupon form
  const [showCouponForm, setShowCouponForm] = useState(false);
  const [cCode, setCCode] = useState("");
  const [cType, setCType] = useState<"PERCENTAGE" | "FIXED_PAISE">("PERCENTAGE");
  const [cValue, setCValue] = useState("10");
  const [cMinInr, setCMinInr] = useState("0");
  const [cMaxInr, setCMaxInr] = useState("");
  const [cGlobalLimit, setCGlobalLimit] = useState("50");
  const [cPerClient, setCPerClient] = useState("1");

  // Disclosure note map
  const [discNotes, setDiscNotes] = useState<Record<string, string>>({});

  const pick = (t?: LocalizedText) => (locale === "te" && t?.te ? t.te : t?.en || "");

  const openNewFeature = () => {
    setFId(undefined);
    setFKey("");
    setFCat("page");
    setFBilling("ONE_TIME_DEVELOPMENT");
    setFNameEn("");
    setFNameTe("");
    setFDescEn("");
    setFDescTe("");
    setFRequired(false);
    setFRecommended(false);
    setFDefaultSel(false);
    setFDeps("");
    setFeatureErrors({});
    setShowFeatureForm(true);
  };

  const openEditFeature = (f: AdminFeatureItem) => {
    setFId(f._id);
    setFKey(f.key);
    setFCat(f.category);
    setFBilling(f.billingGroup);
    setFNameEn(f.name.en);
    setFNameTe(f.name.te || "");
    setFDescEn(f.description?.en || "");
    setFDescTe(f.description?.te || "");
    setFRequired(Boolean(f.isRequired));
    setFRecommended(Boolean(f.isRecommended));
    setFDefaultSel(Boolean(f.isDefaultSelected));
    setFDeps((f.dependencyKeys || []).join(", "));
    setFeatureErrors({});
    setShowFeatureForm(true);
  };

  const saveFeature = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeatureErrors({});
    setBusy(true);
    try {
      const res = await fetch("/api/admin/onboarding/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upsert_feature",
          id: fId,
          key: fKey.trim().toLowerCase(),
          category: fCat,
          billingGroup: fBilling,
          name: { en: fNameEn.trim(), te: fNameTe.trim() },
          description: { en: fDescEn.trim(), te: fDescTe.trim() },
          isRequired: fRequired,
          isRecommended: fRecommended,
          isDefaultSelected: fDefaultSel,
          dependencyKeys: fDeps
            .split(",")
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean),
        }),
      }).then((r) => r.json());
      if (res.success) {
        onNotice(fId ? "Feature updated." : "Draft feature created.");
        setShowFeatureForm(false);
        await onRefresh();
      } else if (res.error?.fieldErrors) {
        setFeatureErrors(res.error.fieldErrors);
      } else {
        onError(res.error?.message || "Failed to save feature.");
      }
    } catch {
      onError("Unable to complete the save. Refresh the catalog to check before retrying.");
    } finally {
      setBusy(false);
    }
  };

  const setFeatureStatus = async (id: string, status: "DRAFT" | "PUBLISHED" | "ARCHIVED") => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/onboarding/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "set_feature_status", id, status }),
      }).then((r) => r.json());
      if (res.success) {
        onNotice(`Feature marked ${status}.`);
        await onRefresh();
      } else {
        onError(res.error?.message || "Failed to update feature status.");
      }
    } finally {
      setBusy(false);
    }
  };

  const seedDraftCatalog = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/onboarding/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "seed_draft_catalog" }),
      }).then((r) => r.json());
      if (res.success) {
        onNotice(`Seeded ${res.data.created} draft starter catalog feature(s) with zero published prices.`);
        await onRefresh();
      } else {
        onError(res.error?.message || "Catalog seed failed.");
      }
    } finally {
      setBusy(false);
    }
  };

  const publishCatalogSnapshot = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/onboarding/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "publish_catalog_snapshot" }),
      }).then((r) => r.json());
      if (res.success) {
        onNotice(`Published immutable catalog snapshot v${res.data.snapshot.versionNumber}.`);
        await onRefresh();
      } else {
        onError(res.error?.message || "Snapshot publish failed.");
      }
    } finally {
      setBusy(false);
    }
  };

  const savePricingRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const amountPaise =
        rMode === "CUSTOM"
          ? null
          : rMode === "FREE"
          ? 0
          : Math.round(Number(rAmountInr || 0) * 100);
      const res = await fetch("/api/admin/onboarding/pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_draft_rule",
          featureKey: rFeatureKey.trim().toLowerCase(),
          mode: rMode,
          scope: rScope,
          businessTypeKey: rScope === "BUSINESS_TYPE" ? rTypeKey.trim().toLowerCase() : null,
          tierKey: rTierKey.trim().toLowerCase() || null,
          amountPaise,
          recurringPeriod: rMode === "RECURRING" ? (rRecurring === "NONE" ? "ANNUAL" : rRecurring) : "NONE",
          discountEligible: rDiscountEligible,
          includedInBase: rMode === "FREE",
        }),
      }).then((r) => r.json());
      if (res.success) {
        onNotice(`Created draft pricing rule v${res.data.rule.versionNumber} for ${rFeatureKey}.`);
        setShowRuleForm(false);
        await onRefresh();
      } else {
        onError(res.error?.message || "Failed to create pricing rule.");
      }
    } finally {
      setBusy(false);
    }
  };

  const pricingAction = async (id: string, action: "publish_rule" | "archive_rule") => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/onboarding/pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id }),
      }).then((r) => r.json());
      if (res.success) {
        onNotice(action === "publish_rule" ? "Pricing rule published." : "Pricing rule archived.");
        await onRefresh();
      } else {
        onError(res.error?.message || "Pricing rule update failed.");
      }
    } finally {
      setBusy(false);
    }
  };

  const seedTestPricingDrafts = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/onboarding/pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "seed_test_pricing_drafts" }),
      }).then((r) => r.json());
      if (res.success) {
        onNotice(`Created ${res.data.created} TEST-ONLY DRAFT pricing rule(s). Review and publish individually for isolated UAT.`);
        await onRefresh();
      } else {
        onError(res.error?.message || "Failed to seed test pricing drafts.");
      }
    } finally {
      setBusy(false);
    }
  };

  const saveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const val =
        cType === "PERCENTAGE"
          ? Math.round(Number(cValue))
          : Math.round(Number(cValue) * 100);
      const res = await fetch("/api/admin/onboarding/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upsert_coupon",
          code: cCode.trim().toUpperCase(),
          discountType: cType,
          value: val,
          minEligibleSubtotalPaise: Math.round(Number(cMinInr || 0) * 100),
          maxDiscountPaise: cMaxInr ? Math.round(Number(cMaxInr) * 100) : null,
          globalUsageLimit: cGlobalLimit ? Number(cGlobalLimit) : null,
          perClientUsageLimit: Number(cPerClient) || 1,
        }),
      }).then((r) => r.json());
      if (res.success) {
        onNotice(`Draft coupon ${res.data.coupon.code} created.`);
        setShowCouponForm(false);
        setCCode("");
        await onRefresh();
      } else {
        onError(res.error?.message || "Failed to save coupon.");
      }
    } finally {
      setBusy(false);
    }
  };

  const setCouponStatus = async (id: string, status: "DRAFT" | "PUBLISHED" | "ARCHIVED") => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/onboarding/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "set_status", id, status }),
      }).then((r) => r.json());
      if (res.success) {
        onNotice(`Coupon updated to ${status}.`);
        await onRefresh();
      } else {
        onError(res.error?.message || "Coupon update failed.");
      }
    } finally {
      setBusy(false);
    }
  };

  const decideDisclosure = async (id: string, decision: "APPROVED" | "REJECTED" | "REVOKED") => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/onboarding/disclosures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, decision, adminNote: discNotes[id] || "" }),
      }).then((r) => r.json());
      if (res.success) {
        onNotice(`Disclosure marked ${decision}.`);
        await onRefresh();
      } else {
        onError(res.error?.message || "Disclosure decision failed.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Tabs defaultValue="catalog" className="space-y-4">
      <TabsList className="flex flex-wrap h-auto">
        <TabsTrigger value="catalog" className="gap-1.5">
          <Database className="w-3.5 h-3.5" /> Feature Catalog ({features.length})
        </TabsTrigger>
        <TabsTrigger value="pricing" className="gap-1.5">
          <Tag className="w-3.5 h-3.5" /> Pricing Rules ({rules.length})
        </TabsTrigger>
        <TabsTrigger value="coupons" className="gap-1.5">
          <Ticket className="w-3.5 h-3.5" /> Coupons ({coupons.length})
        </TabsTrigger>
        <TabsTrigger value="disclosures" className="gap-1.5">
          <Lock className="w-3.5 h-3.5" /> Disclosures ({disclosures.length})
        </TabsTrigger>
      </TabsList>

      {/* CATALOG */}
      <TabsContent value="catalog">
        <Card>
          <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">Feature &amp; Page Catalog</CardTitle>
              <CardDescription>
                Author pages, business modules, dependencies, and tiers. Published items appear in Step 4 of the client intake form (without prices).
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={openNewFeature} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                <Plus className="w-4 h-4 mr-1" /> Add Feature
              </Button>
              <Button size="sm" variant="outline" onClick={seedDraftCatalog} disabled={busy}>
                <Sparkles className="w-4 h-4 mr-1" /> Seed Draft Starter Catalog
              </Button>
              <Button size="sm" variant="outline" onClick={publishCatalogSnapshot} disabled={busy || features.length === 0}>
                Publish Snapshot
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {showFeatureForm && (
              <form onSubmit={saveFeature} className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm">{fId ? "Edit Feature" : "New Catalog Feature (Draft)"}</h3>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setShowFeatureForm(false)}>
                    Cancel
                  </Button>
                </div>
                {Object.keys(featureErrors).length > 0 && (
                  <ul role="alert" className="list-disc space-y-1 pl-5 text-sm text-destructive">
                    {Object.entries(featureErrors).map(([path, message]) => {
                      const field = path.replace(/\.\d+$/, "");
                      return (
                        <li key={path}>
                          {field === "form" ? message : <><strong>{FEATURE_FIELD_LABELS[field] ?? field}</strong> {message}</>}
                        </li>
                      );
                    })}
                  </ul>
                )}
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <Label htmlFor="catalog-feature-key">Feature Key *</Label>
                    <Input id="catalog-feature-key" aria-invalid={Boolean(featureErrors.key)} placeholder="e.g. booking_inquiry" value={fKey} onChange={(e) => setFKey(e.target.value)} required />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="catalog-feature-category">Category</Label>
                    <select id="catalog-feature-category" aria-invalid={Boolean(featureErrors.category)} className="w-full h-10 rounded-md border border-input bg-background px-2 text-sm" value={fCat} onChange={(e) => setFCat(e.target.value)}>
                      {FEATURE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="catalog-feature-billing">Billing Group</Label>
                    <select id="catalog-feature-billing" aria-invalid={Boolean(featureErrors.billingGroup)} className="w-full h-10 rounded-md border border-input bg-background px-2 text-sm" value={fBilling} onChange={(e) => setFBilling(e.target.value)}>
                      {BILLING_GROUPS.map((b) => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="catalog-feature-name-en">Name (English) *</Label>
                    <Input id="catalog-feature-name-en" aria-invalid={Boolean(featureErrors["name.en"])} value={fNameEn} onChange={(e) => setFNameEn(e.target.value)} required />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="catalog-feature-name-te">Name (Telugu)</Label>
                    <Input id="catalog-feature-name-te" aria-invalid={Boolean(featureErrors["name.te"])} value={fNameTe} onChange={(e) => setFNameTe(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="catalog-feature-dependencies">Dependencies (comma keys)</Label>
                    <Input id="catalog-feature-dependencies" aria-invalid={Object.keys(featureErrors).some((path) => path === "dependencyKeys" || path.startsWith("dependencyKeys."))} placeholder="contact_page" value={fDeps} onChange={(e) => setFDeps(e.target.value)} />
                  </div>
                  <div className="space-y-1 sm:col-span-3">
                    <Label htmlFor="catalog-feature-description-en">Description (English)</Label>
                    <Input id="catalog-feature-description-en" aria-invalid={Boolean(featureErrors["description.en"])} value={fDescEn} onChange={(e) => setFDescEn(e.target.value)} />
                  </div>
                  <div className="space-y-1 sm:col-span-3">
                    <Label htmlFor="catalog-feature-description-te">Description (Telugu)</Label>
                    <Input id="catalog-feature-description-te" aria-invalid={Boolean(featureErrors["description.te"])} value={fDescTe} onChange={(e) => setFDescTe(e.target.value)} />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap gap-4 text-xs">
                    <label className="flex items-center gap-1.5"><input type="checkbox" checked={fRequired} onChange={(e) => setFRequired(e.target.checked)} /> Required</label>
                    <label className="flex items-center gap-1.5"><input type="checkbox" checked={fRecommended} onChange={(e) => setFRecommended(e.target.checked)} /> Recommended</label>
                    <label className="flex items-center gap-1.5"><input type="checkbox" checked={fDefaultSel} onChange={(e) => setFDefaultSel(e.target.checked)} /> Default Selected</label>
                  </div>
                  <Button type="submit" size="sm" disabled={busy} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                    {fId ? "Update Feature" : "Create Draft Feature"}
                  </Button>
                </div>
              </form>
            )}

            {features.length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-center space-y-2">
                <p className="text-sm text-muted-foreground">
                  No catalog features configured yet. Click &ldquo;Add Feature&rdquo; or &ldquo;Seed Draft Starter Catalog&rdquo; to load 16 reviewable draft features.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {features.map((f) => (
                  <div key={f._id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <span className="font-medium">{pick(f.name)}</span>{" "}
                      <span className="text-xs font-mono text-muted-foreground">({f.key})</span>
                      {f.description?.en && (
                        <p className="text-xs text-muted-foreground truncate max-w-xl">{f.description.en}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" className="text-[10px]">{f.category}</Badge>
                      <Badge variant={f.status === "PUBLISHED" ? "default" : "secondary"}>{f.status}</Badge>
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => openEditFeature(f)}>
                        Edit
                      </Button>
                      {f.status !== "PUBLISHED" ? (
                        <Button size="sm" variant="outline" className="h-7 px-2 text-xs" disabled={busy} onClick={() => setFeatureStatus(f._id, "PUBLISHED")}>
                          Publish
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" className="h-7 px-2 text-xs" disabled={busy} onClick={() => setFeatureStatus(f._id, "ARCHIVED")}>
                          Archive
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* PRICING */}
      <TabsContent value="pricing">
        <Card>
          <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">Pricing Rules (INR &rarr; Integer Paise)</CardTitle>
              <CardDescription>
                Zero prices are published by default. Missing or CUSTOM rates trigger manual quotation review (never ₹0).
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => setShowRuleForm(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                <Plus className="w-4 h-4 mr-1" /> Add Pricing Rule
              </Button>
              <Button size="sm" variant="outline" onClick={seedTestPricingDrafts} disabled={busy}>
                <Sparkles className="w-4 h-4 mr-1" /> Seed Test-Only Draft Rates
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {showRuleForm && (
              <form onSubmit={savePricingRule} className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm">New Draft Pricing Rule</h3>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setShowRuleForm(false)}>
                    Cancel
                  </Button>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <Label>Feature Key *</Label>
                    <Input
                      list="catalog-feature-keys"
                      placeholder="base_website"
                      value={rFeatureKey}
                      onChange={(e) => setRFeatureKey(e.target.value)}
                      required
                    />
                    <datalist id="catalog-feature-keys">
                      {features.map((f) => <option key={f._id} value={f.key} />)}
                    </datalist>
                  </div>
                  <div className="space-y-1">
                    <Label>Mode</Label>
                    <select className="w-full h-10 rounded-md border border-input bg-background px-2 text-sm" value={rMode} onChange={(e) => setRMode(e.target.value)}>
                      <option value="FIXED">FIXED (One-time)</option>
                      <option value="FREE">FREE / Included in Base</option>
                      <option value="QUANTITY">QUANTITY (Per unit)</option>
                      <option value="TIER">TIER (Requires tierKey)</option>
                      <option value="RECURRING">RECURRING (Monthly/Annual)</option>
                      <option value="CUSTOM">CUSTOM (Manual Quote)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>Amount (₹ INR)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="e.g. 5000"
                      disabled={rMode === "CUSTOM" || rMode === "FREE"}
                      value={rAmountInr}
                      onChange={(e) => setRAmountInr(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Scope</Label>
                    <select className="w-full h-10 rounded-md border border-input bg-background px-2 text-sm" value={rScope} onChange={(e) => setRScope(e.target.value)}>
                      <option value="GLOBAL">GLOBAL</option>
                      <option value="BUSINESS_TYPE">BUSINESS_TYPE Override</option>
                    </select>
                  </div>
                  {rScope === "BUSINESS_TYPE" && (
                    <div className="space-y-1">
                      <Label>Business Type Key</Label>
                      <Input placeholder="photography-studio" value={rTypeKey} onChange={(e) => setRTypeKey(e.target.value)} />
                    </div>
                  )}
                  {rMode === "TIER" && (
                    <div className="space-y-1">
                      <Label>Tier Key</Label>
                      <Input placeholder="basic or advanced" value={rTierKey} onChange={(e) => setRTierKey(e.target.value)} />
                    </div>
                  )}
                  {rMode === "RECURRING" && (
                    <div className="space-y-1">
                      <Label>Recurring Period</Label>
                      <select className="w-full h-10 rounded-md border border-input bg-background px-2 text-sm" value={rRecurring} onChange={(e) => setRRecurring(e.target.value)}>
                        <option value="ANNUAL">ANNUAL</option>
                        <option value="MONTHLY">MONTHLY</option>
                      </select>
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-1.5 text-xs">
                    <input type="checkbox" checked={rDiscountEligible} onChange={(e) => setRDiscountEligible(e.target.checked)} />
                    Eligible for coupon discounts (one-time dev only)
                  </label>
                  <Button type="submit" size="sm" disabled={busy} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                    Create Draft Rule
                  </Button>
                </div>
              </form>
            )}

            {rules.length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                No pricing rules configured yet. Add individual rules or seed test-only draft rates for isolated UAT.
              </div>
            ) : (
              <div className="space-y-2">
                {rules.map((r) => (
                  <div key={r._id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm">
                    <div>
                      <span className="font-mono font-medium">{r.featureKey}</span>{" "}
                      <span className="text-xs text-muted-foreground">
                        [{r.mode} • {r.scope}{r.businessTypeKey ? `:${r.businessTypeKey}` : ""}{r.tierKey ? `/${r.tierKey}` : ""}] v{r.versionNumber}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold tabular-nums">{formatINR(r.amountPaise)}</span>
                      <Badge variant={r.status === "PUBLISHED" ? "default" : "secondary"}>{r.status}</Badge>
                      {r.status !== "PUBLISHED" && (
                        <Button size="sm" variant="outline" className="h-7 px-2 text-xs" disabled={busy} onClick={() => pricingAction(r._id, "publish_rule")}>
                          Publish
                        </Button>
                      )}
                      {r.status === "PUBLISHED" && (
                        <Button size="sm" variant="outline" className="h-7 px-2 text-xs" disabled={busy} onClick={() => pricingAction(r._id, "archive_rule")}>
                          Archive
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* COUPONS */}
      <TabsContent value="coupons">
        <Card>
          <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">Discount Coupons</CardTitle>
              <CardDescription>
                Admin-issued codes only (never listed publicly). Discounts apply only to eligible one-time development features.
              </CardDescription>
            </div>
            <Button size="sm" onClick={() => setShowCouponForm(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              <Plus className="w-4 h-4 mr-1" /> Create Coupon
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {showCouponForm && (
              <form onSubmit={saveCoupon} className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm">New Draft Coupon</h3>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setShowCouponForm(false)}>
                    Cancel
                  </Button>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <Label>Coupon Code *</Label>
                    <Input placeholder="BTSUAT10" value={cCode} onChange={(e) => setCCode(e.target.value.toUpperCase())} required />
                  </div>
                  <div className="space-y-1">
                    <Label>Discount Type</Label>
                    <select className="w-full h-10 rounded-md border border-input bg-background px-2 text-sm" value={cType} onChange={(e) => setCType(e.target.value as "PERCENTAGE" | "FIXED_PAISE")}>
                      <option value="PERCENTAGE">Percentage (%)</option>
                      <option value="FIXED_PAISE">Fixed Amount (₹ INR)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>{cType === "PERCENTAGE" ? "Percent (1–100) *" : "Amount (₹ INR) *"}</Label>
                    <Input type="number" value={cValue} onChange={(e) => setCValue(e.target.value)} required />
                  </div>
                  <div className="space-y-1">
                    <Label>Min Eligible Subtotal (₹)</Label>
                    <Input type="number" value={cMinInr} onChange={(e) => setCMinInr(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label>Max Discount Cap (₹, optional)</Label>
                    <Input type="number" value={cMaxInr} onChange={(e) => setCMaxInr(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label>Global / Per-Client Limit</Label>
                    <div className="flex gap-2">
                      <Input type="number" placeholder="Global" value={cGlobalLimit} onChange={(e) => setCGlobalLimit(e.target.value)} />
                      <Input type="number" placeholder="Per client" value={cPerClient} onChange={(e) => setCPerClient(e.target.value)} />
                    </div>
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button type="submit" size="sm" disabled={busy} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                    Create Draft Coupon
                  </Button>
                </div>
              </form>
            )}

            {coupons.length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                No coupons configured yet. Click &ldquo;Create Coupon&rdquo; to issue a test coupon.
              </div>
            ) : (
              <div className="space-y-2">
                {coupons.map((c) => (
                  <div key={c._id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm">
                    <div>
                      <span className="font-mono font-semibold">{c.code}</span>{" "}
                      <span className="text-xs text-muted-foreground">
                        ({c.discountType === "PERCENTAGE" ? `${c.value}% off` : `${formatINR(c.value)} off`})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">
                        Used {c.currentUsageCount}/{c.globalUsageLimit ?? "∞"}
                      </Badge>
                      <Badge variant={c.status === "PUBLISHED" ? "default" : "secondary"}>{c.status}</Badge>
                      {c.status !== "PUBLISHED" ? (
                        <Button size="sm" variant="outline" className="h-7 px-2 text-xs" disabled={busy} onClick={() => setCouponStatus(c._id, "PUBLISHED")}>
                          Activate
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" className="h-7 px-2 text-xs" disabled={busy} onClick={() => setCouponStatus(c._id, "ARCHIVED")}>
                          Deactivate
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* DISCLOSURES */}
      <TabsContent value="disclosures">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Feature Pricing Disclosure Queue</CardTitle>
            <CardDescription>
              Approve, reject, or revoke client requests for itemized feature-level pricing. Itemized rates remain hidden on the server until explicitly approved.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {disclosures.length === 0 ? (
              <p className="text-sm text-muted-foreground">No pricing disclosure requests yet.</p>
            ) : (
              disclosures.map((d) => (
                <div key={d._id} className="rounded-md border p-3 space-y-2 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-mono font-semibold text-xs">
                        {d.requestCode || d.requestId} • {d.clientCode || "Client"} {d.businessName ? `(${d.businessName})` : ""}
                      </p>
                      {d.clientReason && <p className="text-xs text-muted-foreground mt-0.5">{d.clientReason}</p>}
                    </div>
                    <Badge variant={d.state === "APPROVED" ? "default" : "secondary"}>{d.state}</Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      className="h-8 text-xs max-w-xs"
                      placeholder="Optional admin decision note..."
                      value={discNotes[d._id] ?? d.adminNote ?? ""}
                      onChange={(e) => setDiscNotes({ ...discNotes, [d._id]: e.target.value })}
                    />
                    {d.state !== "APPROVED" && (
                      <Button size="sm" variant="outline" className="h-8 text-xs" disabled={busy} onClick={() => decideDisclosure(d._id, "APPROVED")}>
                        Approve
                      </Button>
                    )}
                    {d.state === "APPROVED" && (
                      <Button size="sm" variant="outline" className="h-8 text-xs" disabled={busy} onClick={() => decideDisclosure(d._id, "REVOKED")}>
                        Revoke
                      </Button>
                    )}
                    {d.state === "PENDING" && (
                      <Button size="sm" variant="ghost" className="h-8 text-xs" disabled={busy} onClick={() => decideDisclosure(d._id, "REJECTED")}>
                        Reject
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
