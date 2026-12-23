"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Copy, Check, ArrowLeft, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";

interface SuccessStateProps {
  referenceId: string;
  clientName: string;
  projectTitle: string;
  onReset: () => void;
}

export function SuccessState({
  referenceId,
  clientName,
  projectTitle,
  onReset,
}: SuccessStateProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyId = () => {
    navigator.clipboard.writeText(referenceId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const whatsappMessage = encodeURIComponent(
    `Hello Bhargava! I just submitted a website request for "${projectTitle}" (Ref: ${referenceId}). Would love to connect regarding the project.`
  );

  return (
    <div className="w-full max-w-2xl mx-auto rounded-3xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-6 sm:p-10 text-center shadow-sm dark:shadow-none space-y-6">
      {/* Success Icon */}
      <div className="mx-auto w-14 h-14 rounded-2xl bg-[#ECFDF5] dark:bg-emerald-500/12 border border-emerald-200/80 dark:border-emerald-500/25 flex items-center justify-center text-[#059669] dark:text-[#10B981]">
        <CheckCircle2 className="w-7 h-7" strokeWidth={1.75} />
      </div>

      {/* Heading & Subtitle */}
      <div className="space-y-2.5">
        <div className="inline-flex items-center px-3 py-1 rounded-full bg-[#ECFDF5] dark:bg-emerald-500/12 border border-emerald-200/80 dark:border-emerald-500/25 text-[#059669] dark:text-[#10B981] text-xs font-mono uppercase tracking-wider">
          Requirement Ingestion Complete
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
          Request Submitted
        </h2>
        <p className="text-sm text-[#475569] dark:text-[#94A3B8] max-w-md mx-auto leading-relaxed">
          Thank you, <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{clientName || "there"}</span>. I have received your specifications for <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">&ldquo;{projectTitle}&rdquo;</span> and will review your scope within 24 hours.
        </p>
      </div>

      {/* Reference ID Card */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A] p-4 max-w-md mx-auto flex items-center justify-between gap-3">
        <div className="text-left">
          <span className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] uppercase tracking-wider block">
            Project Reference ID
          </span>
          <span className="font-mono font-bold tracking-wider text-sm sm:text-base text-[#059669] dark:text-[#10B981]">
            {referenceId}
          </span>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleCopyId}
          className="rounded-xl text-xs h-8 px-3 border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111827] hover:border-[#10B981] cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 mr-1 text-[#059669] dark:text-[#10B981]" /> Copied
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 mr-1" /> Copy ID
            </>
          )}
        </Button>
      </div>

      {/* Action Buttons */}
      <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto">
        <Link
          href="/portfolio"
          className="w-full sm:w-auto flex-1 rounded-xl bg-[#059669] hover:bg-[#047857] dark:bg-[#10B981] dark:hover:bg-[#059669] text-white dark:text-[#0B0F17] font-medium shadow-sm inline-flex items-center justify-center h-11 px-5 text-sm transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Portfolio
        </Link>

        <a
          href={`https://wa.me/918332924488?text=${whatsappMessage}`}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full sm:w-auto flex-1 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] hover:border-[#10B981] text-[#059669] dark:text-[#10B981] font-medium inline-flex items-center justify-center h-11 px-5 text-sm transition-colors"
        >
          <MessageSquare className="w-4 h-4 mr-2" /> Chat on WhatsApp (+91 8332924488)
        </a>
      </div>

      <div className="pt-3 border-t border-slate-100 dark:border-[#1E293B]">
        <button
          type="button"
          onClick={onReset}
          className="text-xs text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors underline cursor-pointer"
        >
          Submit another project requirement
        </button>
      </div>
    </div>
  );
}
