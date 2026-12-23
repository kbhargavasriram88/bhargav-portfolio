"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  formatINR,
  KpiMetricCard,
  OB_TOKENS,
  OnboardingEmptyState,
  OnboardingErrorState,
  StatusBadge,
} from "@/components/onboarding/ui/OnboardingPrimitives";
import {
  AlertCircle,
  ArrowRight,
  Bell,
  CheckCircle2,
  CreditCard,
  Download,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Languages,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  RefreshCw,
  Settings,
  X,
} from "lucide-react";

type PortalSection =
  | "dashboard"
  | "requests"
  | "quotes"
  | "payments"
  | "documents"
  | "projects"
  | "support"
  | "profile";

const PORTAL_COPY = {
  en: {
    portalName: "Client portal",
    welcome: "Welcome",
    subtitle: "Here is the current status of your requests and projects.",
    signOut: "Sign out",
    newRequest: "New website request",
    resumeDraft: "Resume draft",
    nav: {
      dashboard: "Dashboard",
      requests: "Requests & drafts",
      quotes: "Quotations",
      payments: "Payments & receipts",
      documents: "Documents",
      projects: "Projects",
      support: "Support & alerts",
      profile: "Profile & settings",
    },
    kpiOpen: "Open requests",
    kpiQuotes: "Issued quotations",
    kpiDocs: "Documents",
    kpiProjects: "Active projects",
    nextAction: "Your next action",
    recentRequests: "Recent requests",
    projectProgress: "Project progress",
    recentUpdates: "Recent updates",
    emptyOverviewTitle: "Start your first website project",
    emptyOverviewBody:
      "Complete the guided 7-step intake form to receive a transparent category-wise quotation.",
    emptyQuotes: "No quotations issued yet. Submitted requests will receive formal quotations here.",
    emptyPayments: "No payment evidence or verified receipts yet. Instructions unlock only after quote acceptance.",
    emptyDocuments: "No proposals released yet. Branded PDF proposals appear here after advance verification.",
    emptyProjects: "No active projects yet. A project activates automatically once advance is verified and the proposal is approved.",
    emptyComms: "No messages yet. Send a message to reach Bhargav Tech Solutions.",
    emptyNotifs: "No notifications yet.",
  },
  te: {
    portalName: "క్లయింట్ పోర్టల్",
    welcome: "స్వాగతం",
    subtitle: "మీ అభ్యర్థనలు మరియు ప్రాజెక్టుల ప్రస్తుత స్థితి ఇక్కడ చూడండి.",
    signOut: "సైన్ అవుట్",
    newRequest: "కొత్త వెబ్‌సైట్ అభ్యర్థన",
    resumeDraft: "డ్రాఫ్ట్ కొనసాగించండి",
    nav: {
      dashboard: "డ్యాష్‌బోర్డ్",
      requests: "అభ్యర్థనలు & డ్రాఫ్ట్లు",
      quotes: "కొటేషన్లు",
      payments: "చెల్లింపులు & రసీదులు",
      documents: "డాక్యుమెంట్లు",
      projects: "ప్రాజెక్టులు",
      support: "సహాయం & నోటిఫికేషన్లు",
      profile: "ప్రొఫైల్ & సెట్టింగ్స్",
    },
    kpiOpen: "అభ్యర్థనలు",
    kpiQuotes: "కొటేషన్లు",
    kpiDocs: "డాక్యుమెంట్లు",
    kpiProjects: "యాక్టివ్ ప్రాజెక్టులు",
    nextAction: "మీ తదుపరి చర్య",
    recentRequests: "ఇటీవలి అభ్యర్థనలు",
    projectProgress: "ప్రాజెక్ట్ పురోగతి",
    recentUpdates: "ఇటీవలి అప్‌డేట్లు",
    emptyOverviewTitle: "మీ మొదటి వెబ్‌సైట్ ప్రాజెక్ట్ ప్రారంభించండి",
    emptyOverviewBody: "స్పష్టమైన కొటేషన్ పొందడానికి 7-దశల ఫారాన్ని పూర్తి చేయండి.",
    emptyQuotes: "ఇంకా కొటేషన్లు జారీ కాలేదు.",
    emptyPayments: "ఇంకా చెల్లింపు ఆధారాలు లేదా రసీదులు లేవు.",
    emptyDocuments: "ఇంకా డాక్యుమెంట్లు విడుదల కాలేదు.",
    emptyProjects: "ఇంకా యాక్టివ్ ప్రాజెక్టులు లేవు.",
    emptyComms: "ఇంకా సందేశాలు లేవు.",
    emptyNotifs: "ఇంకా నోటిఫికేషన్లు లేవు.",
  },
};

export function ClientPortalDashboard() {
  const [section, setSection] = useState<PortalSection>("dashboard");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [locale, setLocale] = useState<"en" | "te">("en");
  const copy = PORTAL_COPY[locale];

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [unauth, setUnauth] = useState(false);
  const [notice, setNotice] = useState("");
  const [data, setData] = useState<Record<string, unknown> | null>(null);

  const [acceptTypedName, setAcceptTypedName] = useState("");
  const [paymentInstructions, setPaymentInstructions] = useState<Record<string, unknown> | null>(null);
  const [proofRef, setProofRef] = useState("");
  const [proofAmountInr, setProofAmountInr] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [crTitle, setCrTitle] = useState("");
  const [crDesc, setCrDesc] = useState("");
  const [supportMsg, setSupportMsg] = useState("");
  const [reqSearch, setReqSearch] = useState("");
  const [expandedReqId, setExpandedReqId] = useState<string | null>(null);
  const [profName, setProfName] = useState("");
  const [profOrg, setProfOrg] = useState("");
  const [profPhone, setProfPhone] = useState("");
  const [profLocation, setProfLocation] = useState("");
  const [profEmailUpdates, setProfEmailUpdates] = useState(true);
  const [profSaving, setProfSaving] = useState(false);

  const loadPortal = useCallback(async () => {
    setLoading(true);
    setError("");
    setUnauth(false);
    try {
      const response = await fetch("/api/onboarding/portal");
      if (response.status === 401 || response.status === 403) {
        setUnauth(true);
        setData(null);
        return;
      }
      const res = await response.json();
      if (res.success) {
        setData(res.data);
        if (res.data.profile?.preferredLanguage === "te") setLocale("te");
        if (res.data.profile?.fullName && !acceptTypedName) {
          setAcceptTypedName(res.data.profile.fullName);
        }
        if (res.data.profile) {
          setProfName(String(res.data.profile.fullName || ""));
          setProfOrg(String(res.data.profile.organizationName || ""));
          setProfPhone(String(res.data.profile.phone || ""));
          setProfLocation(String(res.data.profile.location || ""));
          setProfEmailUpdates(res.data.profile.notificationPrefs?.emailUpdates !== false);
        }
      } else {
        setError(res.error?.message || "Unable to load client portal.");
      }
    } catch {
      setError("Network error while loading portal.");
    } finally {
      setLoading(false);
    }
  }, [acceptTypedName]);

  useEffect(() => {
    loadPortal();
  }, [loadPortal]);

  const handleAcceptQuote = async (versionId: string) => {
    setError("");
    setNotice("");
    const res = await fetch(`/api/onboarding/quotes/versions/${versionId}/accept`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": `portal-accept-${versionId}`,
      },
      body: JSON.stringify({
        scopeReviewed: true,
        termsAccepted: true,
        advanceAcknowledged: true,
        typedName: acceptTypedName || "Client Representative",
      }),
    }).then((r) => r.json());
    if (res.success) {
      setNotice("Quotation accepted! You can now view payment instructions.");
      await loadPortal();
    } else {
      setError(res.error?.message || "Unable to accept quotation.");
    }
  };

  const handleLoadPaymentInstructions = async (versionId: string) => {
    setError("");
    const res = await fetch(
      `/api/onboarding/quotes/versions/${versionId}/payment-instructions`
    ).then((r) => r.json());
    if (res.success) {
      setPaymentInstructions({ ...res.data, quoteVersionId: versionId });
      setSection("payments");
    } else {
      setError(res.error?.message || "Unable to load payment instructions.");
    }
  };

  const handleUploadProof = async (quoteVersionId: string) => {
    if (!proofFile || !proofRef.trim() || !proofAmountInr) {
      setError("Provide transaction reference, amount (INR), and proof file.");
      return;
    }
    const fd = new FormData();
    fd.append("proofFile", proofFile);
    fd.append("transactionReference", proofRef.trim());
    fd.append("reportedAmountPaise", String(Math.round(Number(proofAmountInr) * 100)));
    fd.append("method", "UPI_QR");

    const res = await fetch(`/api/onboarding/payments/${quoteVersionId}/evidence`, {
      method: "POST",
      headers: { "Idempotency-Key": `proof-${quoteVersionId}-${proofRef.trim()}` },
      body: fd,
    }).then((r) => r.json());

    if (res.success) {
      setNotice(`Payment evidence ${res.data.paymentCode} submitted for manual admin verification.`);
      setProofRef("");
      setProofAmountInr("");
      setProofFile(null);
      await loadPortal();
    } else {
      setError(res.error?.message || "Unable to upload payment proof.");
    }
  };

  const handleRequestDisclosure = async (requestId: string) => {
    const res = await fetch(`/api/onboarding/requests/${requestId}/disclosure`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: "Requested from client dashboard" }),
    }).then((r) => r.json());
    if (res.success) {
      setNotice("Feature pricing disclosure request submitted.");
      await loadPortal();
    } else {
      setError(res.error?.message || "Disclosure request failed.");
    }
  };

  const handleSubmitChangeRequest = async (projectId: string) => {
    if (crTitle.trim().length < 3 || crDesc.trim().length < 10) {
      setError("Enter a title and detailed description for your change request.");
      return;
    }
    const res = await fetch("/api/onboarding/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_change_request",
        projectId,
        title: crTitle,
        description: crDesc,
      }),
    }).then((r) => r.json());
    if (res.success) {
      setNotice("Change request submitted.");
      setCrTitle("");
      setCrDesc("");
      await loadPortal();
    } else {
      setError(res.error?.message || "Failed to submit change request.");
    }
  };

  const handleSendSupport = async () => {
    if (supportMsg.trim().length < 2) return;
    const res = await fetch("/api/onboarding/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "send_support_message", message: supportMsg.trim() }),
    }).then((r) => r.json());
    if (res.success) {
      setSupportMsg("");
      setNotice("Message sent to Bhargav Tech Solutions.");
      await loadPortal();
    }
  };

  const handleDeleteDraft = async (draftId: string, draftCode: string) => {
    if (!window.confirm(`Delete unsubmitted draft ${draftCode}? This cannot be undone.`)) return;
    setError("");
    const res = await fetch(`/api/onboarding/drafts/${draftId}`, {
      method: "DELETE",
    }).then((r) => r.json());
    if (res.success) {
      setNotice(`Draft ${draftCode} deleted.`);
      await loadPortal();
    } else {
      setError(res.error?.message || "Unable to delete draft.");
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfSaving(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/onboarding/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_profile",
          fullName: profName.trim(),
          organizationName: profOrg.trim(),
          phone: profPhone.trim(),
          location: profLocation.trim(),
          preferredLanguage: locale,
          emailUpdates: profEmailUpdates,
        }),
      }).then((r) => r.json());
      if (res.success) {
        setNotice("Profile & preferences saved.");
        await loadPortal();
      } else {
        setError(res.error?.message || "Unable to update profile.");
      }
    } finally {
      setProfSaving(false);
    }
  };

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center text-sm ${OB_TOKENS.canvas}`}>
        Loading client portal...
      </div>
    );
  }

  if (unauth || !data) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 ${OB_TOKENS.canvas}`}>
        <div className={`${OB_TOKENS.surface} max-w-md w-full p-8 text-center space-y-4`}>
          <AlertCircle className="w-8 h-8 text-[#087E59] mx-auto" />
          <h1 className="text-lg font-bold">{copy.portalName}</h1>
          <p className={`text-sm ${OB_TOKENS.muted}`}>
            {unauth
              ? "Please sign in with your verified Development Client account."
              : error || "Unable to load portal."}
          </p>
          <div className="flex justify-center gap-2">
            <Link
              href="/client-portal/login?returnTo=/client-portal/dashboard"
              className={`inline-flex items-center rounded-lg px-4 py-2 text-sm ${OB_TOKENS.primaryBtn}`}
            >
              Go to Client Login
            </Link>
            {!unauth && (
              <Button variant="outline" size="sm" onClick={loadPortal}>
                Retry
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const profile = data.profile as Record<string, unknown> | null;
  const requests = (data.requests || []) as Array<Record<string, unknown>>;
  const drafts = (data.drafts || []) as Array<Record<string, unknown>>;
  const quoteVersions = (data.quoteVersions || []) as Array<Record<string, unknown>>;
  const payments = (data.payments || []) as Array<Record<string, unknown>>;
  const receipts = (data.receipts || []) as Array<Record<string, unknown>>;
  const docVersions = (data.docVersions || []) as Array<Record<string, unknown>>;
  const projects = (data.projects || []) as Array<Record<string, unknown>>;
  const milestones = (data.milestones || []) as Array<Record<string, unknown>>;
  const changeRequests = (data.changeRequests || []) as Array<Record<string, unknown>>;
  const communications = (data.communications || []) as Array<Record<string, unknown>>;
  const notifications = (data.notifications || []) as Array<Record<string, unknown>>;

  const displayName = String(profile?.organizationName || profile?.fullName || "Client");
  const issuedQuote = quoteVersions.find((q) => q.state === "ISSUED");
  const primaryProject = projects[0] || null;
  const primaryProjectMilestones = primaryProject
    ? milestones.filter((m) => String(m.projectId) === String(primaryProject._id))
    : [];
  const primaryProjectProgress = primaryProjectMilestones.length
    ? Math.round(
        primaryProjectMilestones.reduce((s, m) => s + Number(m.progressPercent || 0), 0) /
          primaryProjectMilestones.length
      )
    : 0;

  const WORKSPACE_ITEMS: Array<{ key: PortalSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: "dashboard", label: copy.nav.dashboard, icon: LayoutDashboard },
    { key: "requests", label: copy.nav.requests, icon: FileSpreadsheet },
    { key: "quotes", label: copy.nav.quotes, icon: FileText },
    { key: "payments", label: copy.nav.payments, icon: CreditCard },
    { key: "documents", label: copy.nav.documents, icon: FileText },
    { key: "projects", label: copy.nav.projects, icon: FolderKanban },
  ];
  const ACCOUNT_ITEMS: Array<{ key: PortalSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: "support", label: copy.nav.support, icon: MessageSquare },
    { key: "profile", label: copy.nav.profile, icon: Settings },
  ];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className={`p-4 border-b ${OB_TOKENS.divider} flex items-center gap-2.5`}>
        <span className="w-8 h-8 rounded-lg bg-[#087E59] text-white font-bold text-xs flex items-center justify-center shrink-0">
          BTS
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate">{displayName}</p>
          <p className={`text-[11px] font-mono truncate ${OB_TOKENS.muted}`}>
            {String(profile?.clientCode || copy.portalName)}
          </p>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-5 overflow-y-auto">
        <div className="space-y-1">
          <p className={`px-2.5 text-[10px] font-semibold tracking-wider uppercase ${OB_TOKENS.muted}`}>
            WORKSPACE
          </p>
          {WORKSPACE_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setSection(item.key);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-colors text-left cursor-pointer ${
                  active ? OB_TOKENS.selectedRow : `hover:bg-[#F5F7F5] dark:hover:bg-[#182B23]/60 ${OB_TOKENS.muted}`
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-1">
          <p className={`px-2.5 text-[10px] font-semibold tracking-wider uppercase ${OB_TOKENS.muted}`}>
            ACCOUNT
          </p>
          {ACCOUNT_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setSection(item.key);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-colors text-left cursor-pointer ${
                  active ? OB_TOKENS.selectedRow : `hover:bg-[#F5F7F5] dark:hover:bg-[#182B23]/60 ${OB_TOKENS.muted}`
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <div className={`p-3 border-t ${OB_TOKENS.divider}`}>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/client-portal/login" })}
          className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs hover:bg-[#FEECEC] dark:hover:bg-[#381616] text-left cursor-pointer"
        >
          <LogOut className="w-4 h-4 text-[#63736C] dark:text-[#8BA399]" />
          <div>
            <p className="font-medium leading-tight">Client account</p>
            <p className={`text-[11px] ${OB_TOKENS.muted}`}>{copy.signOut}</p>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <div className={`min-h-screen flex ${OB_TOKENS.canvas}`}>
      {/* Desktop Sidebar (matches C01 & V02 Dark reference) */}
      <aside className={`hidden lg:block w-60 shrink-0 sticky top-0 h-screen ${OB_TOKENS.sidebar}`}>
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className={`w-64 h-full ${OB_TOKENS.sidebar} shadow-xl`}>
            <div className="flex justify-end p-2">
              <Button size="sm" variant="ghost" onClick={() => setMobileNavOpen(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            {renderSidebarContent()}
          </div>
          <div className="flex-1 bg-black/40" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className={`h-14 border-b ${OB_TOKENS.divider} bg-white/80 dark:bg-[#111B17]/80 backdrop-blur px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-20`}>
          <div className="flex items-center gap-2 text-xs">
            <Button
              size="sm"
              variant="ghost"
              className="lg:hidden px-2"
              aria-label="Open navigation"
              onClick={() => setMobileNavOpen(true)}
            >
              <Menu className="w-4 h-4" />
            </Button>
            <span className={OB_TOKENS.muted}>
              {copy.portalName} /{" "}
              <strong className="text-[#172822] dark:text-[#F0F5F2]">{copy.nav[section]}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status="TEST" label="Test workspace" />
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs bg-white dark:bg-[#131E1A]"
              onClick={() => setLocale((l) => (l === "en" ? "te" : "en"))}
            >
              <Languages className="w-3.5 h-3.5 mr-1" /> {locale === "en" ? "తెలుగు" : "EN"}
            </Button>
            <Button variant="outline" size="sm" className="h-8 px-2 bg-white dark:bg-[#131E1A]" onClick={loadPortal} aria-label="Refresh">
              <RefreshCw className="w-3.5 h-3.5" />
            </Button>
            <ThemeToggle />
          </div>
        </header>

        <main className="p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-5">
          {error && <OnboardingErrorState message={error} onRetry={loadPortal} />}
          {notice && (
            <div className="rounded-xl border border-[#B7E1CE] dark:border-[#1E523E] bg-[#E8F5EF] dark:bg-[#133528] px-4 py-2.5 text-sm text-[#065943] dark:text-[#6EE7B7] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {/* C01 — DASHBOARD */}
          {section === "dashboard" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight">
                    {copy.welcome}, {displayName}
                  </h1>
                  <p className={`text-sm ${OB_TOKENS.muted}`}>{copy.subtitle}</p>
                </div>
                <Link
                  href="/request-website"
                  className={`inline-flex items-center rounded-lg px-3.5 py-2 text-xs ${OB_TOKENS.primaryBtn}`}
                >
                  <Plus className="w-3.5 h-3.5 mr-1.5" /> {copy.newRequest}
                </Link>
              </div>

              <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
                <KpiMetricCard label={copy.kpiOpen} value={requests.length + drafts.length} caption={`${drafts.length} draft(s)`} />
                <KpiMetricCard label={copy.kpiQuotes} value={quoteVersions.length} caption={`${quoteVersions.filter((q) => q.state === "ISSUED").length} awaiting acceptance`} />
                <KpiMetricCard label={copy.kpiDocs} value={docVersions.length} caption="Proposals & approvals" />
                <KpiMetricCard label={copy.kpiProjects} value={projects.length} caption="Active delivery" />
              </div>

              <div className="grid gap-5 lg:grid-cols-3">
                <div className="lg:col-span-2 space-y-5">
                  {/* Your Next Action */}
                  <div className={`${OB_TOKENS.surface} p-5 space-y-3`}>
                    <h2 className="font-semibold text-base">{copy.nextAction}</h2>
                    {issuedQuote ? (
                      <div className="space-y-3">
                        <div className="rounded-lg bg-[#E8F5EF] dark:bg-[#182B23] px-3.5 py-2.5 text-xs text-[#065943] dark:text-[#6EE7B7]">
                          Your quotation <strong>{String(issuedQuote.quoteCode)}</strong> is ready for review.
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-semibold text-sm">{String(issuedQuote.quoteCode)} (v{String(issuedQuote.versionNumber)})</p>
                            <p className={`text-xs ${OB_TOKENS.muted}`}>Awaiting quotation acceptance</p>
                          </div>
                          <StatusBadge status="PENDING" label="Action required" />
                        </div>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <Button size="sm" className={OB_TOKENS.primaryBtn} onClick={() => setSection("quotes")}>
                            Review quotation
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setSection("requests")}>
                            View requests
                          </Button>
                        </div>
                      </div>
                    ) : drafts.length > 0 ? (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-medium text-sm">Continue your saved draft ({String(drafts[0].draftCode)})</p>
                          <p className={`text-xs ${OB_TOKENS.muted}`}>Step {String(drafts[0].currentStep)} of 7</p>
                        </div>
                        <Link href="/request-website" className={`inline-flex items-center rounded-lg px-3.5 py-2 text-xs ${OB_TOKENS.primaryBtn}`}>
                          {copy.resumeDraft} <ArrowRight className="w-3.5 h-3.5 ml-1" />
                        </Link>
                      </div>
                    ) : (
                      <OnboardingEmptyState
                        icon={<FolderKanban className="w-5 h-5" />}
                        title={copy.emptyOverviewTitle}
                        description={copy.emptyOverviewBody}
                        action={
                          <Link href="/request-website" className={`inline-flex items-center rounded-lg px-4 py-2 text-xs ${OB_TOKENS.primaryBtn}`}>
                            {copy.newRequest} <ArrowRight className="w-3.5 h-3.5 ml-1" />
                          </Link>
                        }
                      />
                    )}
                  </div>

                  {/* Recent Requests */}
                  <div className={`${OB_TOKENS.surface} p-5 space-y-3`}>
                    <h2 className="font-semibold text-base">{copy.recentRequests}</h2>
                    {requests.length === 0 && drafts.length === 0 ? (
                      <p className={`text-xs ${OB_TOKENS.muted}`}>No website requests or drafts yet.</p>
                    ) : (
                      <div className="divide-y divide-[#DFE8E1] dark:divide-[#22352D]">
                        {requests.slice(0, 4).map((r) => (
                          <div key={String(r._id)} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                            <div>
                              <p className="font-semibold">{String(r.project_title || "Website Request")}</p>
                              <p className={`font-mono ${OB_TOKENS.muted}`}>{String(r.requestCode || r.reference_id)}</p>
                            </div>
                            <StatusBadge status={String(r.workflowState || "SUBMITTED")} />
                          </div>
                        ))}
                        {drafts.slice(0, 2).map((d) => (
                          <div key={String(d._id)} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                            <div>
                              <p className="font-semibold">{String(d.draftCode)} (Draft)</p>
                              <p className={OB_TOKENS.muted}>Step {String(d.currentStep)} of 7</p>
                            </div>
                            <Link href="/request-website" className="rounded border px-2.5 py-1 font-medium hover:bg-muted">
                              {copy.resumeDraft}
                            </Link>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Rail: Project Progress + Recent Updates */}
                <div className="space-y-5">
                  <div className={`${OB_TOKENS.surface} p-5 space-y-3`}>
                    <h2 className="font-semibold text-base">{copy.projectProgress}</h2>
                    {primaryProject ? (
                      <div className="space-y-3 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="font-semibold text-sm">{String(primaryProject.title)}</p>
                            <p className={`font-mono ${OB_TOKENS.muted}`}>{String(primaryProject.projectCode)}</p>
                          </div>
                          <StatusBadge status={String(primaryProject.status)} />
                        </div>
                        <Progress value={primaryProjectProgress} className="h-2" />
                        <p className={OB_TOKENS.muted}>{primaryProjectProgress}% complete</p>
                        <Button size="sm" variant="outline" onClick={() => setSection("projects")}>
                          View project
                        </Button>
                      </div>
                    ) : (
                      <p className={`text-xs ${OB_TOKENS.muted}`}>{copy.emptyProjects}</p>
                    )}
                  </div>

                  <div className={`${OB_TOKENS.surface} p-5 space-y-3`}>
                    <h2 className="font-semibold text-base">{copy.recentUpdates}</h2>
                    {notifications.length === 0 ? (
                      <p className={`text-xs ${OB_TOKENS.muted}`}>{copy.emptyNotifs}</p>
                    ) : (
                      <div className="space-y-2.5 text-xs">
                        {notifications.slice(0, 4).map((n) => (
                          <div key={String(n._id)} className="flex items-start gap-2">
                            <Bell className="w-3.5 h-3.5 mt-0.5 text-[#087E59] shrink-0" />
                            <div>
                              <p className="font-medium">{String(n.subject)}</p>
                              <p className={OB_TOKENS.muted}>{String(n.bodyText)}</p>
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

          {/* C02/C03 — REQUESTS & DRAFTS */}
          {section === "requests" && (
            <div className="space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <h1 className="text-xl font-bold">{copy.nav.requests}</h1>
                <div className="flex items-center gap-2">
                  <Input
                    className="h-9 w-56 text-xs"
                    placeholder="Filter by code or title..."
                    value={reqSearch}
                    onChange={(e) => setReqSearch(e.target.value)}
                  />
                  <Link href="/request-website" className={`inline-flex items-center rounded-lg px-3.5 py-2 text-xs ${OB_TOKENS.primaryBtn}`}>
                    <Plus className="w-3.5 h-3.5 mr-1" /> {copy.newRequest}
                  </Link>
                </div>
              </div>
              {drafts.length > 0 && (
                <div className={`${OB_TOKENS.surface} p-4 space-y-2`}>
                  <h2 className="text-sm font-semibold">Saved Drafts ({drafts.length})</h2>
                  {drafts.map((d) => (
                    <div key={String(d._id)} className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border ${OB_TOKENS.divider} p-3 text-xs`}>
                      <span className="font-mono">{String(d.draftCode)} — Step {String(d.currentStep)}/7</span>
                      <div className="flex items-center gap-2">
                        <Link href="/request-website" className="text-[#087E59] font-medium hover:underline">{copy.resumeDraft}</Link>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-xs text-[#B42318]"
                          onClick={() => handleDeleteDraft(String(d._id), String(d.draftCode))}
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {requests.length === 0 ? (
                <OnboardingEmptyState title={copy.emptyOverviewTitle} description={copy.emptyOverviewBody} />
              ) : (
                requests
                  .filter((r) => {
                    const q = reqSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      String(r.requestCode || "").toLowerCase().includes(q) ||
                      String(r.project_title || "").toLowerCase().includes(q) ||
                      String(r.business_name || "").toLowerCase().includes(q)
                    );
                  })
                  .map((r) => {
                    const rid = String(r._id);
                    const isOpen = expandedReqId === rid;
                    const feats = Array.isArray(r.features) ? (r.features as string[]) : [];
                    return (
                      <div key={rid} className={`${OB_TOKENS.surface} p-4 space-y-3`}>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="font-semibold text-sm">{String(r.project_title || "Website Request")}</p>
                            <p className={`font-mono text-xs ${OB_TOKENS.muted}`}>{String(r.requestCode || r.reference_id)}</p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge status={String(r.workflowState || "SUBMITTED")} />
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-xs"
                              onClick={() => setExpandedReqId(isOpen ? null : rid)}
                            >
                              {isOpen ? "Hide Details" : "View Details"}
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => handleRequestDisclosure(rid)}>
                              <Lock className="w-3.5 h-3.5 mr-1" /> Request Feature Pricing
                            </Button>
                          </div>
                        </div>
                        {isOpen && (
                          <div className={`pt-3 border-t ${OB_TOKENS.divider} grid gap-2 sm:grid-cols-2 text-xs`}>
                            <p><strong>Business:</strong> {String(r.business_name || "—")}</p>
                            <p><strong>Category/Type:</strong> {String(r.business_type || "—")}</p>
                            <p><strong>Design Style:</strong> {String(r.design_preference || "—")}</p>
                            <p><strong>Target Dates:</strong> {String(r.start_date || "—")} → {String(r.expected_deadline || "—")}</p>
                            <p className="sm:col-span-2">
                              <strong>Selected Scope ({feats.length}):</strong> {feats.join(", ") || "Custom review"}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })
              )}
            </div>
          )}

          {/* C04 — QUOTATIONS */}
          {section === "quotes" && (
            <div className="space-y-4">
              <h1 className="text-xl font-bold">{copy.nav.quotes}</h1>
              {quoteVersions.length === 0 ? (
                <OnboardingEmptyState title="No quotations yet" description={copy.emptyQuotes} />
              ) : (
                quoteVersions.map((qv) => {
                  const pricing = qv.pricing as Record<string, unknown>;
                  return (
                    <div key={String(qv.id)} className={`${OB_TOKENS.surface} p-5 space-y-4`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="font-semibold text-base">{String(qv.quoteCode)} (v{String(qv.versionNumber)})</h2>
                          <p className={`text-xs ${OB_TOKENS.muted}`}>
                            Visibility: {String(pricing?.visibilityMode)} • Advance ({String(pricing?.advancePercentage)}%): {formatINR(pricing?.advanceDuePaise as number)}
                          </p>
                        </div>
                        <StatusBadge status={String(qv.state)} />
                      </div>
                      <div className="grid gap-3 sm:grid-cols-3 text-sm">
                        <div className={`rounded-lg border ${OB_TOKENS.divider} p-3`}>
                          <p className={`text-xs ${OB_TOKENS.muted}`}>Development Total</p>
                          <p className="font-bold text-base tabular-nums">{formatINR(pricing?.finalDevelopmentTotalPaise as number)}</p>
                        </div>
                        <div className={`rounded-lg border ${OB_TOKENS.divider} p-3`}>
                          <p className={`text-xs ${OB_TOKENS.muted}`}>Advance Due</p>
                          <p className="font-bold text-base text-[#087E59] dark:text-[#6EE7B7] tabular-nums">{formatINR(pricing?.advanceDuePaise as number)}</p>
                        </div>
                        <div className={`rounded-lg border ${OB_TOKENS.divider} p-3`}>
                          <p className={`text-xs ${OB_TOKENS.muted}`}>Remaining Balance</p>
                          <p className="font-bold text-base tabular-nums">{formatINR(pricing?.remainingBalancePaise as number)}</p>
                        </div>
                      </div>
                      {qv.state === "ISSUED" && (
                        <div className={`flex flex-wrap items-end gap-2 pt-3 border-t ${OB_TOKENS.divider}`}>
                          <div className="space-y-1">
                            <Label className="text-xs">Typed Name for Exact-Version Acceptance</Label>
                            <Input value={acceptTypedName} onChange={(e) => setAcceptTypedName(e.target.value)} />
                          </div>
                          <Button size="sm" className={OB_TOKENS.primaryBtn} onClick={() => handleAcceptQuote(String(qv.id))}>
                            Accept Quotation v{String(qv.versionNumber)}
                          </Button>
                        </div>
                      )}
                      {qv.state === "ACCEPTED" && (
                        <Button size="sm" variant="outline" onClick={() => handleLoadPaymentInstructions(String(qv.id))}>
                          View Test Payment Instructions &amp; Submit Proof
                        </Button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* C05 — PAYMENTS */}
          {section === "payments" && (
            <div className="space-y-4">
              <h1 className="text-xl font-bold">{copy.nav.payments}</h1>
              {paymentInstructions && (
                <div className={`${OB_TOKENS.surface} p-5 space-y-3 border-[#087E59]/40`}>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-semibold text-base">Test Payment Instructions — {String(paymentInstructions.quoteCode)}</h2>
                    <StatusBadge status="TEST" label="Synthetic UAT Only" />
                  </div>
                  <p className={`text-xs ${OB_TOKENS.muted}`}>
                    Advance Due: {formatINR(paymentInstructions.advanceDuePaise as number)} • Manual admin verification required. Do not transfer real funds.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Synthetic UTR / Reference</Label>
                      <Input value={proofRef} onChange={(e) => setProofRef(e.target.value)} placeholder="UTR-UAT-001" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Reported Amount (INR)</Label>
                      <Input type="number" value={proofAmountInr} onChange={(e) => setProofAmountInr(e.target.value)} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Sample Proof (PNG/JPG/WEBP/PDF)</Label>
                      <Input type="file" onChange={(e) => setProofFile(e.target.files?.[0] || null)} />
                    </div>
                  </div>
                  <Button size="sm" className={OB_TOKENS.primaryBtn} onClick={() => handleUploadProof(String(paymentInstructions.quoteVersionId))}>
                    Submit Test Payment Evidence
                  </Button>
                </div>
              )}

              <div className={`${OB_TOKENS.surface} p-5 space-y-2.5 text-sm`}>
                {payments.length === 0 && receipts.length === 0 ? (
                  <p className={OB_TOKENS.muted}>{copy.emptyPayments}</p>
                ) : (
                  <>
                    {payments.map((p) => (
                      <div key={String(p._id)} className={`flex flex-wrap justify-between gap-2 rounded-lg border ${OB_TOKENS.divider} p-3 text-xs`}>
                        <span className="font-mono">
                          {String(p.paymentCode)} • Ref: {String(p.rawReference)} • Reported: {formatINR(p.reportedAmountPaise as number)}
                        </span>
                        <StatusBadge status={String(p.state)} />
                      </div>
                    ))}
                    {receipts.map((rcp) => (
                      <div key={String(rcp._id)} className="flex justify-between rounded-lg border border-[#B7E1CE] bg-[#E8F5EF]/60 dark:bg-[#133528]/60 p-3 text-xs">
                        <span className="font-mono font-semibold">Verified Receipt: {String(rcp.receiptCode)}</span>
                        <span className="font-bold">{formatINR(rcp.verifiedAmountPaise as number)}</span>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>
          )}

          {/* C06 — DOCUMENTS */}
          {section === "documents" && (
            <div className="space-y-4">
              <h1 className="text-xl font-bold">{copy.nav.documents}</h1>
              {docVersions.length === 0 ? (
                <OnboardingEmptyState title="No released documents yet" description={copy.emptyDocuments} />
              ) : (
                docVersions.map((dv) => (
                  <div key={String(dv.id)} className={`${OB_TOKENS.surface} p-4 flex flex-wrap items-center justify-between gap-3`}>
                    <div>
                      <p className="font-semibold text-sm">{String(dv.documentCode)} (v{String(dv.versionNumber)})</p>
                      <p className={`font-mono text-xs ${OB_TOKENS.muted}`}>Hash: {String(dv.contentHash).slice(0, 16)}...</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={String(dv.state)} />
                      <a href={String(dv.downloadUrl)} target="_blank" rel="noreferrer" className="inline-flex items-center rounded-md border px-2.5 py-1.5 text-xs hover:bg-muted">
                        <Download className="w-3.5 h-3.5 mr-1" /> PDF
                      </a>
                      <Link href={String(dv.reviewUrl)} className={`inline-flex items-center rounded-md px-3 py-1.5 text-xs ${OB_TOKENS.primaryBtn}`}>
                        Review / Approve
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* C07/C08 — PROJECTS & CHANGE REQUESTS */}
          {section === "projects" && (
            <div className="space-y-4">
              <h1 className="text-xl font-bold">{copy.nav.projects}</h1>
              {projects.length === 0 ? (
                <OnboardingEmptyState title="No active projects yet" description={copy.emptyProjects} />
              ) : (
                projects.map((proj) => {
                  const pMilestones = milestones.filter((m) => String(m.projectId) === String(proj._id));
                  const avgProgress = pMilestones.length
                    ? Math.round(pMilestones.reduce((s, m) => s + Number(m.progressPercent || 0), 0) / pMilestones.length)
                    : 0;
                  return (
                    <div key={String(proj._id)} className={`${OB_TOKENS.surface} p-5 space-y-4`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="font-semibold text-base">{String(proj.title)}</h2>
                          <p className={`font-mono text-xs ${OB_TOKENS.muted}`}>{String(proj.projectCode)}</p>
                        </div>
                        <StatusBadge status={String(proj.status)} />
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span>Overall Milestone Progress</span>
                          <span className="font-semibold">{avgProgress}%</span>
                        </div>
                        <Progress value={avgProgress} className="h-2" />
                      </div>
                      <div className="space-y-2">
                        {pMilestones.map((m) => (
                          <div key={String(m._id)} className={`rounded-lg border ${OB_TOKENS.divider} p-3 text-xs flex justify-between items-center`}>
                            <span>{String(m.sequence)}. <strong>{String(m.title)}</strong></span>
                            <StatusBadge status={String(m.status)} label={`${String(m.status)} (${String(m.progressPercent)}%)`} />
                          </div>
                        ))}
                      </div>
                      <div className={`border-t ${OB_TOKENS.divider} pt-3 space-y-2`}>
                        <p className="text-xs font-semibold">Submit Scope Change Request</p>
                        <Input placeholder="Change request title" value={crTitle} onChange={(e) => setCrTitle(e.target.value)} />
                        <Textarea rows={2} placeholder="Describe requested scope change..." value={crDesc} onChange={(e) => setCrDesc(e.target.value)} />
                        <Button size="sm" variant="outline" onClick={() => handleSubmitChangeRequest(String(proj._id))}>
                          Submit Change Request
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
              {changeRequests.length > 0 && (
                <div className={`${OB_TOKENS.surface} p-4 space-y-2`}>
                  <h3 className="text-sm font-semibold">Change Request History</h3>
                  {changeRequests.map((cr) => (
                    <div key={String(cr._id)} className={`flex justify-between rounded border ${OB_TOKENS.divider} p-2.5 text-xs`}>
                      <span>{String(cr.title)}</span>
                      <StatusBadge status={String(cr.state)} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* C09 — SUPPORT & ALERTS */}
          {section === "support" && (
            <div className="grid gap-5 lg:grid-cols-2">
              <div className={`${OB_TOKENS.surface} p-5 space-y-3`}>
                <h2 className="font-semibold text-base">{copy.nav.support}</h2>
                <div className="flex gap-2">
                  <Input placeholder="Write a message..." value={supportMsg} onChange={(e) => setSupportMsg(e.target.value)} />
                  <Button size="sm" className={OB_TOKENS.primaryBtn} onClick={handleSendSupport}>Send</Button>
                </div>
                <div className="space-y-2 max-h-72 overflow-y-auto text-xs">
                  {communications.length === 0 ? (
                    <p className={OB_TOKENS.muted}>{copy.emptyComms}</p>
                  ) : (
                    communications.map((c) => (
                      <div key={String(c._id)} className={`rounded-lg border ${OB_TOKENS.divider} p-2.5`}>
                        <p className="font-semibold">{String(c.senderName)} ({String(c.senderRole)})</p>
                        <p className={OB_TOKENS.muted}>{String(c.message)}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
              <div className={`${OB_TOKENS.surface} p-5 space-y-3`}>
                <h2 className="font-semibold text-base flex items-center gap-1.5">
                  <Bell className="w-4 h-4 text-[#087E59]" /> Notifications
                </h2>
                <div className="space-y-2 text-xs">
                  {notifications.length === 0 ? (
                    <p className={OB_TOKENS.muted}>{copy.emptyNotifs}</p>
                  ) : (
                    notifications.map((n) => (
                      <div key={String(n._id)} className={`rounded-lg border ${OB_TOKENS.divider} p-2.5`}>
                        <p className="font-semibold">{String(n.subject)}</p>
                        <p className={OB_TOKENS.muted}>{String(n.bodyText)}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* C10 — PROFILE & SETTINGS */}
          {section === "profile" && (
            <form onSubmit={handleSaveProfile} className={`${OB_TOKENS.surface} p-5 space-y-4 text-sm max-w-xl`}>
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-lg font-bold">{copy.nav.profile}</h1>
                  <p className={`text-xs font-mono ${OB_TOKENS.muted}`}>
                    {String(profile?.clientCode || "")} • {String(profile?.email || "")}
                  </p>
                </div>
                <StatusBadge status={String(profile?.accountStatus || "ACTIVE")} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs">Full Name *</Label>
                  <Input value={profName} onChange={(e) => setProfName(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Organization / Business</Label>
                  <Input value={profOrg} onChange={(e) => setProfOrg(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Phone</Label>
                  <Input value={profPhone} onChange={(e) => setProfPhone(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">City / Location</Label>
                  <Input value={profLocation} onChange={(e) => setProfLocation(e.target.value)} />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={profEmailUpdates}
                  onChange={(e) => setProfEmailUpdates(e.target.checked)}
                />
                Receive project &amp; quotation email updates (local test sink during UAT)
              </label>
              <Button type="submit" size="sm" disabled={profSaving} className={OB_TOKENS.primaryBtn}>
                {profSaving ? "Saving..." : "Save Profile & Preferences"}
              </Button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}
