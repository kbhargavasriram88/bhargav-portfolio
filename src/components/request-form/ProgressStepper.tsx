"use client";

import React from "react";
import { Check } from "lucide-react";

export interface StepItem {
  number: string;
  stepIndex: number;
  title: string;
  subtitle: string;
}

export const FORM_STEPS: StepItem[] = [
  { number: "01", stepIndex: 1, title: "Client Info", subtitle: "Contact Details" },
  { number: "02", stepIndex: 2, title: "Business & Specs", subtitle: "Project Scope" },
  { number: "03", stepIndex: 3, title: "Features & Scope", subtitle: "Design & Tech" },
  { number: "04", stepIndex: 4, title: "Timeline & Budget", subtitle: "Domain & Terms" },
  { number: "05", stepIndex: 5, title: "Authorization", subtitle: "Sign & Submit" },
];

interface ProgressStepperProps {
  currentStep: number;
  completedSteps: number[];
  onStepClick: (step: number) => void;
}

export function ProgressStepper({
  currentStep,
  completedSteps,
  onStepClick,
}: ProgressStepperProps) {
  // Compute overall percentage
  const percentage = Math.round((currentStep / FORM_STEPS.length) * 100);

  return (
    <div className="w-full bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl p-4 sm:p-6 shadow-xs mb-8">
      {/* Top Header with Percentage */}
      <div className="flex items-center justify-between mb-4 sm:mb-5 px-1">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#059669] dark:bg-[#10B981]" />
          <span className="text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
            Progress
          </span>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums">
          <span className="text-[#64748B] dark:text-[#94A3B8]">Step {currentStep} of {FORM_STEPS.length}</span>
          <span className="text-[#CBD5E1] dark:text-[#334155]">•</span>
          <span className="font-semibold text-[#059669] dark:text-[#10B981]">{percentage}%</span>
        </div>
      </div>

      {/* Progress Bar Line */}
      <div className="w-full h-1.5 bg-[#F1F5F9] dark:bg-[#1E293B] rounded-full overflow-hidden mb-6">
        <div
          className="h-full bg-[#059669] dark:bg-[#10B981] transition-all duration-500 ease-out rounded-full"
          style={{ width: `${percentage}%` }}
          role="progressbar"
          aria-valuenow={percentage}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>

      {/* Stepper Nodes */}
      <div className="grid grid-cols-5 gap-1 sm:gap-2 relative">
        {FORM_STEPS.map((step) => {
          const isActive = currentStep === step.stepIndex;
          const isCompleted = completedSteps.includes(step.stepIndex);
          const isClickable = isCompleted || step.stepIndex <= currentStep;

          return (
            <button
              key={step.number}
              type="button"
              disabled={!isClickable}
              onClick={() => isClickable && onStepClick(step.stepIndex)}
              className={`flex flex-col items-center text-center group transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] rounded-xl p-1.5 sm:p-2 ${
                isClickable ? "cursor-pointer" : "cursor-not-allowed opacity-55"
              }`}
              aria-current={isActive ? "step" : undefined}
            >
              {/* Badge Icon */}
              <div
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center font-mono font-semibold text-xs sm:text-sm transition-all duration-150 ${
                  isActive
                    ? "bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#0B0F17] ring-4 ring-emerald-500/15"
                    : isCompleted
                    ? "bg-[#ECFDF5] dark:bg-emerald-500/15 text-[#059669] dark:text-[#10B981] border border-[#10B981]/40"
                    : "bg-[#F8FAFC] dark:bg-[#0F172A] text-[#64748B] dark:text-[#94A3B8] border border-[#E2E8F0] dark:border-[#1E293B]"
                }`}
              >
                {isCompleted ? (
                  <Check className="w-4 h-4 sm:w-4.5 sm:h-4.5 stroke-[2.5]" />
                ) : (
                  step.number
                )}
              </div>

              {/* Title & Subtitle */}
              <div className="mt-2 hidden md:flex flex-col items-center">
                <span
                  className={`text-xs leading-tight transition-colors ${
                    isActive
                      ? "font-bold text-[#059669] dark:text-[#10B981]"
                      : isCompleted
                      ? "font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
                      : "font-medium text-[#64748B] dark:text-[#94A3B8]"
                  }`}
                >
                  {step.title}
                </span>
                <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] font-normal leading-tight mt-0.5">
                  {step.subtitle}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
