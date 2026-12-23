"use client";

import React from "react";
import { User, Mail, Phone, MessageSquare, MapPin, Building, ShieldCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface StepClientInfoProps {
  formData: any;
  onChange: (field: string, value: any) => void;
  errors: Record<string, string>;
}

const INPUT_BASE =
  "h-11 rounded-xl border border-[#CBD5E1] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#94A3B8] transition-colors focus-visible:outline-none focus-visible:border-[#059669] dark:focus-visible:border-[#10B981] focus-visible:ring-4 focus-visible:ring-emerald-500/15";

const INPUT_ERROR =
  "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/15";

export function StepClientInfo({ formData, onChange, errors }: StepClientInfoProps) {
  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100 dark:border-[#1E293B]">
        <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-500/25 flex items-center justify-center font-mono font-semibold text-xs shrink-0">
          01
        </div>
        <div>
          <h3 className="text-xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Client Information
          </h3>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            Provide your primary contact details so I can reach out to discuss your project.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Full Name / Organization Name */}
        <div className="space-y-2">
          <Label htmlFor="client_name" className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <Building className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
            Full Name / Organization Name <span className="text-destructive">*</span>
          </Label>
          <Input
            id="client_name"
            name="client_name"
            type="text"
            placeholder="Enter your name or organization name"
            value={formData.client_name || ""}
            onChange={(e) => onChange("client_name", e.target.value)}
            className={`${INPUT_BASE} ${errors.client_name ? INPUT_ERROR : ""}`}
            autoFocus
          />
          {errors.client_name && (
            <p className="text-xs font-medium text-destructive">{errors.client_name}</p>
          )}
        </div>

        {/* Contact Person */}
        <div className="space-y-2">
          <Label htmlFor="contact_person" className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
            Contact Person <span className="text-destructive">*</span>
          </Label>
          <Input
            id="contact_person"
            name="contact_person"
            type="text"
            placeholder="Enter contact person name"
            value={formData.contact_person || ""}
            onChange={(e) => onChange("contact_person", e.target.value)}
            className={`${INPUT_BASE} ${errors.contact_person ? INPUT_ERROR : ""}`}
          />
          {errors.contact_person && (
            <p className="text-xs font-medium text-destructive">{errors.contact_person}</p>
          )}
        </div>

        {/* Email Address */}
        <div className="space-y-2">
          <Label htmlFor="email" className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
            Email Address <span className="text-destructive">*</span>
          </Label>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="Enter your email address"
            value={formData.email || ""}
            onChange={(e) => onChange("email", e.target.value)}
            className={`${INPUT_BASE} ${errors.email ? INPUT_ERROR : ""}`}
          />
          {errors.email && (
            <p className="text-xs font-medium text-destructive">{errors.email}</p>
          )}
        </div>

        {/* Phone Number */}
        <div className="space-y-2">
          <Label htmlFor="phone" className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
            Phone Number <span className="text-destructive">*</span>
          </Label>
          <Input
            id="phone"
            name="phone"
            type="tel"
            placeholder="Enter your phone number (e.g., +91 8332924488)"
            value={formData.phone || ""}
            onChange={(e) => onChange("phone", e.target.value)}
            className={`${INPUT_BASE} ${errors.phone ? INPUT_ERROR : ""}`}
          />
          {errors.phone && (
            <p className="text-xs font-medium text-destructive">{errors.phone}</p>
          )}
        </div>

        {/* WhatsApp Number (Optional) */}
        <div className="space-y-2">
          <Label htmlFor="whatsapp" className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
            WhatsApp Number <span className="text-xs text-[#64748B] dark:text-[#94A3B8] font-normal">(Optional)</span>
          </Label>
          <Input
            id="whatsapp"
            name="whatsapp"
            type="tel"
            placeholder="Enter WhatsApp number (e.g., +91 8332924488)"
            value={formData.whatsapp || ""}
            onChange={(e) => onChange("whatsapp", e.target.value)}
            className={INPUT_BASE}
          />
        </div>

        {/* Address (Optional) */}
        <div className="space-y-2">
          <Label htmlFor="address" className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
            Location / City / Address <span className="text-xs text-[#64748B] dark:text-[#94A3B8] font-normal">(Optional)</span>
          </Label>
          <Input
            id="address"
            name="address"
            type="text"
            placeholder="Enter your city or business location"
            value={formData.address || ""}
            onChange={(e) => onChange("address", e.target.value)}
            className={INPUT_BASE}
          />
        </div>
      </div>
    </div>
  );
}
