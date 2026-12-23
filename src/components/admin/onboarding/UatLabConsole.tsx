"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  OB_TOKENS,
  StatusBadge,
  OnboardingErrorState,
} from "@/components/onboarding/ui/OnboardingPrimitives";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  FlaskConical,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";

interface UatSafety {
  allowed: boolean;
  environment: string;
  uatFlagEnabled: boolean;
  allowedDbConfigured: boolean;
  activeDbName: string;
  allowedDbName: string;
  dbMatchesAllowlist: boolean;
  blockReason: string | null;
}

interface UatRunRow {
  _id: string;
  runId: string;
  pack: string;
  dbName: string;
  status: "ACTIVE" | "RESET";
  summary: Record<string, number>;
  references: Record<string, string>;
  createdAt: string;
  resetAt?: string | null;
}

interface ChecklistEntry {
  itemId: string;
  status: "NOT_RUN" | "PASSED" | "FAILED" | "BLOCKED" | "MANUAL";
  note: string;
  evidenceRef: string;
}

const SCENARIO_CARDS = [
  { id: "S01", title: "Start from Scratch (Guest Intake)", route: "/request-website", role: "Guest (Incognito)", desc: "Verify 7-step intake, guest draft autosave, refresh hydration, and Step 1–5 validation." },
  { id: "S02", title: "Photography Studio (Conditional Rules)", route: "/request-website", role: "Guest / Client", desc: "Select Creative & Media → Photography Studio; verify conditional private-gallery question and feature recommendations." },
  { id: "S03", title: "Restaurant & Salon Discovery", route: "/request-website", role: "Guest / Client", desc: "Switch between Food & Hospitality → Restaurant and Beauty & Wellness → Salon; confirm type-change warning." },
  { id: "S04", title: "School / Tuition & Custom LMS Quote", route: "/request-website", role: "Guest / Client", desc: "Select Education → School / Tuition + LMS Portal; confirm custom-quote review path (never ₹0)." },
  { id: "S05", title: "Other / Custom Business Classification", route: "/request-website", role: "Guest / Client", desc: "Select Other → Custom Business Type; confirm required custom description field." },
  { id: "S06", title: "Priced Quote & Coupon DEMO10 / EXPIRED10", route: "/request-website", role: "Verified Client", desc: "Verify Step 6 category totals, apply DEMO10 (₹1,000 off), verify EXPIRED10 rejection, and confirm zero individual line prices." },
  { id: "S07", title: "Pricing Disclosure Approval & Revocation", route: "/admin/development/onboarding", role: "Client + Admin", desc: "Request feature pricing from intake/portal; approve & revoke in Admin Disclosures; verify server redaction." },
  { id: "S08", title: "Client Portal — Issued Quote Acceptance", route: "/client-portal/dashboard", role: "Lotus Lens Client", desc: "Sign in as Lotus Lens UAT client; review issued quotation; accept exact version; confirm test payment instructions unlock." },
  { id: "S09", title: "Test Payment Evidence & Receipt", route: "/admin/development/onboarding", role: "Client + Admin", desc: "Upload sample PNG + synthetic UTR; verify in Admin Payment Queue; confirm immutable receipt & duplicate protection." },
  { id: "S10", title: "Proposal PDF Release & Exact-Version Approval", route: "/admin/development/onboarding", role: "Admin + Client", desc: "Generate EN/TE Playwright PDF, release to client, test revision request, then approve exact version." },
  { id: "S11", title: "Automatic & Recovery Project Activation", route: "/admin/development/onboarding", role: "Admin + Client", desc: "Verify all 8 prerequisites checklist; confirm automatic activation on document approval + idempotent recovery." },
  { id: "S12", title: "Active Project Milestones & Change Requests", route: "/client-portal/dashboard", role: "Lotus Lens Client", desc: "Inspect 4 milestones, submit scope change request, approve in Admin Projects, and send support message." },
  { id: "S13", title: "Empty / New Client Onboarding State", route: "/client-portal/dashboard", role: "Empty UAT Client", desc: "Sign in as empty UAT client; verify purposeful empty states & CTAs on every portal tab." },
  { id: "S14", title: "Ownership & Cross-Client Negative Checks", route: "/client-portal/dashboard", role: "Client B vs Client A", desc: "Attempt accessing Client A's request/quote/document from Client B or Creative portal session; confirm 403/404." },
  { id: "S15", title: "Responsive (390/768px), Dark Mode & Telugu", route: "/request-website", role: "All Roles", desc: "Toggle తెలుగు and Dark Mode across intake, client portal, and admin console; confirm zero clipping." },
];

const MASTER_CHECKLIST_ITEMS: Array<{ id: string; group: string; title: string; route: string }> = [
  { id: "P01", group: "Public Intake", title: "Client Information & Guest Draft", route: "/request-website" },
  { id: "P02", group: "Public Intake", title: "Business Discovery (Category → Type)", route: "/request-website" },
  { id: "P03", group: "Public Intake", title: "Dynamic Business Requirements", route: "/request-website" },
  { id: "P04", group: "Public Intake", title: "Website & Features Selector", route: "/request-website" },
  { id: "P05", group: "Public Intake", title: "Design & Planning", route: "/request-website" },
  { id: "P06", group: "Public Intake", title: "Quotation & Discount", route: "/request-website" },
  { id: "P07", group: "Public Intake", title: "Submission Confirmation", route: "/request-website" },
  { id: "P08", group: "Public Intake", title: "Email Verification & Draft Claim", route: "/client-portal/login?returnTo=/request-website" },
  { id: "P09", group: "Public Intake", title: "Quote Review & Acceptance", route: "/client-portal/dashboard" },
  { id: "P10", group: "Public Intake", title: "Advance Payment State (Test Only)", route: "/client-portal/dashboard" },
  { id: "A01", group: "Admin Workspace", title: "Onboarding Overview", route: "/admin/development/onboarding" },
  { id: "A02", group: "Admin Workspace", title: "Business Taxonomy List", route: "/admin/development/onboarding" },
  { id: "A03", group: "Admin Workspace", title: "Taxonomy Editor (EN/TE)", route: "/admin/development/onboarding" },
  { id: "A04", group: "Admin Workspace", title: "Questionnaire Builder", route: "/admin/development/onboarding" },
  { id: "A05", group: "Admin Workspace", title: "Questionnaire Live Preview", route: "/admin/development/onboarding" },
  { id: "A06", group: "Admin Workspace", title: "Feature Catalog", route: "/admin/development/onboarding" },
  { id: "A07", group: "Admin Workspace", title: "Feature Editor", route: "/admin/development/onboarding" },
  { id: "A08", group: "Admin Workspace", title: "Pricing Rules", route: "/admin/development/onboarding" },
  { id: "A09", group: "Admin Workspace", title: "Pricing Editor (Integer Paise)", route: "/admin/development/onboarding" },
  { id: "A10", group: "Admin Workspace", title: "Coupon Management", route: "/admin/development/onboarding" },
  { id: "A11", group: "Admin Workspace", title: "Coupon Editor", route: "/admin/development/onboarding" },
  { id: "A12", group: "Admin Workspace", title: "Pricing Disclosures Queue", route: "/admin/development/onboarding" },
  { id: "A13", group: "Admin Workspace", title: "Website Requests List & Detail", route: "/admin/development/onboarding" },
  { id: "A14", group: "Admin Workspace", title: "Quotation Editor & Supersession", route: "/admin/development/onboarding" },
  { id: "A15", group: "Admin Workspace", title: "Payment Verification & Reversal", route: "/admin/development/onboarding" },
  { id: "A16", group: "Admin Workspace", title: "Test Payment Settings", route: "/admin/development/onboarding" },
  { id: "A17", group: "Admin Workspace", title: "Document Templates Editor", route: "/admin/development/onboarding" },
  { id: "A18", group: "Admin Workspace", title: "Document Release & PDF", route: "/admin/development/onboarding" },
  { id: "A19", group: "Admin Workspace", title: "Projects & Activation Readiness", route: "/admin/development/onboarding" },
  { id: "A20", group: "Admin Workspace", title: "Project Management & Milestones", route: "/admin/development/onboarding" },
  { id: "A21", group: "Admin Workspace", title: "Client Management", route: "/admin/development/onboarding" },
  { id: "A22", group: "Admin Workspace", title: "Notifications & Audit", route: "/admin/development/onboarding" },
  { id: "A23", group: "Admin Workspace", title: "Onboarding Settings & UAT Entry", route: "/admin/development/onboarding" },
  { id: "C01", group: "Client Portal", title: "Client Dashboard", route: "/client-portal/dashboard" },
  { id: "C02", group: "Client Portal", title: "Requests & Drafts", route: "/client-portal/dashboard" },
  { id: "C03", group: "Client Portal", title: "Request Detail", route: "/client-portal/dashboard" },
  { id: "C04", group: "Client Portal", title: "Quotation Review", route: "/client-portal/dashboard" },
  { id: "C05", group: "Client Portal", title: "Payment Status & Receipts", route: "/client-portal/dashboard" },
  { id: "C06", group: "Client Portal", title: "Document Review & Approval", route: "/client-portal/dashboard" },
  { id: "C07", group: "Client Portal", title: "Project Dashboard & Milestones", route: "/client-portal/dashboard" },
  { id: "C08", group: "Client Portal", title: "Change Requests", route: "/client-portal/dashboard" },
  { id: "C09", group: "Client Portal", title: "Support & Alerts", route: "/client-portal/dashboard" },
  { id: "C10", group: "Client Portal", title: "Profile & Settings", route: "/client-portal/dashboard" },
  { id: "V01", group: "Responsive & Locale", title: "Mobile Intake (375/390px)", route: "/request-website" },
  { id: "V02", group: "Responsive & Locale", title: "Dark Mode Dashboard & Surfaces", route: "/client-portal/dashboard" },
  { id: "V03", group: "Responsive & Locale", title: "Full Telugu Localization", route: "/request-website" },
];

export function UatLabConsole() {
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [safety, setSafety] = useState<UatSafety | null>(null);
  const [meta, setMeta] = useState({
    onboardingV2Enabled: false,
    storageMode: "local-private-disk",
    notificationSink: "local-test-sink",
  });
  const [runs, setRuns] = useState<UatRunRow[]>([]);
  const [selectedRunId, setSelectedRunId] = useState("DEFAULT_MANUAL");
  const [checklistMap, setChecklistMap] = useState<Record<string, ChecklistEntry>>({});
  const [checkFilter, setCheckFilter] = useState("ALL");

  // Dry-run & guarded reset state
  const [dryRunResult, setDryRunResult] = useState<Record<string, unknown> | null>(null);
  const [confirmRunIdInput, setConfirmRunIdInput] = useState("");
  const [clearAllConfirm, setClearAllConfirm] = useState("");
  const [clearAllPreview, setClearAllPreview] = useState<Record<string, unknown> | null>(null);

  const loadLab = useCallback(async (runIdParam?: string) => {
    setLoading(true);
    setError("");
    try {
      const qs = runIdParam ? `?runId=${encodeURIComponent(runIdParam)}` : "";
      const response = await fetch(`/api/admin/onboarding/uat${qs}`);
      if (!response.ok) {
        setError(`UAT Lab API returned HTTP ${response.status}.`);
        return;
      }
      const res = await response.json();
      if (!res.success) {
        setError(res.error?.message || "Failed to load UAT Lab.");
        return;
      }
      setSafety(res.data.safety);
      setMeta({
        onboardingV2Enabled: Boolean(res.data.onboardingV2Enabled),
        storageMode: res.data.storageMode,
        notificationSink: res.data.notificationSink,
      });
      setRuns(res.data.runs || []);
      setSelectedRunId(res.data.selectedRunId || "DEFAULT_MANUAL");
      const map: Record<string, ChecklistEntry> = {};
      for (const e of res.data.checklist || []) {
        map[e.itemId] = e;
      }
      setChecklistMap(map);
    } catch {
      setError("Network error while loading UAT Lab.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLab();
  }, [loadLab]);

  const activeRun = useMemo(
    () => runs.find((r) => r.runId === selectedRunId) || runs[0] || null,
    [runs, selectedRunId]
  );

  const handleSeedDemo = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/onboarding/uat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "seed_demo" }),
      }).then((r) => r.json());
      if (res.success) {
        setNotice(`Initialized synthetic UAT run ${res.data.run.runId}.`);
        await loadLab(res.data.run.runId);
      } else {
        setError(res.error?.message || "Unable to seed UAT fixtures.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDryRunReset = async (runId: string) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/onboarding/uat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "dry_run_reset", runId }),
      }).then((r) => r.json());
      if (res.success) {
        setDryRunResult(res.data);
      } else {
        setError(res.error?.message || "Dry-run preview failed.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGuardedReset = async (runId: string) => {
    if (confirmRunIdInput.trim() !== runId) {
      setError(`Type the exact run ID (${runId}) to confirm scoped fixture reset.`);
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/onboarding/uat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_run", runId, confirmRunId: confirmRunIdInput.trim() }),
      }).then((r) => r.json());
      if (res.success) {
        setNotice(`Reset run ${runId}: removed ${res.data.deletedTotal} manifest-owned fixture record(s). Non-fixture records untouched.`);
        setConfirmRunIdInput("");
        setDryRunResult(null);
        await loadLab();
      } else {
        setError(res.error?.message || "Reset failed.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleClearAllDemo = async (dryRun: boolean) => {
    if (!dryRun && clearAllConfirm.trim() !== "CLEAR-UAT") {
      setError('Type "CLEAR-UAT" to confirm clearing all onboarding demo data.');
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/onboarding/uat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "clear_all_uat_demo",
          confirmPhrase: dryRun ? "PREVIEW" : clearAllConfirm.trim(),
          dryRun,
        }),
      }).then((r) => r.json());
      if (res.success) {
        if (dryRun) {
          setClearAllPreview(res.data);
        } else {
          setNotice(
            `Cleared all onboarding demo data in ${res.data.dbName} (${res.data.deletedTotal} record(s) removed). Admin account & portfolio data preserved — ready to test from scratch!`
          );
          setClearAllConfirm("");
          setClearAllPreview(null);
          await loadLab();
        }
      } else {
        setError(res.error?.message || "Unable to clear UAT demo data.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateCheck = async (
    itemId: string,
    status: ChecklistEntry["status"],
    note = ""
  ) => {
    setChecklistMap((prev) => ({
      ...prev,
      [itemId]: {
        itemId,
        status,
        note: note || prev[itemId]?.note || "",
        evidenceRef: prev[itemId]?.evidenceRef || "",
      },
    }));
    if (!safety?.allowed) return;
    await fetch("/api/admin/onboarding/uat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_checklist",
        runId: selectedRunId,
        itemId,
        status,
        note,
      }),
    }).catch(() => {});
  };

  const exportReport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      runId: selectedRunId,
      dbName: safety?.activeDbName || "unknown",
      items: MASTER_CHECKLIST_ITEMS.map((item) => ({
        ...item,
        status: checklistMap[item.id]?.status || "NOT_RUN",
        note: checklistMap[item.id]?.note || "",
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bts-uat-report-${selectedRunId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredChecks = MASTER_CHECKLIST_ITEMS.filter((item) => {
    const st = checklistMap[item.id]?.status || "NOT_RUN";
    return checkFilter === "ALL" || st === checkFilter;
  });

  const passedCount = MASTER_CHECKLIST_ITEMS.filter(
    (i) => checklistMap[i.id]?.status === "PASSED"
  ).length;

  return (
    <div className={`min-h-screen -m-4 sm:-m-6 p-4 sm:p-6 ${OB_TOKENS.canvas}`}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs">
              <Link href="/admin/development/onboarding" className={`inline-flex items-center hover:underline ${OB_TOKENS.muted}`}>
                <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to Onboarding Console
              </Link>
              <StatusBadge status="TEST" label="Isolated UAT Lab" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <FlaskConical className="w-6 h-6 text-[#087E59] dark:text-[#0D9468]" />
              Onboarding UAT Lab &amp; Verification Center
            </h1>
            <p className={`text-sm ${OB_TOKENS.muted}`}>
              Fail-closed synthetic fixture initializer, manifest-scoped reset, scenario launcher, and 46-screen testing checklist.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => loadLab()} disabled={loading}>
              <RefreshCw className={`w-4 h-4 mr-1.5 ${loading ? "animate-spin" : ""}`} /> Refresh
            </Button>
            <Button size="sm" variant="outline" onClick={exportReport}>
              <Download className="w-4 h-4 mr-1.5" /> Export JSON Report
            </Button>
          </div>
        </div>

        {error && <OnboardingErrorState message={error} onRetry={() => loadLab()} />}
        {notice && (
          <div className="rounded-xl border border-[#B7E1CE] dark:border-[#1E523E] bg-[#E8F5EF] dark:bg-[#133528] px-4 py-3 text-sm text-[#065943] dark:text-[#6EE7B7] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {/* 1. Environment Safety Status */}
        <div className={`${OB_TOKENS.surface} p-5 space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {safety?.allowed ? (
                <ShieldCheck className="w-5 h-5 text-[#087E59] dark:text-[#6EE7B7]" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-[#B42318] dark:text-[#FCA5A5]" />
              )}
              <h2 className="font-semibold text-base">1. Environment Isolation &amp; Safety Gate</h2>
            </div>
            <StatusBadge
              status={safety?.allowed ? "READY" : "BLOCKED"}
              label={safety?.allowed ? "ISOLATED UAT READY" : "FAIL-CLOSED BLOCKED"}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            <div className={`rounded-lg border ${OB_TOKENS.divider} p-3`}>
              <p className={OB_TOKENS.muted}>Active DB Target</p>
              <p className="font-mono font-semibold mt-0.5">{safety?.activeDbName || "—"}</p>
            </div>
            <div className={`rounded-lg border ${OB_TOKENS.divider} p-3`}>
              <p className={OB_TOKENS.muted}>Allowlisted UAT DB</p>
              <p className="font-mono font-semibold mt-0.5">{safety?.allowedDbName || "—"}</p>
            </div>
            <div className={`rounded-lg border ${OB_TOKENS.divider} p-3`}>
              <p className={OB_TOKENS.muted}>Storage / Notification Sink</p>
              <p className="font-mono font-semibold mt-0.5">{meta.storageMode} • {meta.notificationSink}</p>
            </div>
            <div className={`rounded-lg border ${OB_TOKENS.divider} p-3`}>
              <p className={OB_TOKENS.muted}>Onboarding V2 Flag / Mode</p>
              <p className="font-mono font-semibold mt-0.5">
                {meta.onboardingV2Enabled ? "ENABLED" : "DISABLED"} • {safety?.environment || "dev"}
              </p>
            </div>
          </div>

          {!safety?.allowed && (
            <div className="rounded-lg border border-[#F5DBA7] dark:border-[#523D1A] bg-[#FEF6E7] dark:bg-[#332611] p-3.5 text-xs text-[#9A5B13] dark:text-[#FBBF24] space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Write operations blocked by fail-closed safety gate
              </p>
              <p>{safety?.blockReason}</p>
              <p className="font-mono text-[11px] pt-1">
                Required in .env.local (isolated test DB only): ONBOARDING_UAT_ENABLED=true and ONBOARDING_UAT_ALLOWED_DB=&lt;your_isolated_uat_db_name&gt;
              </p>
            </div>
          )}
        </div>

        <Tabs defaultValue="setup" className="space-y-4">
          <TabsList className="flex flex-wrap h-auto">
            <TabsTrigger value="setup">Setup &amp; Guarded Reset</TabsTrigger>
            <TabsTrigger value="scenarios">Scenario Launcher ({SCENARIO_CARDS.length})</TabsTrigger>
            <TabsTrigger value="checklist">
              46-Screen Checklist ({passedCount}/{MASTER_CHECKLIST_ITEMS.length})
            </TabsTrigger>
            <TabsTrigger value="roles">Multi-Role Walkthrough</TabsTrigger>
          </TabsList>

          {/* 2. Setup & Guarded Reset */}
          <TabsContent value="setup" className="space-y-4">
            <div className={`${OB_TOKENS.surface} p-5 space-y-4`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-base">Synthetic Fixture Pack Initializer</h3>
                  <p className={`text-xs ${OB_TOKENS.muted}`}>
                    Seeds published test taxonomy, 4 SRS questionnaires, 16 features, test pricing rules, DEMO10/EXPIRED10 coupons, placeholder payment config, Lotus Lens &amp; Empty clients, issued quote, and active project. Every ID is tracked in a manifest.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    disabled={!safety?.allowed || busy}
                    onClick={handleSeedDemo}
                    className={OB_TOKENS.primaryBtn}
                  >
                    <Play className="w-4 h-4 mr-1.5" /> Initialize Synthetic Demo Data
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!safety?.allowed || busy}
                    onClick={() => handleClearAllDemo(true)}
                    className="text-[#B42318] border-[#F7B9B5] hover:bg-[#FEECEC] dark:hover:bg-[#381616]"
                  >
                    <RotateCcw className="w-4 h-4 mr-1.5" /> Clear Demo Data (Start Fresh)
                  </Button>
                </div>
              </div>

              {clearAllPreview && (
                <div className="rounded-lg border border-[#F7B9B5] dark:border-[#5C2323] bg-[#FEECEC]/60 dark:bg-[#381616]/60 p-4 space-y-2.5 text-xs">
                  <p className="font-semibold text-[#B42318] dark:text-[#FCA5A5]">
                    Confirm Clear All Onboarding Demo Data in {String(clearAllPreview.dbName)}
                  </p>
                  <p className={OB_TOKENS.muted}>
                    Preserved untouched: Admin users, Developer portfolio, Creative portal, and legacy website requests.
                  </p>
                  <p className="font-mono text-[11px] break-all">
                    Counts to clear: {JSON.stringify(clearAllPreview.wouldDeleteCounts)}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Input
                      className="h-8 max-w-xs text-xs font-mono bg-white dark:bg-[#131E1A]"
                      placeholder="Type CLEAR-UAT to confirm"
                      value={clearAllConfirm}
                      onChange={(e) => setClearAllConfirm(e.target.value)}
                    />
                    <Button
                      size="sm"
                      disabled={busy || clearAllConfirm.trim() !== "CLEAR-UAT"}
                      onClick={() => handleClearAllDemo(false)}
                      className="h-8 text-xs bg-[#B42318] hover:bg-[#912018] text-white"
                    >
                      Confirm Clear All Demo Data
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 text-xs"
                      onClick={() => {
                        setClearAllPreview(null);
                        setClearAllConfirm("");
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}

              {runs.length > 0 && (
                <div className="space-y-3 pt-2 border-t border-[#DFE8E1] dark:border-[#22352D]">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#63736C] dark:text-[#8BA399]">
                    Tracked UAT Runs ({runs.length})
                  </h4>
                  {runs.map((r) => (
                    <div key={r._id} className={`rounded-lg border ${OB_TOKENS.divider} p-3.5 space-y-2.5 text-xs`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono font-bold text-sm">{r.runId}</span>{" "}
                          <span className={OB_TOKENS.muted}>
                            • DB: {r.dbName} • {new Date(r.createdAt).toLocaleString("en-IN")}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={r.status} />
                          {r.status === "ACTIVE" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs"
                              disabled={!safety?.allowed || busy}
                              onClick={() => handleDryRunReset(r.runId)}
                            >
                              Dry-Run Reset Preview
                            </Button>
                          )}
                        </div>
                      </div>

                      {r.references && Object.keys(r.references).length > 0 && (
                        <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3 bg-[#F5F7F5] dark:bg-[#0E1613] rounded p-2.5 font-mono text-[11px]">
                          <span>Lotus Client: {r.references.lotusEmail}</span>
                          <span>Empty Client: {r.references.emptyClientEmail}</span>
                          <span>Issued Quote: {r.references.quoteCode} ({r.references.quotedRequestCode})</span>
                          <span>Active Project: {r.references.projectCode}</span>
                          <span>Draft: {r.references.draftCode}</span>
                          <span>Test Password: UatTest#2026</span>
                        </div>
                      )}

                      {r.status === "ACTIVE" && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <Input
                            className="h-8 max-w-xs text-xs font-mono"
                            placeholder={`Type ${r.runId} to confirm reset`}
                            value={confirmRunIdInput}
                            onChange={(e) => setConfirmRunIdInput(e.target.value)}
                          />
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs text-[#B42318] border-[#F7B9B5]"
                            disabled={!safety?.allowed || busy || confirmRunIdInput.trim() !== r.runId}
                            onClick={() => handleGuardedReset(r.runId)}
                          >
                            <RotateCcw className="w-3.5 h-3.5 mr-1" /> Reset Manifest-Owned Fixtures
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {dryRunResult && (
                <div className="rounded-lg border border-[#B7E1CE] dark:border-[#1E523E] bg-[#E8F5EF]/50 dark:bg-[#133528]/50 p-3.5 text-xs space-y-1">
                  <p className="font-semibold">
                    Dry-Run Reset Preview for {String(dryRunResult.runId)} (Non-fixture records touched: 0)
                  </p>
                  <p className="font-mono text-[11px] break-all">
                    {JSON.stringify(dryRunResult.wouldDeleteCounts)}
                  </p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* 3. Scenario Launcher */}
          <TabsContent value="scenarios">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {SCENARIO_CARDS.map((sc) => (
                <div key={sc.id} className={`${OB_TOKENS.surface} p-4 flex flex-col justify-between gap-3`}>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#087E59] dark:text-[#6EE7B7]">
                        {sc.id}
                      </span>
                      <StatusBadge status="MANUAL" label={sc.role} />
                    </div>
                    <h3 className="font-semibold text-sm">{sc.title}</h3>
                    <p className={`text-xs leading-relaxed ${OB_TOKENS.muted}`}>{sc.desc}</p>
                  </div>
                  <Link
                    href={sc.route}
                    className="inline-flex items-center text-xs font-medium text-[#087E59] dark:text-[#6EE7B7] hover:underline"
                  >
                    Open {sc.route} <ExternalLink className="w-3 h-3 ml-1" />
                  </Link>
                </div>
              ))}
            </div>
          </TabsContent>

          {/* 4. 46-Screen Feature Checklist */}
          <TabsContent value="checklist" className="space-y-3">
            <div className={`${OB_TOKENS.surface} p-4 space-y-3`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">
                  46-Screen Functional &amp; Visual Verification Checklist (Run: {selectedRunId})
                </p>
                <select
                  aria-label="Filter checklist status"
                  className="h-9 rounded-md border bg-background px-2.5 text-xs"
                  value={checkFilter}
                  onChange={(e) => setCheckFilter(e.target.value)}
                >
                  <option value="ALL">All ({MASTER_CHECKLIST_ITEMS.length})</option>
                  <option value="NOT_RUN">Not Run</option>
                  <option value="PASSED">Passed</option>
                  <option value="FAILED">Failed</option>
                  <option value="BLOCKED">Blocked</option>
                  <option value="MANUAL">Manual</option>
                </select>
              </div>
              <div className="divide-y divide-[#DFE8E1] dark:divide-[#22352D]">
                {filteredChecks.map((item) => {
                  const current = checklistMap[item.id]?.status || "NOT_RUN";
                  return (
                    <div key={item.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono font-bold w-9 text-[#087E59] dark:text-[#6EE7B7]">
                          {item.id}
                        </span>
                        <span className="font-medium truncate">{item.title}</span>
                        <span className={`hidden sm:inline ${OB_TOKENS.muted}`}>({item.group})</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Link href={item.route} className="text-[#087E59] dark:text-[#6EE7B7] hover:underline">
                          Open
                        </Link>
                        <select
                          aria-label={`Status for ${item.id}`}
                          className="h-7 rounded border bg-background px-2 text-xs"
                          value={current}
                          onChange={(e) =>
                            handleUpdateCheck(item.id, e.target.value as ChecklistEntry["status"])
                          }
                        >
                          <option value="NOT_RUN">Not Run</option>
                          <option value="PASSED">Passed</option>
                          <option value="FAILED">Failed</option>
                          <option value="BLOCKED">Blocked</option>
                          <option value="MANUAL">Manual</option>
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </TabsContent>

          {/* 5. Multi-Role Walkthrough */}
          <TabsContent value="roles">
            <div className={`${OB_TOKENS.surface} p-5 space-y-3 text-sm`}>
              <h3 className="font-semibold flex items-center gap-2">
                <Users className="w-4 h-4 text-[#087E59]" />
                Isolated Multi-Role Testing Guide (No Auth Bypass)
              </h3>
              <p className={`text-xs ${OB_TOKENS.muted}`}>
                To preserve strict authentication and session boundaries, test roles in separate browser profiles or incognito windows:
              </p>
              <div className="grid gap-3 sm:grid-cols-3 text-xs">
                <div className={`rounded-lg border ${OB_TOKENS.divider} p-3 space-y-1`}>
                  <p className="font-semibold">1. Admin Profile (Main Browser)</p>
                  <p className={OB_TOKENS.muted}>Sign in at <code>/login</code> as Administrator and manage <code>/admin/development/onboarding</code>.</p>
                </div>
                <div className={`rounded-lg border ${OB_TOKENS.divider} p-3 space-y-1`}>
                  <p className="font-semibold">2. Client A (Incognito Window 1)</p>
                  <p className={OB_TOKENS.muted}>
                    Sign in at <code>/client-portal/login</code> using {activeRun?.references?.lotusEmail || "seeded Lotus email"} (password: <code>UatTest#2026</code>).
                  </p>
                </div>
                <div className={`rounded-lg border ${OB_TOKENS.divider} p-3 space-y-1`}>
                  <p className="font-semibold">3. Client B / Guest (Incognito Window 2)</p>
                  <p className={OB_TOKENS.muted}>
                    Sign in as {activeRun?.references?.emptyClientEmail || "seeded Empty Client"} or browse as Guest to verify 403/404 ownership isolation.
                  </p>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
