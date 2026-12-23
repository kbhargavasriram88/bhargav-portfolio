"use client";

import React from "react";
import {
  Calendar,
  Clock,
  Coins,
  Server,
  FileCheck,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const BUDGET_OPTIONS = [
  "₹10,000 - ₹25,000",
  "₹25,000 - ₹50,000",
  "₹50,000 - ₹1,00,000",
  "₹1,00,000+",
  "Custom Quote",
];

interface StepTimelineBudgetProps {
  formData: any;
  onChange: (field: string, value: any) => void;
  errors: Record<string, string>;
  onOpenTerms: () => void;
}

export function StepTimelineBudget({
  formData,
  onChange,
  errors,
  onOpenTerms,
}: StepTimelineBudgetProps) {
  return (
    <div className="space-y-10">
      {/* ── Section 08: Timeline & Deadline ────────────────────────── */}
      <div className="space-y-5">
        <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100 dark:border-[#1E293B]">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-500/25 flex items-center justify-center font-mono font-semibold text-xs shrink-0">
            08
          </div>
          <div>
            <h3 className="text-xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Timeline &amp; Deadline
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              Share your delivery schedule, launch targets, and urgent milestones.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Start Date */}
          <div className="space-y-2">
            <Label htmlFor="start_date" className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
              Expected Project Start Date <span className="text-destructive">*</span>
            </Label>
            <Input
              id="start_date"
              name="start_date"
              type="date"
              value={formData.start_date || ""}
              onChange={(e) => onChange("start_date", e.target.value)}
              className={`h-11 rounded-xl border border-[#CBD5E1] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] px-3.5 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:border-[#059669] dark:focus-visible:border-[#10B981] focus-visible:ring-4 focus-visible:ring-emerald-500/15 ${
                errors.start_date ? "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/15" : ""
              }`}
            />
            {errors.start_date && (
              <p className="text-xs font-medium text-destructive">{errors.start_date}</p>
            )}
          </div>

          {/* Expected Deadline */}
          <div className="space-y-2">
            <Label htmlFor="expected_deadline" className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
              Expected Deadline <span className="text-destructive">*</span>
            </Label>
            <Input
              id="expected_deadline"
              name="expected_deadline"
              type="date"
              value={formData.expected_deadline || ""}
              onChange={(e) => onChange("expected_deadline", e.target.value)}
              className={`h-11 rounded-xl border border-[#CBD5E1] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] px-3.5 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:border-[#059669] dark:focus-visible:border-[#10B981] focus-visible:ring-4 focus-visible:ring-emerald-500/15 ${
                errors.expected_deadline ? "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/15" : ""
              }`}
            />
            {errors.expected_deadline && (
              <p className="text-xs font-medium text-destructive">{errors.expected_deadline}</p>
            )}
          </div>
        </div>

        {/* Fixed Deadline Toggle */}
        <div className="pt-2 space-y-3">
          <Label className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200">
            Is there a strict, non-negotiable deadline (e.g. event or product launch)?
          </Label>
          <div className="flex flex-wrap gap-3">
            {["No", "Yes"].map((choice) => (
              <label
                key={choice}
                className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border cursor-pointer text-xs font-medium transition-colors ${
                  (formData.fixed_deadline || "No") === choice
                    ? "bg-emerald-50/80 dark:bg-emerald-500/12 border-[#10B981] text-emerald-950 dark:text-emerald-200 shadow-xs"
                    : "bg-white dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#1E293B] hover:border-slate-300 dark:hover:border-slate-600 text-[#0F172A] dark:text-[#F8FAFC]"
                }`}
              >
                <input
                  type="radio"
                  name="fixed_deadline"
                  value={choice}
                  checked={(formData.fixed_deadline || "No") === choice}
                  onChange={() => onChange("fixed_deadline", choice)}
                  className="accent-[#059669]"
                />
                <span>{choice === "Yes" ? "Yes, fixed deadline" : "No, flexible schedule"}</span>
              </label>
            ))}
          </div>

          {/* Conditional Fixed Deadline Details */}
          {formData.fixed_deadline === "Yes" && (
            <div className="pt-2 animate-in fade-in-50 duration-200">
              <Label htmlFor="fixed_deadline_details" className="text-xs font-medium text-slate-800 dark:text-slate-200">
                Please specify the deadline reason or launch date details <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="fixed_deadline_details"
                name="fixed_deadline_details"
                rows={2}
                placeholder="Mention why this deadline is critical (e.g., product launch on Nov 15th, investor pitch)..."
                value={formData.fixed_deadline_details || ""}
                onChange={(e) => onChange("fixed_deadline_details", e.target.value)}
                className={`rounded-xl border border-[#CBD5E1] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] px-3.5 py-2.5 mt-1.5 text-sm resize-y transition-colors focus-visible:outline-none focus-visible:border-[#059669] focus-visible:ring-4 focus-visible:ring-emerald-500/15 ${
                  errors.fixed_deadline_details ? "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/15" : ""
                }`}
              />
              {errors.fixed_deadline_details && (
                <p className="text-xs font-medium text-destructive mt-1">{errors.fixed_deadline_details}</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Section 09: Budget & Infrastructure ─────────────────────── */}
      <div className="space-y-5 pt-2">
        <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100 dark:border-[#1E293B]">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-500/25 flex items-center justify-center font-mono font-semibold text-xs shrink-0">
            09
          </div>
          <div>
            <h3 className="text-xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Budget &amp; Infrastructure
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              Select your targeted investment tier and existing domain/hosting readiness.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2.5">
            <Label htmlFor="budget_range" className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
              Estimated Budget Range <span className="text-destructive">*</span>
            </Label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {BUDGET_OPTIONS.map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => onChange("budget_range", tier)}
                  className={`p-3.5 rounded-xl border text-center transition-colors text-xs font-semibold tabular-nums cursor-pointer ${
                    formData.budget_range === tier
                      ? "bg-[#059669] dark:bg-[#10B981] border-[#059669] dark:border-[#10B981] text-white dark:text-[#0B0F17] shadow-sm ring-4 ring-emerald-500/15"
                      : "bg-white dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#1E293B] hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50/70 dark:hover:bg-[#1E293B]/60 text-[#0F172A] dark:text-[#F8FAFC]"
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>
            {errors.budget_range && (
              <p className="text-xs font-medium text-destructive mt-1">{errors.budget_range}</p>
            )}
          </div>

          {/* Infrastructure Radios */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            {/* Domain */}
            <div className="space-y-2.5 p-4 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A]">
              <span className="text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
                <Server className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" /> Do you own a domain?
              </span>
              <div className="flex gap-1.5">
                {["Yes", "No"].map((opt) => (
                  <label
                    key={opt}
                    className={`flex-1 flex items-center justify-center py-1.5 rounded-lg border text-xs cursor-pointer font-medium transition-colors ${
                      (formData.has_domain || "No") === opt
                        ? "bg-emerald-50/80 dark:bg-emerald-500/15 border-[#10B981] text-emerald-900 dark:text-emerald-300 shadow-xs"
                        : "bg-white dark:bg-[#111827] border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B] dark:text-[#94A3B8]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="has_domain"
                      value={opt}
                      checked={(formData.has_domain || "No") === opt}
                      onChange={() => onChange("has_domain", opt)}
                      className="sr-only"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Hosting */}
            <div className="space-y-2.5 p-4 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A]">
              <span className="text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
                <Server className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" /> Do you have hosting?
              </span>
              <div className="flex gap-1.5">
                {["Yes", "No"].map((opt) => (
                  <label
                    key={opt}
                    className={`flex-1 flex items-center justify-center py-1.5 rounded-lg border text-xs cursor-pointer font-medium transition-colors ${
                      (formData.has_hosting || "No") === opt
                        ? "bg-emerald-50/80 dark:bg-emerald-500/15 border-[#10B981] text-emerald-900 dark:text-emerald-300 shadow-xs"
                        : "bg-white dark:bg-[#111827] border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B] dark:text-[#94A3B8]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="has_hosting"
                      value={opt}
                      checked={(formData.has_hosting || "No") === opt}
                      onChange={() => onChange("has_hosting", opt)}
                      className="sr-only"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Support */}
            <div className="space-y-2.5 p-4 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A]">
              <span className="text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" /> Need setup help?
              </span>
              <div className="flex gap-1.5">
                {["Yes", "No"].map((opt) => (
                  <label
                    key={opt}
                    className={`flex-1 flex items-center justify-center py-1.5 rounded-lg border text-xs cursor-pointer font-medium transition-colors ${
                      (formData.need_domain_hosting_help || "No") === opt
                        ? "bg-emerald-50/80 dark:bg-emerald-500/15 border-[#10B981] text-emerald-900 dark:text-emerald-300 shadow-xs"
                        : "bg-white dark:bg-[#111827] border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B] dark:text-[#94A3B8]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="need_domain_hosting_help"
                      value={opt}
                      checked={(formData.need_domain_hosting_help || "No") === opt}
                      onChange={() => onChange("need_domain_hosting_help", opt)}
                      className="sr-only"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Section 10: Additional Notes & Checklist ─────────────────── */}
      <div className="space-y-5 pt-2">
        <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100 dark:border-[#1E293B]">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-500/25 flex items-center justify-center font-mono font-semibold text-xs shrink-0">
            10
          </div>
          <div>
            <h3 className="text-xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Additional Notes &amp; Checklist
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              Any special ideas, extra requests, and mandatory acknowledgment checkboxes.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="additional_notes" className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200">
              Additional Notes / Special Requests <span className="text-xs text-[#64748B] dark:text-[#94A3B8] font-normal">(Optional)</span>
            </Label>
            <Textarea
              id="additional_notes"
              name="additional_notes"
              rows={3}
              placeholder="Any other features, tech stacks, or specific requests you would like to include…"
              value={formData.additional_notes || ""}
              onChange={(e) => onChange("additional_notes", e.target.value)}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#94A3B8] resize-y focus-visible:outline-none focus-visible:border-[#059669] dark:focus-visible:border-[#10B981] focus-visible:ring-4 focus-visible:ring-emerald-500/15"
            />
          </div>

          {/* Submission Checklist Card */}
          <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-500/25 bg-emerald-50/50 dark:bg-emerald-500/10 p-5 space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              <FileCheck className="w-4 h-4 text-[#059669] dark:text-[#10B981]" />
              Submission Checklist
            </div>

            <div className="space-y-3">
              {/* Check 1 */}
              <label className="flex items-start gap-3 cursor-pointer text-xs leading-relaxed text-[#0F172A] dark:text-[#F8FAFC] select-none">
                <input
                  type="checkbox"
                  name="chk_correct"
                  checked={formData.chk_correct !== false}
                  onChange={(e) => onChange("chk_correct", e.target.checked)}
                  className="accent-[#059669] w-4 h-4 mt-0.5 rounded shrink-0"
                />
                <span>
                  I confirm that all the information provided above is accurate and up-to-date. <span className="text-destructive">*</span>
                </span>
              </label>
              {errors.chk_correct && (
                <p className="text-xs font-medium text-destructive ml-7">{errors.chk_correct}</p>
              )}

              {/* Check 2 */}
              <label className="flex items-start gap-3 cursor-pointer text-xs leading-relaxed text-[#0F172A] dark:text-[#F8FAFC] select-none">
                <input
                  type="checkbox"
                  name="chk_non_final"
                  checked={formData.chk_non_final !== false}
                  onChange={(e) => onChange("chk_non_final", e.target.checked)}
                  className="accent-[#059669] w-4 h-4 mt-0.5 rounded shrink-0"
                />
                <span>
                  I understand that submitting this requirements form initiates a project assessment and does not constitute a final binding contract. <span className="text-destructive">*</span>
                </span>
              </label>
              {errors.chk_non_final && (
                <p className="text-xs font-medium text-destructive ml-7">{errors.chk_non_final}</p>
              )}

              {/* Check 3 */}
              <label className="flex items-start gap-3 cursor-pointer text-xs leading-relaxed text-[#0F172A] dark:text-[#F8FAFC] select-none">
                <input
                  type="checkbox"
                  name="chk_terms"
                  checked={formData.chk_terms !== false}
                  onChange={(e) => onChange("chk_terms", e.target.checked)}
                  className="accent-[#059669] w-4 h-4 mt-0.5 rounded shrink-0"
                />
                <span>
                  I agree to the{" "}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenTerms();
                    }}
                    className="text-[#059669] dark:text-[#10B981] underline font-semibold inline-flex items-center gap-0.5 hover:opacity-80 cursor-pointer"
                  >
                    Terms &amp; Conditions <ExternalLink className="w-3 h-3" />
                  </button>{" "}
                  governing freelance engagement and confidentiality. <span className="text-destructive">*</span>
                </span>
              </label>
              {errors.chk_terms && (
                <p className="text-xs font-medium text-destructive ml-7">{errors.chk_terms}</p>
              )}

              {/* Check 4 (Optional) */}
              <label className="flex items-start gap-3 cursor-pointer text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8] select-none">
                <input
                  type="checkbox"
                  name="chk_updates"
                  checked={formData.chk_updates !== false}
                  onChange={(e) => onChange("chk_updates", e.target.checked)}
                  className="accent-[#059669] w-4 h-4 mt-0.5 rounded shrink-0"
                />
                <span>
                  I want to receive priority proposal notifications and status updates via email and WhatsApp.
                </span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
