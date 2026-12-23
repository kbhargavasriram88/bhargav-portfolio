"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { AlertCircle, RefreshCw } from "lucide-react";

/**
 * Shared BTS Onboarding Design Tokens (mapped to light & dark semantic surfaces).
 * Light: canvas #F5F7F5, surface #FFFFFF, primary #087E59 (hover #065943),
 *        ink #172822, muted #63736C, border #DFE8E1, selected #E8F5EF.
 * Dark:  canvas #0E1613, surface #131E1A, primary #0D9468,
 *        ink #F0F5F2, muted #8BA399, border #22352D, selected #182B23.
 */
export const OB_TOKENS = {
  canvas: "bg-[#F5F7F5] dark:bg-[#0E1613] text-[#172822] dark:text-[#F0F5F2]",
  surface:
    "bg-white dark:bg-[#131E1A] border border-[#DFE8E1] dark:border-[#22352D] rounded-xl",
  sidebar:
    "bg-white dark:bg-[#111B17] border-r border-[#DFE8E1] dark:border-[#22352D]",
  primaryBtn:
    "bg-[#087E59] hover:bg-[#065943] dark:bg-[#0D9468] dark:hover:bg-[#087E59] text-white font-medium",
  selectedRow:
    "bg-[#E8F5EF] dark:bg-[#182B23] text-[#065943] dark:text-[#6EE7B7] font-medium",
  selectedCard:
    "border-[#087E59] dark:border-[#0D9468] bg-[#E8F5EF]/70 dark:bg-[#182B23]/80",
  muted: "text-[#63736C] dark:text-[#8BA399]",
  divider: "border-[#DFE8E1] dark:border-[#22352D]",
} as const;

export function formatINR(paise: number | null | undefined, customLabel = "Custom Quote"): string {
  if (paise === null || paise === undefined) return customLabel;
  return `₹${(paise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export function StatusBadge({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  const s = (status || "").toUpperCase();
  let cls =
    "bg-[#F1F5F2] text-[#4A5D55] border-[#DFE8E1] dark:bg-[#1A2923] dark:text-[#9CB3A9] dark:border-[#273D34]";

  if (
    s === "PUBLISHED" ||
    s === "APPROVED" ||
    s === "VERIFIED" ||
    s === "ACTIVE" ||
    s === "ACCEPTED" ||
    s === "READY" ||
    s === "COMPLETED" ||
    s === "PASSED" ||
    s === "SENT"
  ) {
    cls =
      "bg-[#E8F5EF] text-[#065943] border-[#B7E1CE] dark:bg-[#133528] dark:text-[#6EE7B7] dark:border-[#1E523E]";
  } else if (
    s === "PENDING" ||
    s === "SUBMITTED" ||
    s === "UNDER_REVIEW" ||
    s === "ISSUED" ||
    s === "DRAFT" ||
    s === "IN_PROGRESS" ||
    s === "ON_HOLD" ||
    s === "TEST" ||
    s === "MANUAL"
  ) {
    cls =
      "bg-[#FEF6E7] text-[#9A5B13] border-[#F5DBA7] dark:bg-[#332611] dark:text-[#FBBF24] dark:border-[#523D1A]";
  } else if (
    s === "REJECTED" ||
    s === "REVOKED" ||
    s === "REVERSED" ||
    s === "CANCELLED" ||
    s === "FAILED" ||
    s === "BLOCKED" ||
    s === "VOID"
  ) {
    cls =
      "bg-[#FEECEC] text-[#B42318] border-[#F7B9B5] dark:bg-[#381616] dark:text-[#FCA5A5] dark:border-[#5C2323]";
  } else if (s === "REVISION_REQUESTED" || s === "SUPERSEDED" || s === "CLIENT_REVIEW") {
    cls =
      "bg-[#EEF4FF] text-[#1D4ED8] border-[#C7DAFE] dark:bg-[#172542] dark:text-[#93C5FD] dark:border-[#243B6B]";
  }

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${cls}`}
    >
      {label || status.replace(/_/g, " ")}
    </span>
  );
}

export function KpiMetricCard({
  label,
  value,
  caption,
  loading,
  error,
}: {
  label: string;
  value: string | number;
  caption?: string;
  loading?: boolean;
  error?: boolean;
}) {
  return (
    <div className={`${OB_TOKENS.surface} p-4 space-y-1`}>
      <p className={`text-xs font-medium ${OB_TOKENS.muted}`}>{label}</p>
      <p className="text-2xl font-bold tracking-tight tabular-nums">
        {loading ? "…" : error ? "Error" : value}
      </p>
      {caption && <p className={`text-xs ${OB_TOKENS.muted}`}>{caption}</p>}
    </div>
  );
}

export function OnboardingEmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-[#CBD9CF] dark:border-[#283E35] bg-white/60 dark:bg-[#131E1A]/60 py-10 px-6 text-center space-y-3">
      {icon && (
        <div className="mx-auto w-10 h-10 rounded-full bg-[#E8F5EF] dark:bg-[#182B23] text-[#087E59] dark:text-[#6EE7B7] flex items-center justify-center">
          {icon}
        </div>
      )}
      <div className="space-y-1 max-w-md mx-auto">
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className={`text-xs leading-relaxed ${OB_TOKENS.muted}`}>{description}</p>
      </div>
      {action && <div className="pt-1 flex justify-center">{action}</div>}
    </div>
  );
}

export function OnboardingErrorState({
  message,
  onRetry,
  retryLabel = "Retry",
}: {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[#F7B9B5] dark:border-[#5C2323] bg-[#FEECEC] dark:bg-[#381616] px-4 py-3 text-sm text-[#B42318] dark:text-[#FCA5A5] flex flex-wrap items-center justify-between gap-3"
    >
      <span className="flex items-center gap-2">
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span>{message}</span>
      </span>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry} className="bg-white/80 dark:bg-transparent">
          <RefreshCw className="w-3.5 h-3.5 mr-1" /> {retryLabel}
        </Button>
      )}
    </div>
  );
}
