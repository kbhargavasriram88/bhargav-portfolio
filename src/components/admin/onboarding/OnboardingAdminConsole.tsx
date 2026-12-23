"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  KpiMetricCard,
  OB_TOKENS,
  OnboardingErrorState,
  StatusBadge,
} from "@/components/onboarding/ui/OnboardingPrimitives";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Database,
  FileSpreadsheet,
  FileText,
  FileUp,
  FlaskConical,
  FolderKanban,
  Languages,
  Layers,
  LayoutDashboard,
  Lock,
  RefreshCw,
  Settings,
  Sliders,
  Tag,
  Ticket,
} from "lucide-react";
import {
  TaxonomyQuestionnairePanel,
  type AdminCategoryItem,
  type AdminTypeItem,
} from "./TaxonomyQuestionnairePanel";
import {
  CommercialAdminPanel,
  type AdminCouponItem,
  type AdminDisclosureItem,
  type AdminFeatureItem,
  type AdminPricingRuleItem,
} from "./CommercialAdminPanel";
import { RequestsPaymentsAdminPanel } from "./RequestsPaymentsAdminPanel";
import { DocumentsAdminPanel } from "./DocumentsAdminPanel";
import { ProjectsAdminPanel } from "./ProjectsAdminPanel";
import { BulkImportPanel } from "./BulkImportPanel";

type AdminSectionKey =
  | "overview"
  | "taxonomy"
  | "commercial"
  | "bulk_import"
  | "operations"
  | "documents"
  | "projects"
  | "settings";

export function OnboardingAdminConsole() {
  const [section, setSection] = useState<AdminSectionKey>("overview");
  const [locale, setLocale] = useState<"en" | "te">("en");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const [categories, setCategories] = useState<AdminCategoryItem[]>([]);
  const [types, setTypes] = useState<AdminTypeItem[]>([]);
  const [features, setFeatures] = useState<AdminFeatureItem[]>([]);
  const [rules, setRules] = useState<AdminPricingRuleItem[]>([]);
  const [coupons, setCoupons] = useState<AdminCouponItem[]>([]);
  const [disclosures, setDisclosures] = useState<AdminDisclosureItem[]>([]);
  const [requests, setRequests] = useState<Array<Record<string, unknown>>>([]);
  const [evidences, setEvidences] = useState<Array<Record<string, unknown>>>([]);
  const [docVersions, setDocVersions] = useState<Array<Record<string, unknown>>>([]);
  const [projects, setProjects] = useState<Array<Record<string, unknown>>>([]);
  const [activity, setActivity] = useState<Array<Record<string, unknown>>>([]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const responses = await Promise.all([
        fetch("/api/admin/onboarding/taxonomy"),
        fetch("/api/admin/onboarding/catalog"),
        fetch("/api/admin/onboarding/pricing"),
        fetch("/api/admin/onboarding/coupons"),
        fetch("/api/admin/onboarding/disclosures"),
        fetch("/api/admin/onboarding/quotes"),
        fetch("/api/admin/onboarding/payments"),
        fetch("/api/admin/onboarding/documents"),
        fetch("/api/admin/onboarding/projects"),
      ]);

      const failed = responses.find((r) => !r.ok);
      if (failed) {
        setLoadError(
          `Admin API returned HTTP ${failed.status}. Ensure you are signed in as admin and the server routes are active.`
        );
        return;
      }

      const [taxRes, catRes, priceRes, cpnRes, discRes, qRes, payRes, docRes, prjRes] =
        await Promise.all(responses.map((r) => r.json()));

      if (taxRes.success) {
        setCategories(taxRes.data.categories || []);
        setTypes(taxRes.data.types || []);
      }
      if (catRes.success) setFeatures(catRes.data.features || []);
      if (priceRes.success) setRules(priceRes.data.rules || []);
      if (cpnRes.success) setCoupons(cpnRes.data.coupons || []);
      if (discRes.success) setDisclosures(discRes.data.disclosures || []);
      if (qRes.success) setRequests(qRes.data.requests || []);
      if (payRes.success) setEvidences(payRes.data.evidences || []);
      if (docRes.success) setDocVersions(docRes.data.versions || []);
      if (prjRes.success) {
        setProjects(prjRes.data.projects || []);
        setActivity(prjRes.data.activity || []);
      }
    } catch {
      setLoadError("Network error while loading onboarding configuration data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleNotice = useCallback((msg: string) => {
    setErrorMessage("");
    setStatusMessage(msg);
  }, []);

  const handleError = useCallback((msg: string) => {
    setStatusMessage("");
    setErrorMessage(msg);
  }, []);

  const publishedTypesCount = types.filter((t) => t.status === "PUBLISHED").length;
  const pendingVerifyCount = evidences.filter(
    (e) => e.state === "SUBMITTED" || e.state === "UNDER_REVIEW"
  ).length;
  const pendingDocsCount = docVersions.filter(
    (d) => d.state === "DRAFT" || d.state === "PUBLISHED" || d.state === "REVISION_REQUESTED"
  ).length;
  const activeProjectsCount = projects.filter((p) => p.status === "ACTIVE").length;

  const NAV_GROUPS: Array<{
    label: string;
    items: Array<{ key: AdminSectionKey; label: string; icon: React.ComponentType<{ className?: string }> }>;
  }> = [
    {
      label: "ONBOARDING",
      items: [
        { key: "overview", label: "Overview", icon: LayoutDashboard },
        { key: "taxonomy", label: "Taxonomy & Questionnaires", icon: Layers },
        { key: "commercial", label: "Catalog, Pricing & Coupons", icon: Database },
        { key: "bulk_import", label: "Bulk Import (PDF / File)", icon: FileUp },
      ],
    },
    {
      label: "OPERATIONS",
      items: [
        { key: "operations", label: "Requests, Quotes & Payments", icon: FileSpreadsheet },
        { key: "documents", label: "Documents & Templates", icon: FileText },
        { key: "projects", label: "Clients, Projects & Audit", icon: FolderKanban },
      ],
    },
    {
      label: "WORKSPACE",
      items: [{ key: "settings", label: "Onboarding Settings", icon: Settings }],
    },
  ];

  const sectionLabelMap: Record<AdminSectionKey, string> = {
    overview: "Overview",
    taxonomy: "Business Taxonomy & Questionnaires",
    commercial: "Catalog, Pricing, Coupons & Disclosures",
    bulk_import: "Bulk Data Import (PDF / CSV / JSON / TXT)",
    operations: "Requests, Quotes & Payments",
    documents: "Documents & Templates",
    projects: "Clients, Projects & Audit",
    settings: "Onboarding Settings",
  };

  return (
    <div className={`min-h-screen -m-4 sm:-m-6 p-4 sm:p-6 ${OB_TOKENS.canvas}`}>
      <div className="max-w-[1400px] mx-auto space-y-5">
        {/* Top Breadcrumb & Controls Bar (matches A01 reference) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DFE8E1] dark:border-[#22352D] pb-3">
          <p className={`text-xs ${OB_TOKENS.muted}`}>
            Workspace / Development / Onboarding /{" "}
            <span className="text-[#172822] dark:text-[#F0F5F2] font-medium">
              {sectionLabelMap[section]}
            </span>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status="TEST" label="Test workspace" />
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs bg-white dark:bg-[#131E1A]"
              onClick={() => setLocale((l) => (l === "en" ? "te" : "en"))}
            >
              <Languages className="w-3.5 h-3.5 mr-1" />
              {locale === "en" ? "తెలుగు" : "English"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs bg-white dark:bg-[#131E1A]"
              onClick={loadAll}
              disabled={loading}
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Link
              href="/admin/development/onboarding/uat"
              className="inline-flex items-center rounded-md border border-[#B7E1CE] dark:border-[#1E523E] bg-[#E8F5EF] dark:bg-[#182B23] px-2.5 py-1.5 text-xs font-medium text-[#065943] dark:text-[#6EE7B7] hover:opacity-90"
            >
              <FlaskConical className="w-3.5 h-3.5 mr-1" /> UAT Lab
            </Link>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Sub-navigation Sidebar (matches A01 grouped rail) */}
          <aside className={`${OB_TOKENS.surface} w-full lg:w-60 shrink-0 p-3 space-y-4`}>
            {NAV_GROUPS.map((grp) => (
              <div key={grp.label} className="space-y-1">
                <p className={`px-2.5 text-[10px] font-semibold tracking-wider uppercase ${OB_TOKENS.muted}`}>
                  {grp.label}
                </p>
                <div className="space-y-0.5">
                  {grp.items.map((item) => {
                    const Icon = item.icon;
                    const active = section === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setSection(item.key)}
                        className={`w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors text-left cursor-pointer ${
                          active
                            ? OB_TOKENS.selectedRow
                            : `hover:bg-[#F5F7F5] dark:hover:bg-[#182B23]/50 ${OB_TOKENS.muted}`
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <div className="pt-2 border-t border-[#DFE8E1] dark:border-[#22352D]">
              <Link
                href="/admin/development/onboarding/uat"
                className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#087E59] dark:text-[#6EE7B7] hover:bg-[#E8F5EF]/60 dark:hover:bg-[#182B23]/60"
              >
                <FlaskConical className="w-4 h-4 shrink-0" />
                <span>UAT Lab &amp; Fixtures</span>
              </Link>
            </div>
          </aside>

          {/* Main Content Area */}
          <div className="flex-1 min-w-0 w-full space-y-5">
            {loadError && <OnboardingErrorState message={loadError} onRetry={loadAll} />}

            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl border border-[#F7B9B5] bg-[#FEECEC] dark:bg-[#381616] px-4 py-2.5 text-sm text-[#B42318] dark:text-[#FCA5A5] flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {statusMessage && (
              <div className="rounded-xl border border-[#B7E1CE] bg-[#E8F5EF] dark:bg-[#133528] px-4 py-2.5 text-sm text-[#065943] dark:text-[#6EE7B7] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{statusMessage}</span>
              </div>
            )}

            {/* A01 — OVERVIEW */}
            {section === "overview" && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="text-2xl font-bold tracking-tight">Client onboarding</h1>
                    <p className={`text-sm ${OB_TOKENS.muted}`}>
                      Review requests and configuration status, and act on items that need attention.
                    </p>
                  </div>
                  <Link
                    href="/request-website"
                    className={`inline-flex items-center rounded-lg px-3.5 py-2 text-xs ${OB_TOKENS.primaryBtn}`}
                  >
                    Open Public Intake
                  </Link>
                </div>

                {/* 4 KPI Cards (exact A01 layout) */}
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <KpiMetricCard
                    label="Submitted requests"
                    value={requests.length}
                    caption={`${requests.filter((r) => r.workflowState === "SUBMITTED").length} awaiting quotation`}
                    loading={loading}
                    error={Boolean(loadError)}
                  />
                  <KpiMetricCard
                    label="Awaiting verification"
                    value={pendingVerifyCount}
                    caption="Test payment evidence"
                    loading={loading}
                    error={Boolean(loadError)}
                  />
                  <KpiMetricCard
                    label="Documents to review"
                    value={pendingDocsCount}
                    caption={`${disclosures.filter((d) => d.state === "PENDING").length} pricing disclosure(s) pending`}
                    loading={loading}
                    error={Boolean(loadError)}
                  />
                  <KpiMetricCard
                    label="Active projects"
                    value={activeProjectsCount}
                    caption={`${projects.length} total activated`}
                    loading={loading}
                    error={Boolean(loadError)}
                  />
                </div>

                {/* Two-column Operational Grid (Needs Attention + Setup Checklist / Activity) */}
                <div className="grid gap-5 xl:grid-cols-3">
                  <div className={`${OB_TOKENS.surface} p-5 xl:col-span-2 space-y-3`}>
                    <div className="flex items-center justify-between">
                      <h2 className="font-semibold text-base">Needs attention</h2>
                      <Button size="sm" variant="ghost" className="text-xs" onClick={() => setSection("operations")}>
                        View all requests
                      </Button>
                    </div>
                    {requests.length === 0 ? (
                      <p className={`text-sm ${OB_TOKENS.muted}`}>
                        No submitted dynamic requests yet. Use the{" "}
                        <Link href="/admin/development/onboarding/uat" className="text-[#087E59] underline">
                          UAT Lab
                        </Link>{" "}
                        to seed synthetic requests or submit one from <code>/request-website</code>.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                          <thead>
                            <tr className={`border-b ${OB_TOKENS.divider} ${OB_TOKENS.muted}`}>
                              <th className="py-2 pr-3 font-medium">Request</th>
                              <th className="py-2 pr-3 font-medium">Client / Business</th>
                              <th className="py-2 pr-3 font-medium">Status</th>
                              <th className="py-2 text-right font-medium">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#DFE8E1] dark:divide-[#22352D]">
                            {requests.slice(0, 6).map((r) => (
                              <tr key={String(r._id)}>
                                <td className="py-2.5 pr-3 font-mono font-semibold">
                                  {String(r.requestCode || r._id)}
                                </td>
                                <td className="py-2.5 pr-3">
                                  {String(r.businessName || r.clientName || "Client")}
                                </td>
                                <td className="py-2.5 pr-3">
                                  <StatusBadge status={String(r.workflowState || "SUBMITTED")} />
                                </td>
                                <td className="py-2.5 text-right">
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 text-xs text-[#087E59] dark:text-[#6EE7B7]"
                                    onClick={() => setSection("operations")}
                                  >
                                    Manage
                                  </Button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div className="space-y-5">
                    {/* Setup Checklist */}
                    <div className={`${OB_TOKENS.surface} p-5 space-y-3`}>
                      <h2 className="font-semibold text-base">Setup checklist</h2>
                      <div className="divide-y divide-[#DFE8E1] dark:divide-[#22352D] text-xs">
                        <div className="py-2.5 flex items-center justify-between gap-2">
                          <div>
                            <p className="font-medium">Business types</p>
                            <p className={OB_TOKENS.muted}>{publishedTypesCount} of {types.length} published</p>
                          </div>
                          <StatusBadge status={publishedTypesCount > 0 ? "READY" : "DRAFT"} />
                        </div>
                        <div className="py-2.5 flex items-center justify-between gap-2">
                          <div>
                            <p className="font-medium">Feature catalog</p>
                            <p className={OB_TOKENS.muted}>{features.length} items configured</p>
                          </div>
                          <StatusBadge status={features.length > 0 ? "READY" : "DRAFT"} />
                        </div>
                        <div className="py-2.5 flex items-center justify-between gap-2">
                          <div>
                            <p className="font-medium">Pricing rules</p>
                            <p className={OB_TOKENS.muted}>{rules.length} rules ({coupons.length} coupons)</p>
                          </div>
                          <StatusBadge status={rules.length > 0 ? "TEST" : "DRAFT"} label={rules.length > 0 ? "Test" : "Empty"} />
                        </div>
                      </div>
                    </div>

                    {/* Recent Activity */}
                    <div className={`${OB_TOKENS.surface} p-5 space-y-3`}>
                      <h2 className="font-semibold text-base">Recent activity</h2>
                      {activity.length === 0 ? (
                        <p className={`text-xs ${OB_TOKENS.muted}`}>No onboarding audit events recorded yet.</p>
                      ) : (
                        <div className="space-y-2.5 text-xs">
                          {activity.slice(0, 5).map((ev) => (
                            <div key={String(ev._id)} className="flex items-start gap-2.5">
                              <span className="mt-0.5 w-5 h-5 rounded-full bg-[#E8F5EF] dark:bg-[#182B23] text-[#087E59] dark:text-[#6EE7B7] flex items-center justify-center shrink-0">
                                <CheckCircle2 className="w-3 h-3" />
                              </span>
                              <div className="min-w-0">
                                <p className="font-medium truncate">{String(ev.action).replace(/_/g, " ")}</p>
                                <p className={OB_TOKENS.muted}>
                                  {String(ev.entityType)} • {String(ev.actorRole)}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {section === "taxonomy" && (
              <TaxonomyQuestionnairePanel
                categories={categories}
                types={types}
                locale={locale}
                onRefresh={loadAll}
                onNotice={handleNotice}
                onError={handleError}
              />
            )}

            {section === "commercial" && (
              <CommercialAdminPanel
                features={features}
                rules={rules}
                coupons={coupons}
                disclosures={disclosures}
                locale={locale}
                onRefresh={loadAll}
                onNotice={handleNotice}
                onError={handleError}
              />
            )}

            {section === "bulk_import" && (
              <BulkImportPanel
                types={types}
                onRefresh={loadAll}
                onNotice={handleNotice}
                onError={handleError}
              />
            )}

            {section === "operations" && (
              <RequestsPaymentsAdminPanel onNotice={handleNotice} onError={handleError} />
            )}

            {section === "documents" && <DocumentsAdminPanel />}

            {section === "projects" && <ProjectsAdminPanel />}

            {/* A23 — ONBOARDING SETTINGS */}
            {section === "settings" && (
              <div className={`${OB_TOKENS.surface} p-5 space-y-4`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold">Onboarding Commercial Defaults &amp; Safety</h2>
                    <p className={`text-xs ${OB_TOKENS.muted}`}>
                      Approved Gate G2 commercial defaults enforced on the server. Production rollout remains disabled until Gate G6-B2 approval.
                    </p>
                  </div>
                  <Link
                    href="/admin/development/onboarding/uat"
                    className={`inline-flex items-center rounded-lg px-3 py-2 text-xs ${OB_TOKENS.primaryBtn}`}
                  >
                    <FlaskConical className="w-3.5 h-3.5 mr-1.5" /> Open Isolated UAT Lab
                  </Link>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                  <div className={`rounded-lg border ${OB_TOKENS.divider} p-3.5`}>
                    <p className={OB_TOKENS.muted}>Currency &amp; Precision</p>
                    <p className="font-semibold mt-0.5">INR (Integer Paise Server-Side)</p>
                  </div>
                  <div className={`rounded-lg border ${OB_TOKENS.divider} p-3.5`}>
                    <p className={OB_TOKENS.muted}>Default Quotation Validity</p>
                    <p className="font-semibold mt-0.5">14 Days (Admin Configurable per Quote)</p>
                  </div>
                  <div className={`rounded-lg border ${OB_TOKENS.divider} p-3.5`}>
                    <p className={OB_TOKENS.muted}>Default Advance Payment</p>
                    <p className="font-semibold mt-0.5">50% (Manual Admin Verification Only)</p>
                  </div>
                  <div className={`rounded-lg border ${OB_TOKENS.divider} p-3.5`}>
                    <p className={OB_TOKENS.muted}>Coupon Policy</p>
                    <p className="font-semibold mt-0.5">1 Coupon / Request • Stacking Disabled</p>
                  </div>
                  <div className={`rounded-lg border ${OB_TOKENS.divider} p-3.5`}>
                    <p className={OB_TOKENS.muted}>Pricing Disclosure</p>
                    <p className="font-semibold mt-0.5">Category Totals Only Until Admin Approval</p>
                  </div>
                  <div className={`rounded-lg border ${OB_TOKENS.divider} p-3.5`}>
                    <p className={OB_TOKENS.muted}>Legacy Fallback Route</p>
                    <p className="font-semibold mt-0.5 font-mono">/request-website/legacy</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
