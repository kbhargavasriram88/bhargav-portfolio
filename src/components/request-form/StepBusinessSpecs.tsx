"use client";

import React from "react";
import { Briefcase, Globe, Calendar, FolderKanban, Target, AlignLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const BUSINESS_TYPES = [
  "Startup",
  "E-Commerce",
  "Educational Institute",
  "Corporate / Enterprise",
  "Agency / Services",
  "Non-Profit",
  "Other",
];

const WEBSITE_PURPOSES = [
  "Brand Awareness",
  "Lead Generation",
  "Online Store / Sales",
  "Educational Portal",
  "SaaS Platform",
  "Other",
];

interface StepBusinessSpecsProps {
  formData: any;
  onChange: (field: string, value: any) => void;
  errors: Record<string, string>;
}

const INPUT_BASE =
  "h-11 rounded-xl border border-[#CBD5E1] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#94A3B8] transition-colors focus-visible:outline-none focus-visible:border-[#059669] dark:focus-visible:border-[#10B981] focus-visible:ring-4 focus-visible:ring-emerald-500/15";

const SELECT_BASE =
  "w-full h-11 px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] text-sm transition-colors focus:outline-none focus:border-[#059669] dark:focus:border-[#10B981] focus:ring-4 focus:ring-emerald-500/15";

const INPUT_ERROR =
  "border-destructive focus:border-destructive focus:ring-destructive/15 focus-visible:border-destructive focus-visible:ring-destructive/15";

export function StepBusinessSpecs({
  formData,
  onChange,
  errors,
}: StepBusinessSpecsProps) {
  const descLength = (formData.business_description || "").length;

  return (
    <div className="space-y-8">
      {/* ── Section 02: Business Information ───────────────────────── */}
      <div className="space-y-5">
        <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100 dark:border-[#1E293B]">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-500/25 flex items-center justify-center font-mono font-semibold text-xs shrink-0">
            02
          </div>
          <div>
            <h3 className="text-xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Business Information
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              Tell me about your business model and operational background.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Business Type */}
          <div className="space-y-2">
            <Label htmlFor="business_type" className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
              Business / Organization Type <span className="text-destructive">*</span>
            </Label>
            <select
              id="business_type"
              name="business_type"
              value={formData.business_type || ""}
              onChange={(e) => onChange("business_type", e.target.value)}
              className={`${SELECT_BASE} ${errors.business_type ? INPUT_ERROR : ""}`}
            >
              <option value="" disabled>Select business type</option>
              {BUSINESS_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
            {errors.business_type && (
              <p className="text-xs font-medium text-destructive">{errors.business_type}</p>
            )}
          </div>

          {/* Business Name */}
          <div className="space-y-2">
            <Label htmlFor="business_name" className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
              Business / Organization Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="business_name"
              name="business_name"
              type="text"
              placeholder="Enter your registered or brand name"
              value={formData.business_name || ""}
              onChange={(e) => onChange("business_name", e.target.value)}
              className={`${INPUT_BASE} ${errors.business_name ? INPUT_ERROR : ""}`}
            />
            {errors.business_name && (
              <p className="text-xs font-medium text-destructive">{errors.business_name}</p>
            )}
          </div>

          {/* Website / Social Media */}
          <div className="space-y-2">
            <Label htmlFor="website_social" className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
              Existing Website / Social Media <span className="text-xs text-[#64748B] dark:text-[#94A3B8] font-normal">(Optional)</span>
            </Label>
            <Input
              id="website_social"
              name="website_social"
              type="text"
              placeholder="e.g., https://yourbrand.com or Instagram handle"
              value={formData.website_social || ""}
              onChange={(e) => onChange("website_social", e.target.value)}
              className={INPUT_BASE}
            />
          </div>

          {/* Years in Business */}
          <div className="space-y-2">
            <Label htmlFor="years_in_business" className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
              Years in Business <span className="text-xs text-[#64748B] dark:text-[#94A3B8] font-normal">(Optional)</span>
            </Label>
            <Input
              id="years_in_business"
              name="years_in_business"
              type="text"
              placeholder="e.g., Brand new, 1-2 years, 5+ years"
              value={formData.years_in_business || ""}
              onChange={(e) => onChange("years_in_business", e.target.value)}
              className={INPUT_BASE}
            />
          </div>
        </div>
      </div>

      {/* ── Section 03: Project Information ────────────────────────── */}
      <div className="space-y-5 pt-2">
        <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100 dark:border-[#1E293B]">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-500/25 flex items-center justify-center font-mono font-semibold text-xs shrink-0">
            03
          </div>
          <div>
            <h3 className="text-xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Project Information
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              Clarify your product goals, branding intent, and target customer profile.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Project Title / Website Name */}
          <div className="space-y-2">
            <Label htmlFor="project_title" className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <FolderKanban className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
              Project Title / Website Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="project_title"
              name="project_title"
              type="text"
              placeholder="e.g., Apex Logistics Customer Portal"
              value={formData.project_title || ""}
              onChange={(e) => onChange("project_title", e.target.value)}
              className={`${INPUT_BASE} ${errors.project_title ? INPUT_ERROR : ""}`}
            />
            {errors.project_title && (
              <p className="text-xs font-medium text-destructive">{errors.project_title}</p>
            )}
          </div>

          {/* Purpose of Website */}
          <div className="space-y-2">
            <Label htmlFor="purpose_of_website" className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
              Purpose of Website <span className="text-destructive">*</span>
            </Label>
            <select
              id="purpose_of_website"
              name="purpose_of_website"
              value={formData.purpose_of_website || ""}
              onChange={(e) => onChange("purpose_of_website", e.target.value)}
              className={`${SELECT_BASE} ${errors.purpose_of_website ? INPUT_ERROR : ""}`}
            >
              <option value="" disabled>Select main purpose</option>
              {WEBSITE_PURPOSES.map((purpose) => (
                <option key={purpose} value={purpose}>
                  {purpose}
                </option>
              ))}
            </select>
            {errors.purpose_of_website && (
              <p className="text-xs font-medium text-destructive">{errors.purpose_of_website}</p>
            )}
          </div>
        </div>

        {/* Brief Description About Business / Project with character counter */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="business_description" className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <AlignLeft className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
              Brief Description About Business / Project <span className="text-destructive">*</span>
            </Label>
            <span className={`text-xs font-mono tabular-nums ${descLength > 2400 ? "text-destructive font-semibold" : "text-[#64748B] dark:text-[#94A3B8]"}`}>
              {descLength} / 2500
            </span>
          </div>
          <Textarea
            id="business_description"
            name="business_description"
            rows={4}
            placeholder="Describe your business, services, target audience, core deliverables, and goals…"
            value={formData.business_description || ""}
            onChange={(e) => onChange("business_description", e.target.value)}
            className={`rounded-xl border border-[#CBD5E1] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#94A3B8] resize-y min-h-[110px] transition-colors focus-visible:outline-none focus-visible:border-[#059669] dark:focus-visible:border-[#10B981] focus-visible:ring-4 focus-visible:ring-emerald-500/15 ${
              errors.business_description ? INPUT_ERROR : ""
            }`}
          />
          {errors.business_description && (
            <p className="text-xs font-medium text-destructive">{errors.business_description}</p>
          )}
        </div>
      </div>
    </div>
  );
}
