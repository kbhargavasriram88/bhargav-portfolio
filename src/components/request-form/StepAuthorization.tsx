"use client";

import React from "react";
import {
  ShieldCheck,
  Lock,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Zap,
  Building,
  FolderKanban,
  Clock,
  Coins,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SignatureUploader } from "./SignatureUploader";

interface StepAuthorizationProps {
  formData: any;
  onChange: (field: string, value: any) => void;
  errors: Record<string, string>;
  onOpenTerms: () => void;
}

export function StepAuthorization({
  formData,
  onChange,
  errors,
  onOpenTerms,
}: StepAuthorizationProps) {
  return (
    <div className="space-y-8">
      {/* ── Section Header ────────────────────────────────────────── */}
      <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100 dark:border-[#1E293B]">
        <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-500/25 flex items-center justify-center font-mono font-semibold text-xs shrink-0">
          05
        </div>
        <div>
          <h3 className="text-xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Authorization &amp; Submission
          </h3>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            Sign and review your project specifications before sending them directly to Bhargava Sri Ram.
          </p>
        </div>
      </div>

      {/* ── Summary Snapshot Card ──────────────────────────────────── */}
      <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-500/25 bg-emerald-50/50 dark:bg-emerald-500/10 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-emerald-200/60 dark:border-emerald-500/20">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Project Requirement Snapshot
          </span>
          <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">Ready for Dispatch</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div className="space-y-1">
            <span className="text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1">
              <Building className="w-3 h-3 text-[#059669] dark:text-[#10B981]" /> Client
            </span>
            <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
              {formData.client_name || "—"}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1">
              <FolderKanban className="w-3 h-3 text-[#059669] dark:text-[#10B981]" /> Project Title
            </span>
            <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
              {formData.project_title || "—"}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1">
              <Coins className="w-3 h-3 text-[#059669] dark:text-[#10B981]" /> Budget Range
            </span>
            <p className="font-mono font-semibold tabular-nums text-[#059669] dark:text-[#10B981] truncate">
              {formData.budget_range || "—"}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1">
              <Clock className="w-3 h-3 text-[#059669] dark:text-[#10B981]" /> Deadline
            </span>
            <p className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] truncate">
              {formData.expected_deadline || "Flexible"}
            </p>
          </div>
        </div>
      </div>

      {/* ── Legal Declaration Statement ────────────────────────────── */}
      <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A] space-y-3">
        <p className="text-xs sm:text-sm text-[#0F172A]/90 dark:text-[#F8FAFC]/90 leading-relaxed">
          &ldquo;I hereby confirm that the information provided above is true to the best of my knowledge and I authorize the developer to contact me regarding my website request.&rdquo;
        </p>

        {/* Date Field */}
        <div className="pt-2 max-w-xs space-y-2">
          <Label htmlFor="authorization_date" className="text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
            Authorization Date <span className="text-destructive">*</span>
          </Label>
          <Input
            id="authorization_date"
            name="authorization_date"
            type="date"
            value={formData.authorization_date || ""}
            onChange={(e) => onChange("authorization_date", e.target.value)}
            className={`h-11 rounded-xl border border-[#CBD5E1] dark:border-[#1E293B] bg-white dark:bg-[#111827] px-3.5 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:border-[#059669] dark:focus-visible:border-[#10B981] focus-visible:ring-4 focus-visible:ring-emerald-500/15 ${
              errors.authorization_date ? "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/15" : ""
            }`}
          />
          {errors.authorization_date && (
            <p className="text-xs font-medium text-destructive">{errors.authorization_date}</p>
          )}
        </div>
      </div>

      {/* ── Signature Uploader ─────────────────────────────────────── */}
      <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A]">
        <SignatureUploader
          clientName={formData.client_name || formData.contact_person || ""}
          signatureValue={formData.client_signature || ""}
          onSignatureChange={(val) => onChange("client_signature", val)}
        />
      </div>

      {/* ── Terms & Conditions Checkbox ─────────────────────────────── */}
      <div className="p-4 rounded-2xl border border-emerald-200/80 dark:border-emerald-500/25 bg-emerald-50/50 dark:bg-emerald-500/10">
        <label className="flex items-start gap-3 cursor-pointer text-xs sm:text-sm leading-relaxed text-[#0F172A] dark:text-[#F8FAFC] select-none">
          <input
            type="checkbox"
            id="terms_and_conditions"
            name="terms_and_conditions"
            checked={Boolean(formData.terms_and_conditions)}
            onChange={(e) => onChange("terms_and_conditions", e.target.checked)}
            className="accent-[#059669] w-4 h-4 mt-0.5 rounded shrink-0"
          />
          <span>
            I accept and agree to the{" "}
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onOpenTerms();
              }}
              className="text-[#059669] dark:text-[#10B981] font-semibold underline inline-flex items-center gap-0.5 hover:opacity-80 cursor-pointer"
            >
              Terms &amp; Conditions <ExternalLink className="w-3 h-3" />
            </button>{" "}
            and Privacy Policy for this project requirements submission. <span className="text-destructive">*</span>
          </span>
        </label>
        {errors.terms_and_conditions && (
          <p className="text-xs font-medium text-destructive ml-7 mt-1">{errors.terms_and_conditions}</p>
        )}
      </div>

      {/* ── Trust Indicators ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
        <div className="flex items-center gap-2.5 p-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A] text-xs text-[#475569] dark:text-[#94A3B8]">
          <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-500/12 text-[#059669] dark:text-[#10B981] flex items-center justify-center flex-shrink-0">
            <Lock className="w-3.5 h-3.5" />
          </div>
          <span className="font-medium">256-Bit SSL Encrypted Submission</span>
        </div>

        <div className="flex items-center gap-2.5 p-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A] text-xs text-[#475569] dark:text-[#94A3B8]">
          <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-500/12 text-[#059669] dark:text-[#10B981] flex items-center justify-center flex-shrink-0">
            <Zap className="w-3.5 h-3.5" />
          </div>
          <span className="font-medium">Direct Developer Dispatch</span>
        </div>

        <div className="flex items-center gap-2.5 p-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A] text-xs text-[#475569] dark:text-[#94A3B8]">
          <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-500/12 text-[#059669] dark:text-[#10B981] flex items-center justify-center flex-shrink-0">
            <ShieldCheck className="w-3.5 h-3.5" />
          </div>
          <span className="font-medium">NDA &amp; Privacy Guaranteed</span>
        </div>
      </div>
    </div>
  );
}
