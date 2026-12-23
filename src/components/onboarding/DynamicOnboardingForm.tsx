"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Languages,
  Lock,
  LogIn,
  MessageSquare,
  QrCode,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { OB_TOKENS, StatusBadge } from "@/components/onboarding/ui/OnboardingPrimitives";
import { ONBOARDING_DICTIONARY } from "@/lib/i18n/onboarding";
import {
  pickOnboardingText,
  type LocalizedText,
  type OnboardingLocale,
} from "@/lib/onboarding/types";
import { evaluateQuestionnaire } from "@/lib/onboarding/rule-engine";
import type {
  QuestionnaireQuestion,
  QuestionnaireSection,
} from "@/models/onboarding/taxonomy";

interface PublishedType {
  id: string;
  categoryId: string;
  key: string;
  name: LocalizedText;
  description?: LocalizedText;
  isOther?: boolean;
  requiresCustomDetails?: boolean;
}

interface PublishedCategory {
  id: string;
  key: string;
  name: LocalizedText;
  description?: LocalizedText;
  isOther?: boolean;
  types: PublishedType[];
}

interface PublishedFeature {
  id: string;
  key: string;
  category: string;
  billingGroup: string;
  name: LocalizedText;
  description?: LocalizedText;
  applicableBusinessTypeKeys: string[];
  isBase: boolean;
  isRequired: boolean;
  isRecommended: boolean;
  isDefaultSelected: boolean;
  quantityConfig: { enabled: boolean; min: number; max: number; defaultQty: number };
  tiers: Array<{ key: string; label: LocalizedText }>;
  dependencyKeys: string[];
  conflictKeys: string[];
}

interface QuotePreviewDTO {
  requiresCustomQuote: boolean;
  customQuoteReasons: string[];
  categoryTotalsPaise: Record<string, number>;
  oneTimeSubtotalPaise: number;
  couponDiscountTotalPaise: number;
  finalDevelopmentTotalPaise: number;
  advancePercentage: number;
  advanceDuePaise: number;
  remainingBalancePaise: number;
  recurringTotals: Array<{ billingGroup: string; period: string; totalPaise: number }>;
}

function formatINR(paise: number | null | undefined): string {
  if (typeof paise !== "number") return "—";
  return `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export function DynamicOnboardingForm() {
  const [locale, setLocale] = useState<OnboardingLocale>("en");
  const t = ONBOARDING_DICTIONARY[locale];

  const [step, setStep] = useState(1);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [revision, setRevision] = useState(1);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState("");
  const [errorBanner, setErrorBanner] = useState("");
  const [needsVerifyCta, setNeedsVerifyCta] = useState(false);
  const userEditedRef = useRef(false);

  // Catalog & schema state
  const [categories, setCategories] = useState<PublishedCategory[]>([]);
  const [catalogFeatures, setCatalogFeatures] = useState<PublishedFeature[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [selectedTypeId, setSelectedTypeId] = useState("");
  const [featureSearch, setFeatureSearch] = useState("");
  const [sections, setSections] = useState<QuestionnaireSection[]>([]);
  const [questions, setQuestions] = useState<QuestionnaireQuestion[]>([]);
  const [questionnaireVersionId, setQuestionnaireVersionId] = useState<string | null>(null);

  // Answers & step fields
  const [stepData, setStepData] = useState<Record<string, string>>({
    client_name: "",
    authorized_representative: "",
    email: "",
    phone: "",
    whatsapp: "",
    location: "",
    other_business_details: "",
    business_name: "",
    years_in_business: "",
    service_area: "",
    existing_links: "",
    project_goals: "",
    target_audience: "",
    design_preference: "Clean Modern Emerald",
    color_preference: "",
    has_logo: "No",
    website_languages: "English",
    content_provider: "Client provides text & photos",
    start_date: new Date().toISOString().split("T")[0],
    expected_deadline: new Date(Date.now() + 21 * 86400_000).toISOString().split("T")[0],
    budget_range: "To be quoted",
    domain_hosting_needs: "Need guidance",
    custom_features: "",
  });
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [selectedFeatures, setSelectedFeatures] = useState<
    Array<{ featureKey: string; quantity?: number; tierKey?: string }>
  >([]);

  // Quote, coupon & disclosure state
  const [quotePreview, setQuotePreview] = useState<QuotePreviewDTO | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [isAuthClient, setIsAuthClient] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [couponFeedback, setCouponFeedback] = useState("");
  const [submittedRequestId, setSubmittedRequestId] = useState<string | null>(null);
  const [submittedRequestCode, setSubmittedRequestCode] = useState<string | null>(null);
  const [disclosureState, setDisclosureState] = useState<string>("NOT_REQUESTED");
  const [paymentQr, setPaymentQr] = useState<{
    enabled: boolean;
    gatedByQuotation?: boolean;
    imageUrl: string | null;
    upiId: string | null;
    merchantLabel: string | null;
    referenceCode: string | null;
  } | null>(null);
  const [paymentQrLoadedId, setPaymentQrLoadedId] = useState<string | null>(null);
  const paymentQrLoading =
    step === 7 && Boolean(submittedRequestId) && paymentQrLoadedId !== submittedRequestId;

  // Load published catalog (categories + features) & restore active draft on mount
  useEffect(() => {
    fetch("/api/onboarding/catalog")
      .then((r) => r.json())
      .then((res) => {
        if (res.success) {
          setCategories(res.data.categories || []);
          const feats: PublishedFeature[] = res.data.features || [];
          setCatalogFeatures(feats);
          setSelectedFeatures((prev) => {
            if (prev.length > 0) return prev;
            return feats
              .filter((f) => f.isRequired || f.isDefaultSelected)
              .map((f) => ({
                featureKey: f.key,
                quantity: f.quantityConfig?.enabled ? f.quantityConfig.defaultQty : undefined,
                tierKey: f.tiers?.[0]?.key,
              }));
          });
        }
      })
      .catch(() => {});

    fetch("/api/onboarding/drafts")
      .then((r) => r.json())
      .then((res) => {
        const latest = res?.success ? res.data?.drafts?.[0] : null;
        if (!latest || !latest._id || userEditedRef.current) return;
        setDraftId(String(latest._id));
        if (typeof latest.revision === "number") setRevision(latest.revision);
        if (typeof latest.currentStep === "number") setStep(latest.currentStep);
        if (latest.language === "te" || latest.language === "en") setLocale(latest.language);
        if (latest.categoryId) setSelectedCategoryId(String(latest.categoryId));
        if (latest.businessTypeId) setSelectedTypeId(String(latest.businessTypeId));
        if (latest.questionnaireVersionId) setQuestionnaireVersionId(String(latest.questionnaireVersionId));
        if (latest.stepData && typeof latest.stepData === "object") {
          setStepData((prev) => ({ ...prev, ...(latest.stepData as Record<string, string>) }));
        }
        if (latest.answers && typeof latest.answers === "object") {
          setAnswers(latest.answers as Record<string, unknown>);
        }
        if (Array.isArray(latest.selectedFeatures) && latest.selectedFeatures.length > 0) {
          setSelectedFeatures(latest.selectedFeatures);
        }
        if (latest.draftCode) {
          setStatusNotice(`${ONBOARDING_DICTIONARY[latest.language === "te" ? "te" : "en"].labels.draftRestored} (${latest.draftCode})`);
        }
      })
      .catch(() => {});
  }, []);

  // Load published questionnaire when business type changes
  useEffect(() => {
    if (!selectedTypeId) {
      setSections([]);
      setQuestions([]);
      setQuestionnaireVersionId(null);
      return;
    }
    fetch(`/api/onboarding/schema?typeId=${encodeURIComponent(selectedTypeId)}`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success) {
          const allSections: QuestionnaireSection[] = [
            ...(res.data.globalQuestionnaire?.sections || []),
            ...(res.data.typeQuestionnaire?.sections || []),
          ];
          const allQuestions: QuestionnaireQuestion[] = [
            ...(res.data.globalQuestionnaire?.questions || []),
            ...(res.data.typeQuestionnaire?.questions || []),
          ];
          setSections(allSections);
          setQuestions(allQuestions);
          setQuestionnaireVersionId(res.data.typeQuestionnaire?.id || null);
        }
      })
      .catch(() => {});
  }, [selectedTypeId]);

  const activeCategory = useMemo(
    () => categories.find((c) => c.id === selectedCategoryId) || null,
    [categories, selectedCategoryId]
  );

  const activeType = useMemo(
    () => activeCategory?.types.find((bt) => bt.id === selectedTypeId) || null,
    [activeCategory, selectedTypeId]
  );

  const evaluated = useMemo(
    () => evaluateQuestionnaire(sections, questions, answers),
    [sections, questions, answers]
  );

  // Auto-fetch server-computed redacted quote preview on Step 6
  const fetchQuotePreview = useCallback(
    async (couponCodeOverride?: string | null) => {
      setQuoteLoading(true);
      setCouponFeedback("");
      try {
        const codeToUse = couponCodeOverride !== undefined ? couponCodeOverride : appliedCouponCode;
        const res = await fetch("/api/onboarding/quote-preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            categoryId: selectedCategoryId || null,
            businessTypeId: selectedTypeId || null,
            selections: selectedFeatures,
            couponCodes: codeToUse ? [codeToUse] : [],
          }),
        }).then((r) => r.json());
        if (res.success) {
          setQuotePreview(res.data.quotePreview);
          setIsAuthClient(Boolean(res.data.isAuthenticatedClient));
          if (codeToUse) {
            setAppliedCouponCode(codeToUse);
            setCouponFeedback(`Coupon ${codeToUse} applied.`);
          }
        } else {
          if (codeToUse) {
            setCouponFeedback(res.error?.message || "Invalid coupon code.");
          } else {
            setErrorBanner(res.error?.message || t.errors.quotePreviewFailed);
          }
        }
      } catch {
        setErrorBanner(t.errors.networkError);
      } finally {
        setQuoteLoading(false);
      }
    },
    [selectedCategoryId, selectedTypeId, selectedFeatures, appliedCouponCode, t.errors]
  );

  useEffect(() => {
    if (step === 6) {
      fetchQuotePreview();
    }
  }, [step, fetchQuotePreview]);

  useEffect(() => {
    if (step !== 7 || !submittedRequestId) return;
    let cancelled = false;
    const params = new URLSearchParams({
      requestId: submittedRequestId,
      referenceCode: submittedRequestCode || "",
    });
    fetch(`/api/onboarding/payment-qr?${params.toString()}`)
      .then((r) => r.json())
      .then((res) => {
        if (cancelled) return;
        if (res?.success && res.data) {
          setPaymentQr(res.data);
        } else {
          setPaymentQr(null);
        }
      })
      .catch(() => {
        if (!cancelled) setPaymentQr(null);
      })
      .finally(() => {
        if (!cancelled) setPaymentQrLoadedId(submittedRequestId);
      });
    return () => {
      cancelled = true;
    };
  }, [step, submittedRequestId, submittedRequestCode]);

  const updateStepField = (key: string, val: string) => {
    userEditedRef.current = true;
    setStepData((prev) => ({ ...prev, [key]: val }));
  };

  const handleTypeChange = (nextTypeId: string) => {
    userEditedRef.current = true;
    if (selectedTypeId && nextTypeId !== selectedTypeId && Object.keys(answers).length > 0) {
      if (!window.confirm(t.warnings.typeChangeConfirm)) return;
      setAnswers({});
    }
    setSelectedTypeId(nextTypeId);
  };

  const toggleFeature = (feat: PublishedFeature) => {
    userEditedRef.current = true;
    if (feat.isRequired || evaluated.featureRecommendations.required.includes(feat.key)) return;
    setSelectedFeatures((prev) => {
      const exists = prev.some((s) => s.featureKey === feat.key);
      if (exists) {
        return prev.filter((s) => s.featureKey !== feat.key);
      }
      const next = [
        ...prev,
        {
          featureKey: feat.key,
          quantity: feat.quantityConfig?.enabled ? feat.quantityConfig.defaultQty : undefined,
          tierKey: feat.tiers?.[0]?.key,
        },
      ];
      // Auto-include declared dependencies
      for (const dep of feat.dependencyKeys || []) {
        if (!next.some((s) => s.featureKey === dep)) {
          next.push({ featureKey: dep });
        }
      }
      return next;
    });
  };

  const saveDraft = useCallback(async (): Promise<string | null> => {
    setSaving(true);
    setErrorBanner("");
    try {
      if (!draftId) {
        const res = await fetch("/api/onboarding/drafts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            language: locale,
            categoryId: selectedCategoryId || undefined,
            businessTypeId: selectedTypeId || undefined,
            stepData,
            answers: evaluated.activeAnswers,
          }),
        }).then((r) => r.json());
        if (res.success) {
          setDraftId(res.data.id);
          setRevision(res.data.revision);
          setLastSavedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
          setStatusNotice(`${t.labels.draftSaved} (${res.data.draftCode})`);
          return res.data.id as string;
        }
        setErrorBanner(res.error?.message || t.errors.saveFailed);
        return null;
      }

      const res = await fetch(`/api/onboarding/drafts/${draftId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expectedRevision: revision,
          language: locale,
          currentStep: step,
          categoryId: selectedCategoryId || null,
          businessTypeId: selectedTypeId || null,
          questionnaireVersionId,
          stepData,
          answers: evaluated.activeAnswers,
          selectedFeatures,
        }),
      }).then((r) => r.json());

      if (res.success) {
        setRevision(res.data.draft.revision);
        setLastSavedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
        setStatusNotice(t.labels.draftSaved);
        return draftId;
      }
      setErrorBanner(res.error?.message || t.errors.saveFailed);
      return null;
    } catch {
      setErrorBanner(t.errors.networkError);
      return null;
    } finally {
      setSaving(false);
    }
  }, [
    draftId,
    revision,
    locale,
    step,
    selectedCategoryId,
    selectedTypeId,
    questionnaireVersionId,
    stepData,
    evaluated.activeAnswers,
    selectedFeatures,
    t.errors,
    t.labels.draftSaved,
  ]);

  const validateCurrentStep = (): boolean => {
    setErrorBanner("");
    setNeedsVerifyCta(false);
    if (step === 1) {
      if (!stepData.client_name.trim() || !stepData.email.trim() || !stepData.phone.trim()) {
        setErrorBanner(t.errors.step1Required);
        return false;
      }
    }
    if (step === 2) {
      if (!selectedCategoryId || !selectedTypeId || !stepData.business_name.trim()) {
        setErrorBanner(t.errors.step2Required);
        return false;
      }
      if (activeType?.requiresCustomDetails && !stepData.other_business_details.trim()) {
        setErrorBanner(t.errors.otherDetailsRequired);
        return false;
      }
    }
    if (step === 3 && Object.keys(evaluated.fieldErrors).length > 0) {
      setErrorBanner(t.errors.step3Required);
      return false;
    }
    if (step === 5 && stepData.start_date && stepData.expected_deadline) {
      if (new Date(stepData.expected_deadline) < new Date(stepData.start_date)) {
        setErrorBanner(t.errors.deadlineBeforeStart);
        return false;
      }
    }
    return true;
  };

  const handleNext = async () => {
    if (!validateCurrentStep()) return;
    if (!(await saveDraft())) return;
    setStep((s) => Math.min(7, s + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleReset = () => {
    if (!window.confirm(t.actions.resetConfirm)) return;
    setAnswers({});
    setSelectedCategoryId("");
    setSelectedTypeId("");
    setStep(1);
    setStatusNotice("");
    setErrorBanner("");
  };

  const handleRequestDisclosure = async () => {
    setErrorBanner("");
    setNeedsVerifyCta(false);
    if (!submittedRequestId) {
      setNeedsVerifyCta(true);
      setErrorBanner(t.warnings.verifiedAccountRequired);
      return;
    }
    const res = await fetch(`/api/onboarding/requests/${submittedRequestId}/disclosure`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: "Client requested itemized feature pricing" }),
    }).then((r) => r.json());
    if (res.success) {
      setDisclosureState(res.data.disclosureState);
      setStatusNotice(t.actions.pricingPending);
    } else {
      setNeedsVerifyCta(res.error?.code === "UNAUTHORIZED");
      setErrorBanner(res.error?.message || t.warnings.verifiedAccountRequired);
    }
  };

  const handleSubmitRequirements = async () => {
    setErrorBanner("");
    setNeedsVerifyCta(false);
    setSubmitting(true);
    try {
      const activeDraftId = draftId || (await saveDraft());
      if (!activeDraftId) return;
      const res = await fetch(`/api/onboarding/requests/${activeDraftId}/submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": `submit-${activeDraftId}-${revision}`,
        },
        body: JSON.stringify({}),
      }).then((r) => r.json());

      if (res.success) {
        setSubmittedRequestId(res.data.requestId);
        setSubmittedRequestCode(res.data.requestCode || null);
        setStatusNotice(`${t.labels.submissionRecorded} (${res.data.requestCode || res.data.requestId})`);
        setStep(7);
      } else {
        setNeedsVerifyCta(res.error?.code === "UNAUTHORIZED");
        setErrorBanner(res.error?.message || t.warnings.verifiedAccountRequired);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const visibleFeatures = useMemo(() => {
    const q = featureSearch.trim().toLowerCase();
    return catalogFeatures.filter((f) => {
      const applicable =
        f.applicableBusinessTypeKeys.length === 0 ||
        !activeType ||
        f.applicableBusinessTypeKeys.includes(activeType.key);
      if (!applicable) return false;
      if (!q) return true;
      return (
        f.name.en.toLowerCase().includes(q) ||
        (f.name.te || "").toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
      );
    });
  }, [catalogFeatures, activeType, featureSearch]);

  const progressPercent = submittedRequestId ? 100 : Math.round(((step - 1) / 7) * 100);
  const disclosureLabel =
    disclosureState === "APPROVED"
      ? t.actions.pricingApproved
      : disclosureState === "PENDING"
      ? t.actions.pricingPending
      : disclosureState === "REJECTED"
      ? t.actions.pricingRejected
      : disclosureState === "REVOKED"
      ? t.actions.pricingRevoked
      : t.actions.requestPricing;

  return (
    <div className="space-y-5 pb-10">
      {/* Top Header Row (matches P01 / V03 reference) */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t.title}</h1>
          <p className={`text-sm mt-0.5 ${OB_TOKENS.muted}`}>{t.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {lastSavedAt && (
            <StatusBadge status="READY" label={`✓ ${t.labels.draftSaved}`} />
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 bg-white dark:bg-[#131E1A] border-[#DFE8E1] dark:border-[#22352D]"
            onClick={handleRequestDisclosure}
          >
            <Lock className="w-3.5 h-3.5 mr-1.5 text-[#087E59] dark:text-[#6EE7B7]" />
            {disclosureLabel}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 bg-white dark:bg-[#131E1A] border-[#DFE8E1] dark:border-[#22352D]"
            onClick={() => setLocale((l) => (l === "en" ? "te" : "en"))}
          >
            <Languages className="w-4 h-4 mr-1.5" />
            {locale === "en" ? "తెలుగు" : "English"}
          </Button>
          <Link
            href="/client-portal/login?returnTo=/request-website"
            className="inline-flex items-center h-9 rounded-md border border-[#DFE8E1] dark:border-[#22352D] bg-white dark:bg-[#131E1A] px-3 text-xs font-medium hover:bg-[#E8F5EF]/50 dark:hover:bg-[#182B23]"
          >
            <LogIn className="w-3.5 h-3.5 mr-1.5" /> {t.actions.signInOrVerify}
          </Link>
        </div>
      </div>

      {/* Mobile Compact Numbered Stepper (matches V01 reference) */}
      <div className={`lg:hidden ${OB_TOKENS.surface} px-3 py-3`}>
        <div className="flex items-center justify-between gap-1" aria-label="Onboarding progress">
          {t.steps.map((label, idx) => {
            const num = idx + 1;
            const active = step === num;
            const done = step > num || Boolean(submittedRequestId);
            return (
              <button
                key={num}
                type="button"
                aria-label={label}
                onClick={() => num <= step && setStep(num)}
                className={`w-8 h-8 rounded-full text-xs font-semibold flex items-center justify-center transition-colors ${
                  active
                    ? "bg-[#087E59] text-white"
                    : done
                    ? "bg-[#E8F5EF] text-[#065943] dark:bg-[#182B23] dark:text-[#6EE7B7]"
                    : "bg-[#F5F7F5] text-[#63736C] dark:bg-[#1A2923] dark:text-[#8BA399]"
                }`}
              >
                {done && !active ? <Check className="w-3.5 h-3.5" /> : num}
              </button>
            );
          })}
        </div>
      </div>

      {errorBanner && (
        <div
          role="alert"
          className="rounded-xl border border-[#F7B9B5] dark:border-[#5C2323] bg-[#FEECEC] dark:bg-[#381616] px-4 py-3 text-sm text-[#B42318] dark:text-[#FCA5A5] flex flex-wrap items-center justify-between gap-2"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {errorBanner}
          </span>
          {needsVerifyCta && (
            <Link
              href="/client-portal/login?returnTo=/request-website"
              className={`inline-flex items-center rounded-md px-3 py-1.5 text-xs ${OB_TOKENS.primaryBtn}`}
            >
              <LogIn className="w-3.5 h-3.5 mr-1" /> {t.actions.signInOrVerify}
            </Link>
          )}
        </div>
      )}

      {statusNotice && (
        <div className="rounded-xl border border-[#B7E1CE] dark:border-[#1E523E] bg-[#E8F5EF] dark:bg-[#133528] px-4 py-2 text-xs text-[#065943] dark:text-[#6EE7B7] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusNotice}</span>
        </div>
      )}

      {/* 3-Column Desktop Layout (Left Stepper + Center Form Card + Right Request Summary) */}
      <div className="grid gap-6 lg:grid-cols-[230px_1fr] xl:grid-cols-[230px_1fr_260px] items-start">
        {/* Left Vertical Progress Rail (Desktop) */}
        <aside className={`hidden lg:block ${OB_TOKENS.surface} p-4 space-y-3`}>
          <div className="flex items-center justify-between text-xs font-semibold">
            <span>{locale === "te" ? "దశలు" : "Your progress"}</span>
            <span className={OB_TOKENS.muted}>{step}/7</span>
          </div>
          <Progress value={progressPercent} className="h-1.5" />
          <ol className="space-y-1 pt-1">
            {t.steps.map((label, idx) => {
              const num = idx + 1;
              const active = step === num;
              const done = step > num || Boolean(submittedRequestId);
              return (
                <li key={num}>
                  <button
                    type="button"
                    onClick={() => num <= step && setStep(num)}
                    className={`w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                      active
                        ? OB_TOKENS.selectedRow
                        : done
                        ? "hover:bg-[#F5F7F5] dark:hover:bg-[#182B23]/50"
                        : `${OB_TOKENS.muted} opacity-80`
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full text-[11px] font-semibold flex items-center justify-center shrink-0 ${
                        active
                          ? "bg-[#087E59] text-white"
                          : done
                          ? "bg-[#E8F5EF] text-[#065943] dark:bg-[#182B23] dark:text-[#6EE7B7]"
                          : "border border-[#DFE8E1] dark:border-[#22352D]"
                      }`}
                    >
                      {done && !active ? <Check className="w-3.5 h-3.5" /> : num}
                    </span>
                    <span className="truncate font-medium">{label}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </aside>

        {/* Center Active Stage Card */}
        <Card className={`${OB_TOKENS.surface} shadow-none`}>
          <CardHeader className="pb-4 flex flex-row items-start justify-between gap-3">
            <div>
              <p className={`text-xs font-medium ${OB_TOKENS.muted}`}>
                {t.stepOf.replace("{step}", String(step))}
              </p>
              <CardTitle className="text-xl mt-0.5">{t.steps[step - 1]}</CardTitle>
              <CardDescription className="mt-1">{t.stepHelp[step - 1]}</CardDescription>
            </div>
            {draftId && <StatusBadge status="READY" label={t.labels.draftSaved} />}
          </CardHeader>
          <CardContent className="space-y-5">
          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="client_name">{t.labels.clientName} *</Label>
                  <Input id="client_name" className="h-10" value={stepData.client_name} onChange={(e) => updateStepField("client_name", e.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="authorized_representative">{t.labels.authorizedRep}</Label>
                  <Input id="authorized_representative" className="h-10" value={stepData.authorized_representative} onChange={(e) => updateStepField("authorized_representative", e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="email">{t.labels.email} *</Label>
                  <Input id="email" type="email" className="h-10" value={stepData.email} onChange={(e) => updateStepField("email", e.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="phone">{t.labels.phone} *</Label>
                  <Input id="phone" className="h-10" value={stepData.phone} onChange={(e) => updateStepField("phone", e.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="whatsapp">{t.labels.whatsapp}</Label>
                  <Input id="whatsapp" className="h-10" value={stepData.whatsapp} onChange={(e) => updateStepField("whatsapp", e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="location">{t.labels.location}</Label>
                  <Input id="location" className="h-10" value={stepData.location} onChange={(e) => updateStepField("location", e.target.value)} />
                </div>
              </div>
              <p className="text-xs text-muted-foreground rounded-md bg-muted/40 px-3 py-2">
                {t.warnings.guestDraftHint}
              </p>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="business_category">{t.labels.businessCategory} *</Label>
                <select
                  id="business_category"
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                  value={selectedCategoryId}
                  onChange={(e) => {
                    userEditedRef.current = true;
                    setSelectedCategoryId(e.target.value);
                    handleTypeChange("");
                  }}
                >
                  <option value="">{t.labels.selectCategory}</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {pickOnboardingText(c.name, locale)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="business_type">{t.labels.businessType} *</Label>
                <select
                  id="business_type"
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                  value={selectedTypeId}
                  onChange={(e) => handleTypeChange(e.target.value)}
                  disabled={!activeCategory}
                >
                  <option value="">{t.labels.selectBusinessType}</option>
                  {(activeCategory?.types || []).map((bt) => (
                    <option key={bt.id} value={bt.id}>
                      {pickOnboardingText(bt.name, locale)}
                    </option>
                  ))}
                </select>
              </div>
              {activeType?.requiresCustomDetails && (
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="other_business_details">{t.labels.otherBusinessDetails} *</Label>
                  <Input id="other_business_details" className="h-10" value={stepData.other_business_details} onChange={(e) => updateStepField("other_business_details", e.target.value)} />
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="business_name">{t.labels.businessName} *</Label>
                <Input id="business_name" className="h-10" value={stepData.business_name} onChange={(e) => updateStepField("business_name", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="years_in_business">{t.labels.yearsInBusiness}</Label>
                <Input id="years_in_business" className="h-10" value={stepData.years_in_business} onChange={(e) => updateStepField("years_in_business", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="service_area">{t.labels.serviceArea}</Label>
                <Input id="service_area" className="h-10" value={stepData.service_area} onChange={(e) => updateStepField("service_area", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="existing_links">{t.labels.existingLinks}</Label>
                <Input id="existing_links" className="h-10" value={stepData.existing_links} onChange={(e) => updateStepField("existing_links", e.target.value)} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="project_goals">{t.labels.projectGoals}</Label>
                <Textarea id="project_goals" rows={2} value={stepData.project_goals} onChange={(e) => updateStepField("project_goals", e.target.value)} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="target_audience">{t.labels.targetAudience}</Label>
                <Input id="target_audience" className="h-10" value={stepData.target_audience} onChange={(e) => updateStepField("target_audience", e.target.value)} />
              </div>
            </div>
          )}

          {/* STEP 3 — Dynamic Sectioned Questionnaire */}
          {step === 3 && (
            <div className="space-y-4">
              {questions.length === 0 ? (
                <div className="rounded-lg border border-dashed p-5 text-sm text-muted-foreground">
                  {t.labels.noPublishedQuestions}
                </div>
              ) : (
                (sections.length > 0 ? sections : [{ key: "__default", title: { en: t.steps[2], te: t.steps[2] }, order: 1 }]).map((sec) => {
                  const secQs = questions.filter(
                    (q) =>
                      evaluated.visibleQuestionKeys.includes(q.key) &&
                      (sections.length === 0 || q.sectionKey === sec.key)
                  );
                  if (secQs.length === 0) return null;
                  return (
                    <div key={sec.key} className="space-y-3">
                      <h3 className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                        {pickOnboardingText(sec.title, locale)}
                      </h3>
                      <div className="space-y-3">
                        {secQs.map((q) => {
                          const isReq = evaluated.requiredQuestionKeys.includes(q.key);
                          const currentArr = Array.isArray(answers[q.key]) ? (answers[q.key] as string[]) : [];
                          return (
                            <div key={q.key} className="space-y-2 rounded-lg border p-4">
                              <Label htmlFor={`q_${q.key}`} className="text-sm">
                                {pickOnboardingText(q.title, locale)}
                                {isReq ? " *" : ""}
                              </Label>
                              {q.inputType === "yes_no" ? (
                                <div className="flex gap-2">
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant={answers[q.key] === true ? "default" : "outline"}
                                    onClick={() => {
                                      userEditedRef.current = true;
                                      setAnswers({ ...answers, [q.key]: true });
                                    }}
                                  >
                                    {t.actions.yes}
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant={answers[q.key] === false ? "default" : "outline"}
                                    onClick={() => {
                                      userEditedRef.current = true;
                                      setAnswers({ ...answers, [q.key]: false });
                                    }}
                                  >
                                    {t.actions.no}
                                  </Button>
                                </div>
                              ) : (q.inputType === "checkbox" || q.inputType === "multi_select") && q.options ? (
                                <div className="grid gap-2 sm:grid-cols-2">
                                  {q.options.map((opt) => {
                                    const checked = currentArr.includes(opt.value);
                                    return (
                                      <label
                                        key={opt.value}
                                        className={`flex items-center gap-2 rounded-md border px-3 py-2 text-sm cursor-pointer ${
                                          checked ? "border-emerald-500 bg-emerald-500/10" : ""
                                        }`}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={() => {
                                            userEditedRef.current = true;
                                            const next = checked
                                              ? currentArr.filter((v) => v !== opt.value)
                                              : [...currentArr, opt.value];
                                            setAnswers({ ...answers, [q.key]: next });
                                          }}
                                        />
                                        <span>{pickOnboardingText(opt.label, locale)}</span>
                                      </label>
                                    );
                                  })}
                                </div>
                              ) : q.inputType === "single_select" && q.options ? (
                                <select
                                  id={`q_${q.key}`}
                                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                                  value={String(answers[q.key] || "")}
                                  onChange={(e) => {
                                    userEditedRef.current = true;
                                    setAnswers({ ...answers, [q.key]: e.target.value });
                                  }}
                                >
                                  <option value="">--</option>
                                  {q.options.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                      {pickOnboardingText(opt.label, locale)}
                                    </option>
                                  ))}
                                </select>
                              ) : q.inputType === "long_text" ? (
                                <Textarea
                                  id={`q_${q.key}`}
                                  rows={2}
                                  value={String(answers[q.key] || "")}
                                  onChange={(e) => {
                                    userEditedRef.current = true;
                                    setAnswers({ ...answers, [q.key]: e.target.value });
                                  }}
                                />
                              ) : (
                                <Input
                                  id={`q_${q.key}`}
                                  type={q.inputType === "integer" || q.inputType === "decimal" ? "number" : q.inputType === "date" ? "date" : q.inputType === "url" ? "url" : "text"}
                                  className="h-10"
                                  value={String(answers[q.key] || "")}
                                  onChange={(e) => {
                                    userEditedRef.current = true;
                                    setAnswers({ ...answers, [q.key]: e.target.value });
                                  }}
                                />
                              )}
                              {evaluated.fieldErrors[q.key] && (
                                <p className="text-xs text-destructive">{evaluated.fieldErrors[q.key]}</p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* STEP 4 — Real Selectable Feature Catalog (Zero Individual Prices) */}
          {step === 4 && (
            <div className="space-y-4">
              {evaluated.featureRecommendations.recommended.length +
                evaluated.featureRecommendations.defaultSelected.length +
                evaluated.featureRecommendations.required.length >
                0 && (
                <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3.5 text-sm flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-xs">{t.labels.recommendedFromAnswers}</p>
                    <p className="text-xs text-muted-foreground">
                      {[
                        ...evaluated.featureRecommendations.required,
                        ...evaluated.featureRecommendations.defaultSelected,
                        ...evaluated.featureRecommendations.recommended,
                      ].join(", ")}
                    </p>
                  </div>
                </div>
              )}

              {catalogFeatures.length === 0 ? (
                <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                  {t.labels.noPublishedCatalog}
                </div>
              ) : (
                <>
                  <div className="relative max-w-md">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      className="pl-9 h-10"
                      placeholder={t.labels.searchFeatures}
                      value={featureSearch}
                      onChange={(e) => setFeatureSearch(e.target.value)}
                    />
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {visibleFeatures.map((feat) => {
                      const sel = selectedFeatures.find((s) => s.featureKey === feat.key);
                      const isLocked =
                        feat.isRequired || evaluated.featureRecommendations.required.includes(feat.key);
                      const isRec =
                        feat.isRecommended ||
                        evaluated.featureRecommendations.recommended.includes(feat.key) ||
                        evaluated.featureRecommendations.defaultSelected.includes(feat.key);
                      return (
                        <div
                          key={feat.id}
                          className={`rounded-lg border p-3.5 space-y-2 transition-colors ${
                            sel ? "border-emerald-500 bg-emerald-500/5" : "hover:bg-muted/30"
                          }`}
                        >
                          <label className="flex items-start gap-2.5 cursor-pointer">
                            <input
                              type="checkbox"
                              className="mt-1"
                              checked={Boolean(sel)}
                              disabled={isLocked}
                              onChange={() => toggleFeature(feat)}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-medium text-sm">
                                  {pickOnboardingText(feat.name, locale)}
                                </span>
                                {isLocked && (
                                  <Badge variant="default" className="text-[10px]">
                                    {t.labels.requiredBadge}
                                  </Badge>
                                )}
                                {!isLocked && isRec && (
                                  <Badge variant="outline" className="text-[10px] border-emerald-500/40 text-emerald-700 dark:text-emerald-400">
                                    {t.labels.recommendedBadge}
                                  </Badge>
                                )}
                              </div>
                              {feat.description && (
                                <p className="text-xs text-muted-foreground mt-0.5">
                                  {pickOnboardingText(feat.description, locale)}
                                </p>
                              )}
                            </div>
                          </label>

                          {sel && feat.quantityConfig?.enabled && (
                            <div className="flex items-center gap-2 pl-6 text-xs">
                              <Label htmlFor={`qty_${feat.key}`}>Qty:</Label>
                              <Input
                                id={`qty_${feat.key}`}
                                type="number"
                                className="h-8 w-20 text-xs"
                                min={feat.quantityConfig.min}
                                max={feat.quantityConfig.max}
                                value={sel.quantity ?? feat.quantityConfig.defaultQty}
                                onChange={(e) => {
                                  const qty = Math.max(feat.quantityConfig.min, Number(e.target.value) || 1);
                                  setSelectedFeatures((prev) =>
                                    prev.map((s) => (s.featureKey === feat.key ? { ...s, quantity: qty } : s))
                                  );
                                }}
                              />
                            </div>
                          )}

                          {sel && feat.tiers && feat.tiers.length > 0 && (
                            <div className="pl-6">
                              <select
                                aria-label={`Tier for ${feat.name.en}`}
                                className="h-8 rounded border bg-background px-2 text-xs"
                                value={sel.tierKey || feat.tiers[0].key}
                                onChange={(e) =>
                                  setSelectedFeatures((prev) =>
                                    prev.map((s) => (s.featureKey === feat.key ? { ...s, tierKey: e.target.value } : s))
                                  )
                                }
                              >
                                {feat.tiers.map((tr) => (
                                  <option key={tr.key} value={tr.key}>
                                    {pickOnboardingText(tr.label, locale)}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              <div className="space-y-1.5 pt-2">
                <Label htmlFor="custom_features">{t.labels.customFeatures}</Label>
                <Textarea
                  id="custom_features"
                  rows={2}
                  value={stepData.custom_features || ""}
                  onChange={(e) => updateStepField("custom_features", e.target.value)}
                />
              </div>
            </div>
          )}

          {/* STEP 5 */}
          {step === 5 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="design_preference">{t.labels.designPreference}</Label>
                <Input id="design_preference" className="h-10" value={stepData.design_preference} onChange={(e) => updateStepField("design_preference", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="color_preference">{t.labels.colorPreference}</Label>
                <Input id="color_preference" className="h-10" value={stepData.color_preference} onChange={(e) => updateStepField("color_preference", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="has_logo">{t.labels.hasLogo}</Label>
                <select id="has_logo" className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={stepData.has_logo} onChange={(e) => updateStepField("has_logo", e.target.value)}>
                  <option value="Yes">Yes, I have a logo</option>
                  <option value="No">No, need basic text/logo guidance</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="website_languages">{t.labels.websiteLanguages}</Label>
                <Input id="website_languages" className="h-10" value={stepData.website_languages} onChange={(e) => updateStepField("website_languages", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="start_date">{t.labels.startDate}</Label>
                <Input id="start_date" type="date" className="h-10" value={stepData.start_date} onChange={(e) => updateStepField("start_date", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="expected_deadline">{t.labels.expectedDeadline}</Label>
                <Input id="expected_deadline" type="date" className="h-10" value={stepData.expected_deadline} onChange={(e) => updateStepField("expected_deadline", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="budget_range">{t.labels.budgetRange}</Label>
                <Input id="budget_range" className="h-10" value={stepData.budget_range} onChange={(e) => updateStepField("budget_range", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="domain_hosting_needs">{t.labels.domainHostingNeeds}</Label>
                <Input id="domain_hosting_needs" className="h-10" value={stepData.domain_hosting_needs} onChange={(e) => updateStepField("domain_hosting_needs", e.target.value)} />
              </div>
            </div>
          )}

          {/* STEP 6 — Server-Computed Category Quotation & Single Clear Primary Action */}
          {step === 6 && (
            <div className="space-y-4">
              <div className="rounded-lg border p-4 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    {t.labels.categorySummary}
                  </p>
                  {quoteLoading && <span className="text-xs text-muted-foreground">Calculating...</span>}
                </div>

                {quotePreview && !quotePreview.requiresCustomQuote && selectedFeatures.length > 0 ? (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      {Object.entries(quotePreview.categoryTotalsPaise || {}).map(([cat, totalPaise]) => (
                        <div key={cat} className="flex justify-between text-xs border-b pb-1">
                          <span className="text-muted-foreground capitalize">{cat.replace(/_/g, " ")}</span>
                          <span className="font-medium tabular-nums">
                            {formatINR(totalPaise)}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-3 pt-1">
                      <div className="rounded border p-2.5">
                        <p className="text-xs text-muted-foreground">{t.labels.developmentTotal}</p>
                        <p className="font-bold text-base tabular-nums">
                          {formatINR(quotePreview.finalDevelopmentTotalPaise)}
                        </p>
                      </div>
                      <div className="rounded border p-2.5">
                        <p className="text-xs text-muted-foreground">
                          {t.labels.advanceDue} ({quotePreview.advancePercentage}%)
                        </p>
                        <p className="font-bold text-base text-emerald-600 tabular-nums">
                          {formatINR(quotePreview.advanceDuePaise)}
                        </p>
                      </div>
                      <div className="rounded border p-2.5">
                        <p className="text-xs text-muted-foreground">{t.labels.remainingBalance}</p>
                        <p className="font-bold text-base tabular-nums">
                          {formatINR(quotePreview.remainingBalancePaise)}
                        </p>
                      </div>
                    </div>
                    {quotePreview.couponDiscountTotalPaise > 0 && (
                      <p className="text-xs text-emerald-700 dark:text-emerald-400">
                        {t.labels.couponDiscount}: −{formatINR(quotePreview.couponDiscountTotalPaise)}
                      </p>
                    )}
                    {quotePreview.recurringTotals.length > 0 && (
                      <div className="rounded bg-muted/40 p-2.5 text-xs space-y-1">
                        <p className="font-medium">{t.labels.recurringSeparate}</p>
                        {quotePreview.recurringTotals.map((r, i) => (
                          <p key={i} className="text-muted-foreground">
                            {r.billingGroup.replace(/_/g, " ")} ({r.period}): {formatINR(r.totalPaise)}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-md p-3">
                    {t.labels.customQuoteNotice}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <Input
                    className="max-w-xs h-10"
                    placeholder={t.labels.couponCode}
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!couponInput.trim() || quoteLoading}
                    onClick={() => fetchQuotePreview(couponInput.trim().toUpperCase())}
                  >
                    {t.labels.applyCoupon}
                  </Button>
                  {couponFeedback && <span className="text-xs text-muted-foreground">{couponFeedback}</span>}
                </div>
              </div>

              {!isAuthClient && (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3.5 text-xs flex flex-wrap items-center justify-between gap-2">
                  <span>{t.warnings.verifiedAccountRequired}</span>
                  <Link
                    href="/client-portal/login?returnTo=/request-website"
                    className="inline-flex items-center rounded-md bg-emerald-600 px-3 py-1.5 font-medium text-white hover:bg-emerald-700"
                  >
                    <LogIn className="w-3.5 h-3.5 mr-1" /> {t.actions.signInOrVerify}
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* STEP 7 — State-Driven Confirmation & Next Actions (Never a Dead End) */}
          {step === 7 && (
            <div className="space-y-4">
              {submittedRequestId ? (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>{t.labels.awaitingQuoteTitle}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{t.labels.awaitingQuoteBody}</p>
                  {submittedRequestCode && (
                    <p className="text-sm font-mono font-semibold">
                      {t.labels.requestReference}: {submittedRequestCode}
                    </p>
                  )}
                  <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded p-2.5">
                    {t.labels.paymentWithheldNotice}
                  </p>
                  <div className="pt-1 flex flex-wrap gap-2">
                    <Link
                      href="/client-portal/dashboard"
                      className="inline-flex items-center rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                    >
                      {t.actions.goToPortal} <ArrowRight className="w-4 h-4 ml-1.5" />
                    </Link>
                  </div>

                  <div className="rounded-lg border border-emerald-500/25 bg-white/95 dark:bg-[#131E1A]/95 p-3.5 sm:p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#172822] dark:text-[#F0F5F2]">
                        <QrCode className="w-4 h-4 text-[#087E59] dark:text-[#6EE7B7] shrink-0" />
                        <span>Scan to Pay / Deposit Activation</span>
                      </div>
                      <span className="inline-flex items-center rounded-full border border-[#B7E1CE] bg-[#E8F5EF] px-2.5 py-0.5 text-[11px] font-medium text-[#065943] dark:border-[#1E523E] dark:bg-[#133528] dark:text-[#6EE7B7]">
                        Secure UPI Payment
                      </span>
                    </div>

                    {paymentQrLoading ? (
                      <p className="text-xs text-muted-foreground">Loading payment QR...</p>
                    ) : paymentQr?.enabled && paymentQr.imageUrl ? (
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                        <div className="w-28 h-28 sm:w-32 sm:h-32 shrink-0 aspect-square rounded-lg border border-[#DFE8E1] dark:border-[#22352D] bg-white p-1.5 flex items-center justify-center overflow-hidden">
                          <img
                            src={paymentQr.imageUrl}
                            alt="UPI Payment QR Code"
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5 text-xs">
                          <p className="font-medium text-[#172822] dark:text-[#F0F5F2]">
                            Scan with GPay, PhonePe, Paytm, BHIM
                          </p>
                          <p className="text-muted-foreground break-all">
                            <span className="font-medium text-[#172822] dark:text-[#F0F5F2]">
                              UPI ID:
                            </span>{" "}
                            <span className="font-mono">{paymentQr.upiId || "—"}</span>
                          </p>
                          <p className="text-muted-foreground break-all">
                            <span className="font-medium text-[#172822] dark:text-[#F0F5F2]">
                              Reference:
                            </span>{" "}
                            <span className="font-mono font-semibold">
                              {paymentQr.referenceCode || submittedRequestCode || "—"}
                            </span>
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <span className="inline-flex items-center rounded border border-[#DFE8E1] dark:border-[#22352D] bg-[#F5F7F5] dark:bg-[#182B23] px-2 py-0.5 text-[10px] font-semibold">
                              UPI
                            </span>
                            <span className="inline-flex items-center rounded border border-[#DFE8E1] dark:border-[#22352D] bg-[#F5F7F5] dark:bg-[#182B23] px-2 py-0.5 text-[10px] font-semibold">
                              G Pay
                            </span>
                            <span className="inline-flex items-center rounded border border-[#DFE8E1] dark:border-[#22352D] bg-[#F5F7F5] dark:bg-[#182B23] px-2 py-0.5 text-[10px] font-semibold">
                              PhonePe
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-md border border-dashed border-[#DFE8E1] dark:border-[#22352D] bg-[#F5F7F5]/70 dark:bg-[#0E1613]/60 px-3 py-2.5 text-xs text-muted-foreground">
                        <p className="font-medium text-[#172822] dark:text-[#F0F5F2]">
                          Payment QR not configured
                        </p>
                        {paymentQr?.gatedByQuotation && (
                          <p className="mt-0.5">
                            Payment QR unlocks in your Client Portal after quotation acceptance.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-5 space-y-3">
                  <p className="font-semibold text-sm">{t.labels.notSubmittedTitle}</p>
                  <p className="text-xs text-muted-foreground">{t.labels.notSubmittedBody}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" size="sm" onClick={() => setStep(6)} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                      {t.actions.returnToReview}
                    </Button>
                    <Link
                      href="/client-portal/login?returnTo=/request-website"
                      className="inline-flex items-center rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-muted"
                    >
                      <LogIn className="w-3.5 h-3.5 mr-1" /> {t.actions.signInOrVerify}
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}
          {/* Inline Card Footer (matches P01 / P06 / V01 — zero overlap!) */}
          <div className={`pt-4 mt-2 border-t ${OB_TOKENS.divider} flex flex-wrap items-center justify-between gap-2`}>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={step === 1}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
              >
                <ArrowLeft className="w-4 h-4 mr-1" /> {t.actions.back}
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={handleReset} className={OB_TOKENS.muted}>
                <RotateCcw className="w-3.5 h-3.5 mr-1" /> {t.actions.reset}
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" disabled={saving} onClick={() => saveDraft()}>
                <Save className="w-4 h-4 mr-1" /> {saving ? t.actions.saving : t.actions.saveExit}
              </Button>
              {step < 6 && (
                <Button type="button" size="sm" disabled={saving} className={OB_TOKENS.primaryBtn} onClick={handleNext}>
                  {saving ? t.actions.saving : t.actions.continue} <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              )}
              {step === 6 && (
                <Button
                  type="button"
                  size="sm"
                  disabled={submitting}
                  className={OB_TOKENS.primaryBtn}
                  onClick={handleSubmitRequirements}
                >
                  {submitting ? t.actions.submitting : t.actions.submitRequest}
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              )}
              {step === 7 && submittedRequestId && (
                <Link
                  href="/client-portal/dashboard"
                  className={`inline-flex items-center rounded-md px-3.5 py-2 text-xs ${OB_TOKENS.primaryBtn}`}
                >
                  {t.actions.goToPortal} <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </Link>
              )}
            </div>
          </div>
          </CardContent>
        </Card>

        {/* Right Contextual Summary Rail (matches P01 / P06 / V03) */}
        <aside className="space-y-4">
          <div className={`${OB_TOKENS.surface} p-4 space-y-3`}>
            <h2 className="font-semibold text-sm">
              {locale === "te" ? "మీ అభ్యర్థన" : "Your request"}
            </h2>
            <div className="flex items-start justify-between gap-2 text-xs">
              <div className="min-w-0">
                <p className="font-semibold truncate">
                  {stepData.business_name || stepData.client_name || (locale === "te" ? "కొత్త ప్రాజెక్ట్" : "New project")}
                </p>
                <p className={`truncate ${OB_TOKENS.muted}`}>
                  {activeType ? pickOnboardingText(activeType.name, locale) : (locale === "te" ? "వ్యాపార రకం ఎంచుకోండి" : "Select business type")}
                </p>
              </div>
              <StatusBadge status={submittedRequestId ? "SUBMITTED" : "DRAFT"} />
            </div>
            <div className={`border-t ${OB_TOKENS.divider} pt-2.5 flex items-center justify-between text-xs`}>
              <span className={OB_TOKENS.muted}>
                {lastSavedAt ? `${t.labels.draftSaved} (${lastSavedAt})` : `${selectedFeatures.length} features selected`}
              </span>
            </div>
            <p className={`text-[11px] leading-relaxed ${OB_TOKENS.muted}`}>
              {locale === "te"
                ? "కొటేషన్ పొందడానికి వివరాలను పూర్తి చేయండి. వ్యక్తిగత ఫీచర్ ధరలకు అడ్మిన్ అనుమతి అవసరం."
                : "Complete your requirements to receive a quotation. Individual feature prices require admin approval."}
            </p>
          </div>

          <div className={`${OB_TOKENS.surface} p-4 space-y-2.5`}>
            <h2 className="font-semibold text-sm">
              {locale === "te" ? "సహాయం కావాలా?" : "Need help?"}
            </h2>
            <p className={`text-xs leading-relaxed ${OB_TOKENS.muted}`}>
              {locale === "te"
                ? "మీ వెబ్‌సైట్ అభ్యర్థన గురించి సందేహాలు ఉన్నాయా?"
                : "Have questions about your website scope or request?"}
            </p>
            <a
              href="https://wa.me/918332924488?text=Hi%20Bhargava%2C%20I%20have%20a%20question%20about%20my%20website%20request"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center rounded-md border border-[#DFE8E1] dark:border-[#22352D] px-3 py-1.5 text-xs font-medium hover:bg-[#E8F5EF]/50 dark:hover:bg-[#182B23]"
            >
              <MessageSquare className="w-3.5 h-3.5 mr-1.5 text-[#087E59] dark:text-[#6EE7B7]" />
              {locale === "te" ? "BTS ను సంప్రదించండి" : "Contact BTS"}
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}
