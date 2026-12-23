"use client";

import React from "react";
import {
  Layers,
  Sparkles,
  Palette,
  FileCode,
  Link2,
  CheckSquare,
  HelpCircle,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const WEBSITE_TYPES = [
  "Business Website",
  "E-Commerce Website",
  "Portfolio Website",
  "Blog / News Website",
  "School / College Website",
  "Landing Page",
  "Web Application",
  "Other",
];

const AVAILABLE_FEATURES = [
  "Home Page",
  "About Us",
  "Services / Products",
  "Gallery / Portfolio",
  "Blog / News",
  "Contact Us",
  "FAQ",
  "Testimonial / Reviews",
  "Team / Our Team",
  "Pricing / Plans",
  "Login / Register",
  "User Dashboard",
  "Admin Panel",
  "Booking / Appointment",
  "Payment Gateway",
  "Search / Filter",
  "Live Chat / WhatsApp",
  "Newsletter Subscription",
];

interface StepFeaturesScopeProps {
  formData: any;
  onChange: (field: string, value: any) => void;
  errors: Record<string, string>;
}

export function StepFeaturesScope({
  formData,
  onChange,
  errors,
}: StepFeaturesScopeProps) {
  const selectedTypes: string[] = Array.isArray(formData.website_type)
    ? formData.website_type
    : [];

  const selectedFeatures: string[] = Array.isArray(formData.features)
    ? formData.features
    : [];

  const toggleWebsiteType = (type: string) => {
    let updated: string[];
    if (selectedTypes.includes(type)) {
      updated = selectedTypes.filter((t) => t !== type);
    } else {
      updated = [...selectedTypes, type];
    }
    onChange("website_type", updated);
    // If deselected "Other", clear other text
    if (!updated.includes("Other")) {
      onChange("website_type_other", "");
    }
  };

  const toggleFeature = (feature: string) => {
    let updated: string[];
    if (selectedFeatures.includes(feature)) {
      updated = selectedFeatures.filter((f) => f !== feature);
    } else {
      updated = [...selectedFeatures, feature];
    }
    onChange("features", updated);
  };

  return (
    <div className="space-y-10">
      {/* ── Section 04: Website Requirements ───────────────────────── */}
      <div className="space-y-5">
        <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100 dark:border-[#1E293B]">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-500/25 flex items-center justify-center font-mono font-semibold text-xs shrink-0">
            04
          </div>
          <div>
            <h3 className="text-xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Website Requirements
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              Select one or more website types that best align with your planned deliverable.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <Label className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
            What type of website do you need? <span className="text-destructive">*</span>
          </Label>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {WEBSITE_TYPES.map((type) => {
              const checked = selectedTypes.includes(type);
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => toggleWebsiteType(type)}
                  className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition-colors text-xs font-medium cursor-pointer ${
                    checked
                      ? "bg-emerald-50/80 dark:bg-emerald-500/12 border-[#10B981] text-emerald-950 dark:text-emerald-200 shadow-xs"
                      : "bg-white dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#1E293B] hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50/70 dark:hover:bg-[#1E293B]/60 text-[#0F172A] dark:text-[#F8FAFC]"
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-md flex items-center justify-center border transition-colors shrink-0 ${
                      checked
                        ? "bg-[#059669] dark:bg-[#10B981] border-[#059669] dark:border-[#10B981] text-white dark:text-[#0B0F17]"
                        : "border-slate-300 dark:border-slate-600 bg-transparent"
                    }`}
                  >
                    {checked && <span className="text-[10px] leading-none font-bold">✓</span>}
                  </div>
                  <span className="truncate">{type}</span>
                </button>
              );
            })}
          </div>

          {errors.website_type && (
            <p className="text-xs font-medium text-destructive mt-1">{errors.website_type}</p>
          )}

          {/* Conditional "Other" Input */}
          {selectedTypes.includes("Other") && (
            <div className="pt-2 animate-in fade-in-50 duration-200">
              <Label htmlFor="website_type_other" className="text-xs font-medium text-slate-800 dark:text-slate-200">
                Please specify the other website type <span className="text-destructive">*</span>
              </Label>
              <Input
                id="website_type_other"
                name="website_type_other"
                type="text"
                placeholder="e.g., Custom AI SaaS Directory, Micro-SaaS Tool"
                value={formData.website_type_other || ""}
                onChange={(e) => onChange("website_type_other", e.target.value)}
                className={`h-11 rounded-xl border border-[#CBD5E1] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] px-3.5 py-2.5 mt-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:border-[#059669] focus-visible:ring-4 focus-visible:ring-emerald-500/15 ${
                  errors.website_type_other ? "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/15" : ""
                }`}
              />
              {errors.website_type_other && (
                <p className="text-xs font-medium text-destructive mt-1">{errors.website_type_other}</p>
              )}
            </div>
          )}

          {/* Reference Websites */}
          <div className="pt-3 space-y-2">
            <Label htmlFor="reference_links" className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
              Do you have any reference websites? <span className="text-xs text-[#64748B] dark:text-[#94A3B8] font-normal">(Optional)</span>
            </Label>
            <Input
              id="reference_links"
              name="reference_links"
              type="text"
              placeholder="Enter reference website links (comma separated, e.g., stripe.com, vercel.com)"
              value={formData.reference_links || ""}
              onChange={(e) => onChange("reference_links", e.target.value)}
              className="h-11 rounded-xl border border-[#CBD5E1] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] px-3.5 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:border-[#059669] dark:focus-visible:border-[#10B981] focus-visible:ring-4 focus-visible:ring-emerald-500/15"
            />
          </div>
        </div>
      </div>

      {/* ── Section 05: Features & Functionality ─────────────────────── */}
      <div className="space-y-5 pt-2">
        <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100 dark:border-[#1E293B]">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-500/25 flex items-center justify-center font-mono font-semibold text-xs shrink-0">
            05
          </div>
          <div>
            <h3 className="text-xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Features &amp; Functionality
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              Select all functional components and architectural integrations required for your site.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <Label className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200">
            Select the features you need in your website:
          </Label>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {AVAILABLE_FEATURES.map((feature) => {
              const checked = selectedFeatures.includes(feature);
              return (
                <button
                  key={feature}
                  type="button"
                  onClick={() => toggleFeature(feature)}
                  className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-colors text-xs cursor-pointer ${
                    checked
                      ? "bg-emerald-50/80 dark:bg-emerald-500/12 border-[#10B981] text-emerald-950 dark:text-emerald-200 font-medium shadow-xs"
                      : "bg-white dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#1E293B] hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50/70 dark:hover:bg-[#1E293B]/60 text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]"
                  }`}
                >
                  <div
                    className={`w-3.5 h-3.5 rounded flex items-center justify-center border transition-colors flex-shrink-0 ${
                      checked
                        ? "bg-[#059669] dark:bg-[#10B981] border-[#059669] dark:border-[#10B981] text-white dark:text-[#0B0F17]"
                        : "border-slate-300 dark:border-slate-600 bg-transparent"
                    }`}
                  >
                    {checked && <span className="text-[9px] leading-none font-bold">✓</span>}
                  </div>
                  <span className="truncate">{feature}</span>
                </button>
              );
            })}
          </div>

          {/* Other Features */}
          <div className="pt-3 space-y-2">
            <Label htmlFor="other_features" className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200">
              Other Custom Features <span className="text-xs text-[#64748B] dark:text-[#94A3B8] font-normal">(Optional)</span>
            </Label>
            <Input
              id="other_features"
              name="other_features"
              type="text"
              placeholder="e.g., Multi-currency switcher, AI Chatbot integration, Webhooks"
              value={formData.other_features || ""}
              onChange={(e) => onChange("other_features", e.target.value)}
              className="h-11 rounded-xl border border-[#CBD5E1] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] px-3.5 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:border-[#059669] dark:focus-visible:border-[#10B981] focus-visible:ring-4 focus-visible:ring-emerald-500/15"
            />
          </div>
        </div>
      </div>

      {/* ── Section 06: Design Preference ──────────────────────────── */}
      <div className="space-y-5 pt-2">
        <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100 dark:border-[#1E293B]">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-500/25 flex items-center justify-center font-mono font-semibold text-xs shrink-0">
            06
          </div>
          <div>
            <h3 className="text-xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Design Preference
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              Specify your branding assets, color palette, and visual direction.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Design Preference Radio */}
          <div className="space-y-2.5">
            <Label className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
              Do you have a design preference? <span className="text-destructive">*</span>
            </Label>
            <div className="space-y-2">
              {[
                "Yes, I have a design in mind",
                "No, I need suggestions from your team",
              ].map((opt) => (
                <label
                  key={opt}
                  className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors text-xs font-medium ${
                    formData.design_preference === opt
                      ? "bg-emerald-50/80 dark:bg-emerald-500/12 border-[#10B981] text-emerald-950 dark:text-emerald-200 shadow-xs"
                      : "bg-white dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#1E293B] hover:border-slate-300 dark:hover:border-slate-600 text-[#0F172A] dark:text-[#F8FAFC]"
                  }`}
                >
                  <input
                    type="radio"
                    name="design_preference"
                    value={opt}
                    checked={formData.design_preference === opt}
                    onChange={() => onChange("design_preference", opt)}
                    className="accent-[#059669] w-4 h-4"
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
            {errors.design_preference && (
              <p className="text-xs font-medium text-destructive">{errors.design_preference}</p>
            )}
          </div>

          {/* Color Preference */}
          <div className="space-y-2">
            <Label htmlFor="color_preference" className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200">
              Color Preference <span className="text-xs text-[#64748B] dark:text-[#94A3B8] font-normal">(Optional)</span>
            </Label>
            <Input
              id="color_preference"
              name="color_preference"
              type="text"
              placeholder="e.g., Deep emerald, charcoal dark, gold accent"
              value={formData.color_preference || ""}
              onChange={(e) => onChange("color_preference", e.target.value)}
              className="h-11 rounded-xl border border-[#CBD5E1] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] px-3.5 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:border-[#059669] dark:focus-visible:border-[#10B981] focus-visible:ring-4 focus-visible:ring-emerald-500/15"
            />

            {/* Quick Radio Sub-options: Logo & Content */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="space-y-2 rounded-2xl p-3.5 border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A]">
                <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8] block">Do you have a logo?</span>
                <div className="flex gap-1.5">
                  {["Yes", "No"].map((choice) => (
                    <label
                      key={choice}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-xs cursor-pointer font-medium transition-colors ${
                        (formData.has_logo || "No") === choice
                          ? "bg-emerald-50/80 dark:bg-emerald-500/15 border-[#10B981] text-emerald-900 dark:text-emerald-300 shadow-xs"
                          : "bg-white dark:bg-[#111827] border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B] dark:text-[#94A3B8]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="has_logo"
                        value={choice}
                        checked={(formData.has_logo || "No") === choice}
                        onChange={() => onChange("has_logo", choice)}
                        className="sr-only"
                      />
                      <span>{choice}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-2 rounded-2xl p-3.5 border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A]">
                <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8] block">Provide copy content?</span>
                <div className="flex gap-1.5">
                  {[
                    { label: "Yes", val: "Yes, I will provide" },
                    { label: "Need help", val: "No, I need content support" },
                  ].map((item) => (
                    <label
                      key={item.label}
                      className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg border text-xs cursor-pointer font-medium transition-colors text-center ${
                        formData.will_provide_content === item.val
                          ? "bg-emerald-50/80 dark:bg-emerald-500/15 border-[#10B981] text-emerald-900 dark:text-emerald-300 shadow-xs"
                          : "bg-white dark:bg-[#111827] border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B] dark:text-[#94A3B8]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="will_provide_content"
                        value={item.val}
                        checked={formData.will_provide_content === item.val}
                        onChange={() => onChange("will_provide_content", item.val)}
                        className="sr-only"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Section 07: Content Requirement ────────────────────────── */}
      <div className="space-y-5 pt-2">
        <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100 dark:border-[#1E293B]">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-500/25 flex items-center justify-center font-mono font-semibold text-xs shrink-0">
            07
          </div>
          <div>
            <h3 className="text-xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Content Requirement
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              Outline page hierarchy, content authorship, and navigational structure.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200">
              Content will be provided by:
            </Label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { label: "Client", value: "Client" },
                { label: "Our Team (Additional Charges)", value: "Our Team (Additional Charges)" },
                { label: "Partial (Client + Our Team)", value: "Partial (Client + Our Team)" },
              ].map((prov) => (
                <label
                  key={prov.value}
                  className={`flex items-center gap-2.5 p-3.5 rounded-xl border cursor-pointer transition-colors text-xs font-medium ${
                    formData.content_provider === prov.value
                      ? "bg-emerald-50/80 dark:bg-emerald-500/12 border-[#10B981] text-emerald-950 dark:text-emerald-200 shadow-xs"
                      : "bg-white dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#1E293B] hover:border-slate-300 dark:hover:border-slate-600 text-[#0F172A] dark:text-[#F8FAFC]"
                  }`}
                >
                  <input
                    type="radio"
                    name="content_provider"
                    value={prov.value}
                    checked={formData.content_provider === prov.value}
                    onChange={() => onChange("content_provider", prov.value)}
                    className="accent-[#059669]"
                  />
                  <span>{prov.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="pages_required" className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <FileCode className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
              Pages / Sections Required <span className="text-xs text-[#64748B] dark:text-[#94A3B8] font-normal">(Optional)</span>
            </Label>
            <Textarea
              id="pages_required"
              name="pages_required"
              rows={3}
              placeholder="Please list the pages or sections you want in your website…"
              value={formData.pages_required || ""}
              onChange={(e) => onChange("pages_required", e.target.value)}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#94A3B8] resize-y focus-visible:outline-none focus-visible:border-[#059669] dark:focus-visible:border-[#10B981] focus-visible:ring-4 focus-visible:ring-emerald-500/15"
            />
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              Example: Home, About, Services, Case Studies, Portfolio Gallery, Blog, Booking, Contact Form.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
