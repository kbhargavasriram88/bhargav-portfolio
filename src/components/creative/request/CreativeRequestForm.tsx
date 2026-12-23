"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Film,
  Loader2,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useCreativeLanguage } from "@/components/creative/CreativeLanguageProvider";
import { CreativeCard, CreativeContainer, CreativeSectionHeading } from "@/components/creative/CreativeUI";
import { CREATIVE_REQUEST_I18N } from "@/lib/i18n/creative/request";
import {
  CREATIVE_REQUEST_SERVICES,
  type CreativeRequestServiceId,
} from "@/lib/creative/request-validation";
import { submitCreativeRequest } from "@/actions/creative-requests";
import { ServiceConditionalFields, type ServiceReqMap } from "./ServiceConditionalFields";

function createToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function CreativeRequestForm({
  initialService,
}: {
  initialService?: CreativeRequestServiceId;
}) {
  const { lang } = useCreativeLanguage();
  const dict = CREATIVE_REQUEST_I18N[lang] ?? CREATIVE_REQUEST_I18N.en;

  const [step, setStep] = useState<number>(1);
  const [formStartedAt] = useState<number>(() => Date.now());
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => createToken());
  const [honeypot, setHoneypot] = useState("");

  // Step 1
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [channelName, setChannelName] = useState("");
  const [preferredContactMethod, setPreferredContactMethod] = useState<
    "email" | "phone" | "whatsapp" | "any"
  >("email");

  // Step 2
  const [primaryService, setPrimaryService] = useState<CreativeRequestServiceId>(
    initialService || "short-form"
  );
  const [additionalServices, setAdditionalServices] = useState<CreativeRequestServiceId[]>([]);

  // Step 3
  const [projectTitle, setProjectTitle] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [contentPlatform, setContentPlatform] = useState("");
  const [editingStyle, setEditingStyle] = useState("");
  const [creativeObjectives, setCreativeObjectives] = useState("");
  const [additionalRequirements, setAdditionalRequirements] = useState("");
  const [serviceRequirements, setServiceRequirements] = useState<ServiceReqMap>({});

  // Step 4
  const [referenceVideoLinks, setReferenceVideoLinks] = useState<string[]>([""]);
  const [referenceDesignLinks, setReferenceDesignLinks] = useState<string[]>([""]);
  const [hasScript, setHasScript] = useState<"yes" | "no" | "in-progress">("no");
  const [hasRawFootage, setHasRawFootage] = useState<"yes" | "no" | "upcoming">("yes");
  const [hasLogo, setHasLogo] = useState<"yes" | "no">("no");
  const [hasBrandGuidelines, setHasBrandGuidelines] = useState<"yes" | "no">("no");
  const [hasExistingThumbnail, setHasExistingThumbnail] = useState<"yes" | "no">("no");
  const [assetNotes, setAssetNotes] = useState("");

  // Step 5
  const [budgetUndecided, setBudgetUndecided] = useState(true);
  const [estimatedBudget, setEstimatedBudget] = useState<string>("");
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [flexibleDeadline, setFlexibleDeadline] = useState(true);
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState("");
  const [priority, setPriority] = useState<"standard" | "priority" | "urgent">("standard");
  const [projectFrequency, setProjectFrequency] = useState<"one-time" | "recurring">("one-time");
  const [commercialNotes, setCommercialNotes] = useState("");

  // Step 6
  const [submissionAcknowledged, setSubmissionAcknowledged] = useState(false);

  // Submission & validation state
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<{
    referenceId: string;
    primaryService: CreativeRequestServiceId;
    emailSent: boolean;
  } | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  const stepHeadingRef = useRef<HTMLHeadingElement | null>(null);

  const inputClass =
    "w-full rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3.5 py-2.5 text-sm text-[var(--cm-text)] placeholder:text-[var(--cm-text-secondary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cm-focus-ring)]";

  const focusField = (id: string) => {
    setTimeout(() => {
      document.getElementById(id)?.focus();
    }, 0);
  };

  const validateCurrentStep = (targetStep: number): boolean => {
    const errs: Record<string, string> = {};

    if (targetStep === 1) {
      if (fullName.trim().length < 2) errs.fullName = dict.errors.minName;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errs.email = dict.errors.invalidEmail;
      if (phone.trim() && !/^[+]?[(]?[0-9]{1,4}[)]?[-\s./0-9]{6,20}$/.test(phone.trim())) {
        errs.phone = dict.errors.invalidPhone;
      }
    }

    if (targetStep === 3) {
      if (projectTitle.trim().length < 3) errs.projectTitle = dict.errors.minTitle;
      if (projectDescription.trim().length < 15) {
        errs.projectDescription = dict.errors.minDescription;
      }
    }

    if (targetStep === 4) {
      const allLinks = [...referenceVideoLinks, ...referenceDesignLinks]
        .map((l) => l.trim())
        .filter(Boolean);
      for (const link of allLinks) {
        try {
          const u = new URL(link);
          if (u.protocol !== "https:") {
            errs.referenceLinks = dict.errors.invalidUrl;
            break;
          }
        } catch {
          errs.referenceLinks = dict.errors.invalidUrl;
          break;
        }
      }
    }

    if (targetStep === 5 && !flexibleDeadline && expectedDeliveryDate) {
      const todayUtc = new Date().toISOString().slice(0, 10);
      if (expectedDeliveryDate < todayUtc) {
        errs.expectedDeliveryDate = dict.errors.pastDate;
      }
    }

    if (targetStep === 6 && !submissionAcknowledged) {
      errs.submissionAcknowledged = dict.errors.acknowledgeRequired;
    }

    setFieldErrors(errs);
    const firstKey = Object.keys(errs)[0];
    if (firstKey) {
      focusField(`req-${firstKey}`);
      return false;
    }
    return true;
  };

  const goToStep = (next: number) => {
    setSubmitError(null);
    if (next > step && !validateCurrentStep(step)) {
      return;
    }
    setStep(next);
    setTimeout(() => stepHeadingRef.current?.focus(), 0);
  };

  const handlePrimaryServiceChange = (nextService: CreativeRequestServiceId) => {
    setPrimaryService(nextService);
    setAdditionalServices((prev) => prev.filter((s) => s !== nextService));
    setServiceRequirements({});
  };

  const toggleAdditionalService = (svc: CreativeRequestServiceId) => {
    if (svc === primaryService) return;
    setAdditionalServices((prev) =>
      prev.includes(svc) ? prev.filter((item) => item !== svc) : [...prev, svc]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validateCurrentStep(6)) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const payload = {
        idempotencyKey,
        preferredLanguage: lang,
        honeypot,
        formStartedAt,
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        businessName: businessName.trim(),
        channelName: channelName.trim(),
        preferredContactMethod,
        primaryService,
        additionalServices,
        projectTitle: projectTitle.trim(),
        projectDescription: projectDescription.trim(),
        targetAudience: targetAudience.trim(),
        contentPlatform: contentPlatform.trim(),
        editingStyle: editingStyle.trim(),
        creativeObjectives: creativeObjectives.trim(),
        additionalRequirements: additionalRequirements.trim(),
        serviceRequirements,
        referenceVideoLinks: referenceVideoLinks.map((l) => l.trim()).filter(Boolean),
        referenceDesignLinks: referenceDesignLinks.map((l) => l.trim()).filter(Boolean),
        hasScript,
        hasRawFootage,
        hasLogo,
        hasBrandGuidelines,
        hasExistingThumbnail,
        assetNotes: assetNotes.trim(),
        budgetUndecided,
        estimatedBudget:
          !budgetUndecided && estimatedBudget.trim() !== ""
            ? Number(estimatedBudget)
            : null,
        currency,
        flexibleDeadline,
        expectedDeliveryDate: flexibleDeadline ? "" : expectedDeliveryDate,
        priority,
        projectFrequency,
        commercialNotes: commercialNotes.trim(),
        submissionAcknowledged: true as const,
      };

      const res = await submitCreativeRequest(payload);
      if (!res.success || !res.referenceId) {
        if (res.fieldErrors) {
          setFieldErrors(res.fieldErrors);
        }
        setSubmitError(res.error || dict.errors.fixHighlighted);
        if (res.errorCode === "DUPLICATE_CONFLICT") {
          setIdempotencyKey(createToken());
        }
        return;
      }

      setSubmittedResult({
        referenceId: res.referenceId,
        primaryService: (res.primaryService as CreativeRequestServiceId) || primaryService,
        emailSent: Boolean(res.emailSent),
      });
    } catch {
      setSubmitError("Unable to submit your request right now. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const stepLabel = useMemo(
    () =>
      dict.stepOf
        .replace("{current}", String(step))
        .replace("{total}", String(dict.steps.length)),
    [dict.stepOf, dict.steps.length, step]
  );

  if (submittedResult) {
    return (
      <section className="py-12 sm:py-16">
        <CreativeContainer className="max-w-2xl">
          <CreativeCard className="p-6 sm:p-10 text-center space-y-6">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--cm-accent-cyan)]/15 border border-[var(--cm-accent-cyan)]/40 text-[var(--cm-accent-cyan)]">
              <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <h1 className="cm-heading text-2xl sm:text-3xl font-medium text-[var(--cm-text)]">
                {dict.success.title}
              </h1>
              <p className="text-sm sm:text-base text-[var(--cm-text-secondary)] leading-relaxed">
                {dict.success.message}
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] p-5 text-left space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase text-[var(--cm-text-secondary)]">
                    {dict.success.referenceLabel}
                  </p>
                  <p className="text-xl font-mono font-medium text-[var(--cm-accent-cyan)]">
                    {submittedResult.referenceId}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(submittedResult.referenceId);
                    setCopiedRef(true);
                    setTimeout(() => setCopiedRef(false), 2000);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--cm-text)] hover:border-[var(--cm-accent-cyan)] cursor-pointer"
                >
                  {copiedRef ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedRef ? dict.buttons.copied : dict.buttons.copyReference}</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--cm-border)] text-xs">
                <div>
                  <span className="text-[var(--cm-text-secondary)]">{dict.success.serviceLabel}: </span>
                  <strong className="text-[var(--cm-text)]">
                    {dict.serviceLabels[submittedResult.primaryService]}
                  </strong>
                </div>
                <div>
                  <span className="text-[var(--cm-text-secondary)]">{dict.success.statusLabel}: </span>
                  <strong className="text-[var(--cm-accent-cyan)]">{dict.success.statusValue}</strong>
                </div>
              </div>
            </div>

            <p className="text-xs text-[var(--cm-text-secondary)]">
              {submittedResult.emailSent
                ? dict.success.emailSentNote
                : dict.success.emailSkippedNote}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/video-editor"
                className="inline-flex items-center gap-2 rounded-full bg-[var(--cm-accent-cyan)] px-5 py-2.5 text-sm font-bold text-[var(--cm-accent-cyan-foreground)]"
              >
                {dict.buttons.backToPortfolio}
              </Link>
              <Link
                href="/video-editor/work"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--cm-text)] hover:border-[var(--cm-accent-cyan)]"
              >
                <Film className="h-4 w-4 text-[var(--cm-accent-cyan)]" aria-hidden="true" />
                {dict.buttons.exploreWork}
              </Link>
            </div>
          </CreativeCard>
        </CreativeContainer>
      </section>
    );
  }

  return (
    <section className="py-10 sm:py-14">
      <CreativeContainer className="max-w-4xl space-y-8">
        <CreativeSectionHeading
          badge={dict.badge}
          title={dict.pageTitle}
          subtitle={dict.pageSubtitle}
        />

        {/* Progress Stepper */}
        <nav aria-label="Request form progress" className="space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-[var(--cm-accent-cyan)] sm:hidden">
            <span>{stepLabel}</span>
            <span>{dict.steps[step - 1]}</span>
          </div>
          <ol className="grid grid-cols-6 gap-2">
            {dict.steps.map((label, idx) => {
              const num = idx + 1;
              const isCurrent = num === step;
              const isDone = num < step;
              return (
                <li key={label} className="space-y-1.5">
                  <button
                    type="button"
                    disabled={num > step}
                    onClick={() => num < step && goToStep(num)}
                    aria-current={isCurrent ? "step" : undefined}
                    className={`w-full h-2 rounded-full transition-colors ${
                      isCurrent
                        ? "bg-[var(--cm-accent-cyan)]"
                        : isDone
                        ? "bg-[var(--cm-accent-cyan)] cursor-pointer"
                        : "bg-[var(--cm-border)] cursor-not-allowed"
                    }`}
                    title={label}
                  />
                  <span
                    className={`hidden sm:block text-[11px] font-semibold truncate ${
                      isCurrent
                        ? "text-[var(--cm-accent-cyan)]"
                        : isDone
                        ? "text-[var(--cm-text)]"
                        : "text-[var(--cm-text-secondary)]"
                    }`}
                  >
                    {num}. {label}
                  </span>
                </li>
              );
            })}
          </ol>
        </nav>

        <form onSubmit={handleSubmit} noValidate>
          {/* Honeypot */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="website_url_hp">Leave blank</label>
            <input
              id="website_url_hp"
              name="website_url_hp"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          <CreativeCard className="p-6 sm:p-8 space-y-6">
            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-600 dark:text-rose-300"
              >
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}

            {/* STEP 1 */}
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <h2 ref={stepHeadingRef} tabIndex={-1} className="cm-heading text-xl font-bold text-[var(--cm-text)]">
                    {dict.step1.title}
                  </h2>
                  <p className="text-sm text-[var(--cm-text-secondary)] mt-1">{dict.step1.subtitle}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="req-fullName" className="block text-xs font-semibold text-[var(--cm-text)]">
                      {dict.step1.fullName}
                    </label>
                    <input
                      id="req-fullName"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      aria-invalid={Boolean(fieldErrors.fullName)}
                      className={inputClass}
                    />
                    {fieldErrors.fullName && (
                      <p className="text-xs text-rose-500">{fieldErrors.fullName}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="req-email" className="block text-xs font-semibold text-[var(--cm-text)]">
                      {dict.step1.email}
                    </label>
                    <input
                      id="req-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      aria-invalid={Boolean(fieldErrors.email)}
                      className={inputClass}
                    />
                    {fieldErrors.email && (
                      <p className="text-xs text-rose-500">{fieldErrors.email}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="req-phone" className="block text-xs font-semibold text-[var(--cm-text)]">
                      {dict.step1.phone}
                    </label>
                    <input
                      id="req-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      aria-invalid={Boolean(fieldErrors.phone)}
                      className={inputClass}
                    />
                    {fieldErrors.phone && (
                      <p className="text-xs text-rose-500">{fieldErrors.phone}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="req-preferredContact" className="block text-xs font-semibold text-[var(--cm-text)]">
                      {dict.step1.preferredContactMethod}
                    </label>
                    <select
                      id="req-preferredContact"
                      value={preferredContactMethod}
                      onChange={(e) =>
                        setPreferredContactMethod(
                          e.target.value as "email" | "phone" | "whatsapp" | "any"
                        )
                      }
                      className={inputClass}
                    >
                      {(["email", "phone", "whatsapp", "any"] as const).map((opt) => (
                        <option key={opt} value={opt}>
                          {dict.step1.contactOptions[opt]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="req-businessName" className="block text-xs font-semibold text-[var(--cm-text)]">
                      {dict.step1.businessName}
                    </label>
                    <input
                      id="req-businessName"
                      type="text"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="req-channelName" className="block text-xs font-semibold text-[var(--cm-text)]">
                      {dict.step1.channelName}
                    </label>
                    <input
                      id="req-channelName"
                      type="text"
                      value={channelName}
                      onChange={(e) => setChannelName(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2 */}
            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h2 ref={stepHeadingRef} tabIndex={-1} className="cm-heading text-xl font-bold text-[var(--cm-text)]">
                    {dict.step2.title}
                  </h2>
                  <p className="text-sm text-[var(--cm-text-secondary)] mt-1">{dict.step2.subtitle}</p>
                </div>

                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--cm-accent-cyan)]">
                    {dict.step2.primaryService}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {CREATIVE_REQUEST_SERVICES.map((svc) => {
                      const active = primaryService === svc;
                      return (
                        <button
                          key={svc}
                          type="button"
                          onClick={() => handlePrimaryServiceChange(svc)}
                          aria-pressed={active}
                          className={`rounded-xl border p-3.5 text-left text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cm-focus-ring)] ${
                            active
                              ? "border-[var(--cm-accent-cyan)] bg-[var(--cm-hover-bg)] text-[var(--cm-accent-cyan)]"
                              : "border-[var(--cm-border)] bg-[var(--cm-surface)] text-[var(--cm-text)] hover:border-[var(--cm-accent-cyan)]/50"
                          }`}
                        >
                          {dict.serviceLabels[svc]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-[var(--cm-border)]">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--cm-text-secondary)]">
                    {dict.step2.additionalServices}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {CREATIVE_REQUEST_SERVICES.filter((s) => s !== primaryService).map((svc) => {
                      const selected = additionalServices.includes(svc);
                      return (
                        <button
                          key={svc}
                          type="button"
                          onClick={() => toggleAdditionalService(svc)}
                          aria-pressed={selected}
                          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            selected
                              ? "bg-[var(--cm-accent-cyan)] text-white"
                              : "border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] text-[var(--cm-text-secondary)]"
                          }`}
                        >
                          {dict.serviceLabels[svc]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3 */}
            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <h2 ref={stepHeadingRef} tabIndex={-1} className="cm-heading text-xl font-bold text-[var(--cm-text)]">
                    {dict.step3.title}
                  </h2>
                  <p className="text-sm text-[var(--cm-text-secondary)] mt-1">{dict.step3.subtitle}</p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="req-projectTitle" className="block text-xs font-semibold text-[var(--cm-text)]">
                      {dict.step3.projectTitle}
                    </label>
                    <input
                      id="req-projectTitle"
                      type="text"
                      required
                      value={projectTitle}
                      onChange={(e) => setProjectTitle(e.target.value)}
                      aria-invalid={Boolean(fieldErrors.projectTitle)}
                      className={inputClass}
                    />
                    {fieldErrors.projectTitle && (
                      <p className="text-xs text-rose-500">{fieldErrors.projectTitle}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="req-projectDescription" className="block text-xs font-semibold text-[var(--cm-text)]">
                      {dict.step3.projectDescription}
                    </label>
                    <textarea
                      id="req-projectDescription"
                      rows={4}
                      required
                      value={projectDescription}
                      onChange={(e) => setProjectDescription(e.target.value)}
                      aria-invalid={Boolean(fieldErrors.projectDescription)}
                      className={inputClass}
                    />
                    {fieldErrors.projectDescription && (
                      <p className="text-xs text-rose-500">{fieldErrors.projectDescription}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="req-targetAudience" className="block text-xs font-semibold text-[var(--cm-text)]">
                        {dict.step3.targetAudience}
                      </label>
                      <input
                        id="req-targetAudience"
                        type="text"
                        value={targetAudience}
                        onChange={(e) => setTargetAudience(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="req-contentPlatform" className="block text-xs font-semibold text-[var(--cm-text)]">
                        {dict.step3.contentPlatform}
                      </label>
                      <input
                        id="req-contentPlatform"
                        type="text"
                        value={contentPlatform}
                        onChange={(e) => setContentPlatform(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="req-editingStyle" className="block text-xs font-semibold text-[var(--cm-text)]">
                        {dict.step3.editingStyle}
                      </label>
                      <input
                        id="req-editingStyle"
                        type="text"
                        value={editingStyle}
                        onChange={(e) => setEditingStyle(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="req-creativeObjectives" className="block text-xs font-semibold text-[var(--cm-text)]">
                        {dict.step3.creativeObjectives}
                      </label>
                      <input
                        id="req-creativeObjectives"
                        type="text"
                        value={creativeObjectives}
                        onChange={(e) => setCreativeObjectives(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="req-additionalRequirements" className="block text-xs font-semibold text-[var(--cm-text)]">
                      {dict.step3.additionalRequirements}
                    </label>
                    <textarea
                      id="req-additionalRequirements"
                      rows={2}
                      value={additionalRequirements}
                      onChange={(e) => setAdditionalRequirements(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>

                <ServiceConditionalFields
                  primaryService={primaryService}
                  values={serviceRequirements}
                  onChange={(k, v) =>
                    setServiceRequirements((prev) => ({ ...prev, [k]: v }))
                  }
                  dict={dict}
                />
              </div>
            )}

            {/* STEP 4 */}
            {step === 4 && (
              <div className="space-y-5">
                <div>
                  <h2 ref={stepHeadingRef} tabIndex={-1} className="cm-heading text-xl font-bold text-[var(--cm-text)]">
                    {dict.step4.title}
                  </h2>
                  <p className="text-sm text-[var(--cm-text-secondary)] mt-1">{dict.step4.subtitle}</p>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] p-4 text-xs sm:text-sm text-[var(--cm-text-secondary)]">
                  <ShieldCheck className="h-5 w-5 shrink-0 text-[var(--cm-accent-cyan)] mt-0.5" aria-hidden="true" />
                  <span>{dict.step4.securityNote}</span>
                </div>

                {/* Reference Video Links */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[var(--cm-text)]">
                    {dict.step4.referenceVideoLinks}
                  </label>
                  {referenceVideoLinks.map((link, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        id={idx === 0 ? "req-referenceLinks" : undefined}
                        type="url"
                        placeholder={dict.step4.linkPlaceholder}
                        value={link}
                        onChange={(e) => {
                          const copy = [...referenceVideoLinks];
                          copy[idx] = e.target.value;
                          setReferenceVideoLinks(copy);
                        }}
                        className={inputClass}
                      />
                      {referenceVideoLinks.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setReferenceVideoLinks((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={dict.buttons.remove}
                          className="rounded-xl border border-[var(--cm-border)] p-2.5 text-[var(--cm-text-secondary)] hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ))}
                  {referenceVideoLinks.length < 10 && (
                    <button
                      type="button"
                      onClick={() => setReferenceVideoLinks((prev) => [...prev, ""])}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--cm-accent-cyan)] hover:underline cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      {dict.buttons.addLink}
                    </button>
                  )}
                </div>

                {/* Reference Design Links */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[var(--cm-text)]">
                    {dict.step4.referenceDesignLinks}
                  </label>
                  {referenceDesignLinks.map((link, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="url"
                        placeholder={dict.step4.linkPlaceholder}
                        value={link}
                        onChange={(e) => {
                          const copy = [...referenceDesignLinks];
                          copy[idx] = e.target.value;
                          setReferenceDesignLinks(copy);
                        }}
                        className={inputClass}
                      />
                      {referenceDesignLinks.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setReferenceDesignLinks((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={dict.buttons.remove}
                          className="rounded-xl border border-[var(--cm-border)] p-2.5 text-[var(--cm-text-secondary)] hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ))}
                  {referenceDesignLinks.length < 10 && (
                    <button
                      type="button"
                      onClick={() => setReferenceDesignLinks((prev) => [...prev, ""])}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--cm-accent-cyan)] hover:underline cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      {dict.buttons.addLink}
                    </button>
                  )}
                  {fieldErrors.referenceLinks && (
                    <p className="text-xs text-rose-500">{fieldErrors.referenceLinks}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                  <div className="space-y-1.5">
                    <label htmlFor="req-hasScript" className="block text-xs font-semibold text-[var(--cm-text)]">
                      {dict.step4.hasScript}
                    </label>
                    <select
                      id="req-hasScript"
                      value={hasScript}
                      onChange={(e) => setHasScript(e.target.value as "yes" | "no" | "in-progress")}
                      className={inputClass}
                    >
                      <option value="yes">{dict.step4.yes}</option>
                      <option value="no">{dict.step4.no}</option>
                      <option value="in-progress">{dict.step4.inProgress}</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="req-hasRawFootage" className="block text-xs font-semibold text-[var(--cm-text)]">
                      {dict.step4.hasRawFootage}
                    </label>
                    <select
                      id="req-hasRawFootage"
                      value={hasRawFootage}
                      onChange={(e) => setHasRawFootage(e.target.value as "yes" | "no" | "upcoming")}
                      className={inputClass}
                    >
                      <option value="yes">{dict.step4.yes}</option>
                      <option value="no">{dict.step4.no}</option>
                      <option value="upcoming">{dict.step4.upcoming}</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="req-hasLogo" className="block text-xs font-semibold text-[var(--cm-text)]">
                      {dict.step4.hasLogo}
                    </label>
                    <select
                      id="req-hasLogo"
                      value={hasLogo}
                      onChange={(e) => setHasLogo(e.target.value as "yes" | "no")}
                      className={inputClass}
                    >
                      <option value="yes">{dict.step4.yes}</option>
                      <option value="no">{dict.step4.no}</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="req-hasBrand" className="block text-xs font-semibold text-[var(--cm-text)]">
                      {dict.step4.hasBrandGuidelines}
                    </label>
                    <select
                      id="req-hasBrand"
                      value={hasBrandGuidelines}
                      onChange={(e) => setHasBrandGuidelines(e.target.value as "yes" | "no")}
                      className={inputClass}
                    >
                      <option value="yes">{dict.step4.yes}</option>
                      <option value="no">{dict.step4.no}</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="req-hasThumb" className="block text-xs font-semibold text-[var(--cm-text)]">
                      {dict.step4.hasExistingThumbnail}
                    </label>
                    <select
                      id="req-hasThumb"
                      value={hasExistingThumbnail}
                      onChange={(e) => setHasExistingThumbnail(e.target.value as "yes" | "no")}
                      className={inputClass}
                    >
                      <option value="yes">{dict.step4.yes}</option>
                      <option value="no">{dict.step4.no}</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="req-assetNotes" className="block text-xs font-semibold text-[var(--cm-text)]">
                    {dict.step4.assetNotes}
                  </label>
                  <textarea
                    id="req-assetNotes"
                    rows={2}
                    value={assetNotes}
                    onChange={(e) => setAssetNotes(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            )}

            {/* STEP 5 */}
            {step === 5 && (
              <div className="space-y-5">
                <div>
                  <h2 ref={stepHeadingRef} tabIndex={-1} className="cm-heading text-xl font-bold text-[var(--cm-text)]">
                    {dict.step5.title}
                  </h2>
                  <p className="text-sm text-[var(--cm-text-secondary)] mt-1">{dict.step5.subtitle}</p>
                </div>

                <p className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] px-4 py-3 text-xs text-[var(--cm-text-secondary)]">
                  {dict.step5.budgetDisclaimer}
                </p>

                <label className="flex items-center gap-2.5 text-sm font-medium text-[var(--cm-text)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={budgetUndecided}
                    onChange={(e) => setBudgetUndecided(e.target.checked)}
                    className="h-4 w-4 accent-[#22D3EE]"
                  />
                  <span>{dict.step5.budgetUndecided}</span>
                </label>

                {!budgetUndecided && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="req-estimatedBudget" className="block text-xs font-semibold text-[var(--cm-text)]">
                        {dict.step5.estimatedBudget}
                      </label>
                      <input
                        id="req-estimatedBudget"
                        type="number"
                        min={0}
                        value={estimatedBudget}
                        onChange={(e) => setEstimatedBudget(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="req-currency" className="block text-xs font-semibold text-[var(--cm-text)]">
                        {dict.step5.currency}
                      </label>
                      <select
                        id="req-currency"
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value as "INR" | "USD")}
                        className={inputClass}
                      >
                        <option value="INR">INR (₹)</option>
                        <option value="USD">USD ($)</option>
                      </select>
                    </div>
                  </div>
                )}

                <label className="flex items-center gap-2.5 text-sm font-medium text-[var(--cm-text)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={flexibleDeadline}
                    onChange={(e) => setFlexibleDeadline(e.target.checked)}
                    className="h-4 w-4 accent-[#22D3EE]"
                  />
                  <span>{dict.step5.flexibleDeadline}</span>
                </label>

                {!flexibleDeadline && (
                  <div className="space-y-1.5 max-w-xs">
                    <label htmlFor="req-expectedDeliveryDate" className="block text-xs font-semibold text-[var(--cm-text)]">
                      {dict.step5.expectedDeliveryDate}
                    </label>
                    <input
                      id="req-expectedDeliveryDate"
                      type="date"
                      value={expectedDeliveryDate}
                      onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                      className={inputClass}
                    />
                    {fieldErrors.expectedDeliveryDate && (
                      <p className="text-xs text-rose-500">{fieldErrors.expectedDeliveryDate}</p>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="req-priority" className="block text-xs font-semibold text-[var(--cm-text)]">
                      {dict.step5.priority}
                    </label>
                    <select
                      id="req-priority"
                      value={priority}
                      onChange={(e) =>
                        setPriority(e.target.value as "standard" | "priority" | "urgent")
                      }
                      className={inputClass}
                    >
                      {(["standard", "priority", "urgent"] as const).map((p) => (
                        <option key={p} value={p}>
                          {dict.step5.priorityOptions[p]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="req-frequency" className="block text-xs font-semibold text-[var(--cm-text)]">
                      {dict.step5.projectFrequency}
                    </label>
                    <select
                      id="req-frequency"
                      value={projectFrequency}
                      onChange={(e) =>
                        setProjectFrequency(e.target.value as "one-time" | "recurring")
                      }
                      className={inputClass}
                    >
                      {(["one-time", "recurring"] as const).map((f) => (
                        <option key={f} value={f}>
                          {dict.step5.frequencyOptions[f]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="req-commercialNotes" className="block text-xs font-semibold text-[var(--cm-text)]">
                    {dict.step5.commercialNotes}
                  </label>
                  <textarea
                    id="req-commercialNotes"
                    rows={2}
                    value={commercialNotes}
                    onChange={(e) => setCommercialNotes(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            )}

            {/* STEP 6 */}
            {step === 6 && (
              <div className="space-y-6">
                <div>
                  <h2 ref={stepHeadingRef} tabIndex={-1} className="cm-heading text-xl font-bold text-[var(--cm-text)]">
                    {dict.step6.title}
                  </h2>
                  <p className="text-sm text-[var(--cm-text-secondary)] mt-1">{dict.step6.subtitle}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <strong className="text-[var(--cm-accent-cyan)]">{dict.step6.sections.client}</strong>
                      <button type="button" onClick={() => goToStep(1)} className="text-[var(--cm-accent-cyan)] hover:underline cursor-pointer">
                        {dict.buttons.edit}
                      </button>
                    </div>
                    <p className="text-[var(--cm-text)]">{fullName}</p>
                    <p className="text-[var(--cm-text-secondary)]">{email}</p>
                    {phone && <p className="text-[var(--cm-text-secondary)]">{phone}</p>}
                  </div>

                  <div className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <strong className="text-[var(--cm-accent-cyan)]">{dict.step6.sections.services}</strong>
                      <button type="button" onClick={() => goToStep(2)} className="text-[var(--cm-accent-cyan)] hover:underline cursor-pointer">
                        {dict.buttons.edit}
                      </button>
                    </div>
                    <p className="text-[var(--cm-text)] font-semibold">{dict.serviceLabels[primaryService]}</p>
                    {additionalServices.length > 0 && (
                      <p className="text-[var(--cm-text-secondary)]">
                        + {additionalServices.map((s) => dict.serviceLabels[s]).join(", ")}
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] p-4 space-y-1.5 md:col-span-2">
                    <div className="flex items-center justify-between">
                      <strong className="text-[var(--cm-accent-cyan)]">{dict.step6.sections.requirements}</strong>
                      <button type="button" onClick={() => goToStep(3)} className="text-[var(--cm-accent-cyan)] hover:underline cursor-pointer">
                        {dict.buttons.edit}
                      </button>
                    </div>
                    <p className="text-[var(--cm-text)] font-semibold">{projectTitle}</p>
                    <p className="text-[var(--cm-text-secondary)] whitespace-pre-wrap">{projectDescription}</p>
                  </div>

                  <div className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <strong className="text-[var(--cm-accent-cyan)]">{dict.step6.sections.assets}</strong>
                      <button type="button" onClick={() => goToStep(4)} className="text-[var(--cm-accent-cyan)] hover:underline cursor-pointer">
                        {dict.buttons.edit}
                      </button>
                    </div>
                    <p className="text-[var(--cm-text-secondary)]">
                      {dict.step4.hasRawFootage}: {hasRawFootage} • {dict.step4.hasScript}: {hasScript}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <strong className="text-[var(--cm-accent-cyan)]">{dict.step6.sections.commercial}</strong>
                      <button type="button" onClick={() => goToStep(5)} className="text-[var(--cm-accent-cyan)] hover:underline cursor-pointer">
                        {dict.buttons.edit}
                      </button>
                    </div>
                    <p className="text-[var(--cm-text-secondary)]">
                      {budgetUndecided
                        ? dict.step5.budgetUndecided
                        : `${currency} ${estimatedBudget || "—"}`}
                    </p>
                    <p className="text-[var(--cm-text-secondary)]">
                      {flexibleDeadline ? dict.step5.flexibleDeadline : expectedDeliveryDate}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] p-4 space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--cm-accent-cyan)]">
                    {dict.step6.privacyNoticeTitle}
                  </p>
                  <p className="text-xs text-[var(--cm-text-secondary)] leading-relaxed">
                    {dict.step6.privacyNoticeBody}
                  </p>
                  <label className="flex items-start gap-2.5 text-xs sm:text-sm font-medium text-[var(--cm-text)] cursor-pointer">
                    <input
                      id="req-submissionAcknowledged"
                      type="checkbox"
                      checked={submissionAcknowledged}
                      onChange={(e) => setSubmissionAcknowledged(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[#22D3EE]"
                    />
                    <span>{dict.step6.acknowledgmentLabel}</span>
                  </label>
                  {fieldErrors.submissionAcknowledged && (
                    <p className="text-xs text-rose-500">{fieldErrors.submissionAcknowledged}</p>
                  )}
                </div>
              </div>
            )}

            {/* Navigation Footer */}
            <div className="pt-4 border-t border-[var(--cm-border)] flex items-center justify-between gap-3">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => goToStep(step - 1)}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] px-4 py-2 text-sm font-semibold text-[var(--cm-text)] hover:border-[var(--cm-accent-cyan)] cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>{dict.buttons.previous}</span>
                </button>
              ) : (
                <div />
              )}

              {step < 6 ? (
                <button
                  type="button"
                  onClick={() => goToStep(step + 1)}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--cm-accent-cyan)] px-5 py-2.5 text-sm font-bold text-[var(--cm-accent-cyan-foreground)] cursor-pointer"
                >
                  <span>{dict.buttons.next}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--cm-accent-cyan)] px-6 py-2.5 text-sm font-bold text-[var(--cm-accent-cyan-foreground)] disabled:opacity-60 cursor-pointer"
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  <span>{isSubmitting ? dict.buttons.submitting : dict.buttons.submit}</span>
                </button>
              )}
            </div>
          </CreativeCard>
        </form>
      </CreativeContainer>
    </section>
  );
}
