import type { Metadata } from "next";
import { WebsiteRequestForm } from "@/components/request-form/WebsiteRequestForm";
import { DynamicOnboardingForm } from "@/components/onboarding/DynamicOnboardingForm";
import { isOnboardingV2EnabledFromEnv } from "@/lib/onboarding/feature-flags";
import { ShieldCheck, Clock, FileText, Phone, MessageSquare } from "lucide-react";

export const metadata: Metadata = {
  title: "Website Request Form | Bhargava Sri Ram",
  description:
    "Specify your custom website or web application requirements. Direct freelance client intake and proposal evaluation.",
};

export default async function RequestWebsitePage({
  searchParams,
}: {
  searchParams: Promise<{ package?: string }>;
}) {
  const resolvedParams = await searchParams;
  const initialPackage =
    typeof resolvedParams?.package === "string" ? resolvedParams.package : undefined;

  const useDynamicV2 = isOnboardingV2EnabledFromEnv();

  if (useDynamicV2) {
    return (
      <div className="min-h-screen py-6 sm:py-8 px-4 sm:px-6 lg:px-8 bg-[#F5F7F5] dark:bg-[#0E1613] text-[#172822] dark:text-[#F0F5F2]">
        <main className="max-w-[1320px] mx-auto">
          <DynamicOnboardingForm />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 bg-[#FAFAFA] dark:bg-[#0B0F17]">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Legacy Page Hero Header */}
        <header className="text-center space-y-4 pt-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/25 text-emerald-700 dark:text-emerald-400 text-xs font-mono uppercase tracking-wider">
            <span>Project Intake</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Website Request Form
          </h1>

          <p className="text-sm sm:text-base text-[#475569] dark:text-[#94A3B8] max-w-2xl mx-auto leading-relaxed">
            Have a project in mind? Fill out the form below and I will get back to you within 24 hours to discuss your requirements.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 pt-1 text-xs text-[#475569] dark:text-[#94A3B8] font-medium">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] shadow-xs">
              <Clock className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" strokeWidth={1.75} /> 24-Hour Scope Assessment
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] shadow-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" strokeWidth={1.75} /> Confidential &amp; Non-Binding
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] shadow-xs">
              <FileText className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" strokeWidth={1.75} /> Tailored Architecture Proposal
            </span>
          </div>

          <div className="pt-1 flex items-center justify-center">
            <div className="inline-flex flex-wrap items-center justify-center gap-2 sm:gap-3.5 py-2 px-4 rounded-full bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] text-xs text-[#0F172A] dark:text-[#F8FAFC] shadow-xs hover:shadow-sm transition-shadow">
              <span className="text-[#475569] dark:text-[#94A3B8] flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" strokeWidth={1.75} /> Quick Consultation:
              </span>
              <a href="tel:+918332924488" className="font-mono font-semibold tabular-nums text-[#059669] dark:text-[#10B981] hover:underline">
                +91 8332924488
              </a>
              <span className="text-[#CBD5E1] dark:text-[#334155]">•</span>
              <a
                href="https://wa.me/918332924488?text=Hi%20Bhargava%2C%20I%20have%20a%20query%20about%20a%20website%20project"
                target="_blank"
                rel="noreferrer"
                className="text-[#059669] dark:text-[#10B981] hover:underline font-medium inline-flex items-center gap-1"
              >
                <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.75} /> WhatsApp
              </a>
            </div>
          </div>
        </header>

        <main>
          <WebsiteRequestForm initialPackage={initialPackage} />
        </main>
      </div>
    </div>
  );
}
