"use client";

import React from "react";
import type { CreativeRequestServiceId } from "@/lib/creative/request-validation";
import type { CreativeRequestDictionary } from "@/lib/i18n/creative/request";

export type ServiceReqMap = Record<string, string | number | undefined>;

interface FieldDef {
  key: string;
  type: "text" | "number" | "select" | "textarea";
  options?: string[];
}

const SERVICE_FIELD_CONFIG: Record<CreativeRequestServiceId, FieldDef[]> = {
  "short-form": [
    { key: "numberOfVideos", type: "number" },
    { key: "rawFootageDuration", type: "text" },
    { key: "expectedFinalDuration", type: "text" },
    { key: "aspectRatio", type: "select", options: ["9:16", "1:1", "4:5", "16:9", "other"] },
    { key: "captionLanguage", type: "select", options: ["English", "Telugu", "Tenglish", "Other"] },
    { key: "captionStyle", type: "text" },
    { key: "motionGraphicsNeeds", type: "text" },
    { key: "backgroundMusicNeeds", type: "text" },
    { key: "thumbnailNeeded", type: "select", options: ["yes", "no", "maybe"] },
  ],
  "long-form": [
    { key: "numberOfVideos", type: "number" },
    { key: "rawFootageDuration", type: "text" },
    { key: "expectedFinalDuration", type: "text" },
    { key: "contentCategory", type: "text" },
    { key: "bRollNeeds", type: "text" },
    { key: "captionLanguage", type: "select", options: ["English", "Telugu", "Tenglish", "Other"] },
    { key: "motionGraphicsNeeds", type: "text" },
    { key: "audioCleanupNeeded", type: "select", options: ["yes", "no"] },
    { key: "introOutroNeeded", type: "select", options: ["yes", "no"] },
    { key: "thumbnailNeeded", type: "select", options: ["yes", "no", "maybe"] },
  ],
  "motion-graphics": [
    { key: "animationType", type: "text" },
    { key: "approxDuration", type: "text" },
    { key: "brandingAssetsAvailable", type: "select", options: ["yes", "no", "partial"] },
    { key: "aspectRatio", type: "select", options: ["16:9", "9:16", "1:1", "4:5", "other"] },
    { key: "expectedDeliverables", type: "textarea" },
  ],
  "thumbnail-design": [
    { key: "numberOfThumbnails", type: "number" },
    { key: "videoTitleForThumbnail", type: "text" },
    { key: "thumbnailHeadline", type: "text" },
    { key: "preferredDesignStyle", type: "text" },
    { key: "brandColors", type: "text" },
    { key: "outputDimensions", type: "text" },
  ],
  "graphic-design": [
    { key: "designType", type: "text" },
    { key: "numberOfDesigns", type: "number" },
    { key: "carouselSlideCount", type: "number" },
    { key: "brandColors", type: "text" },
    { key: "outputDimensions", type: "text" },
    { key: "textContentSummary", type: "textarea" },
  ],
  "audio-enhancement": [
    { key: "audioDuration", type: "text" },
    { key: "audioType", type: "text" },
    { key: "noiseReductionNeeds", type: "text" },
    { key: "voicePreservationNeeds", type: "text" },
    { key: "audioBalancingNeeds", type: "text" },
    { key: "expectedOutputFormat", type: "text" },
  ],
  "captions-subtitles": [
    { key: "rawFootageDuration", type: "text" },
    { key: "spokenLanguage", type: "select", options: ["English", "Telugu", "Tenglish", "Other"] },
    { key: "captionLanguage", type: "select", options: ["English", "Telugu", "Tenglish", "Other"] },
    { key: "captionStyle", type: "text" },
    { key: "subtitleFormat", type: "text" },
    { key: "keywordHighlighting", type: "select", options: ["yes", "no"] },
  ],
  "complete-creator-package": [
    { key: "shortFormCount", type: "number" },
    { key: "longFormCount", type: "number" },
    { key: "thumbnailCount", type: "number" },
    { key: "graphicCount", type: "number" },
    { key: "contentFrequency", type: "text" },
    { key: "targetPlatforms", type: "text" },
  ],
  "custom-project": [{ key: "customDeliverables", type: "textarea" }],
};

export function ServiceConditionalFields({
  primaryService,
  values,
  onChange,
  dict,
}: {
  primaryService: CreativeRequestServiceId;
  values: ServiceReqMap;
  onChange: (key: string, val: string | number | undefined) => void;
  dict: CreativeRequestDictionary;
}) {
  const fields = SERVICE_FIELD_CONFIG[primaryService] || [];
  if (fields.length === 0) return null;

  const inputClass =
    "w-full rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3.5 py-2 text-sm text-[var(--cm-text)] placeholder:text-[var(--cm-text-secondary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cm-focus-ring)]";

  return (
    <div className="pt-4 border-t border-[var(--cm-border)] space-y-4">
      <h3 className="cm-heading text-base font-bold text-[var(--cm-accent-cyan)]">
        {dict.step3.conditionalTitle} — {dict.serviceLabels[primaryService]}
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {fields.map((field) => {
          const id = `cond-${field.key}`;
          const label = dict.step3.fields[field.key] || field.key;
          const val = values[field.key] ?? "";

          if (field.type === "textarea") {
            return (
              <div key={field.key} className="sm:col-span-2 space-y-1.5">
                <label htmlFor={id} className="block text-xs font-semibold text-[var(--cm-text)]">
                  {label}
                </label>
                <textarea
                  id={id}
                  rows={3}
                  value={String(val)}
                  onChange={(e) => onChange(field.key, e.target.value)}
                  className={inputClass}
                />
              </div>
            );
          }

          if (field.type === "select" && field.options) {
            return (
              <div key={field.key} className="space-y-1.5">
                <label htmlFor={id} className="block text-xs font-semibold text-[var(--cm-text)]">
                  {label}
                </label>
                <select
                  id={id}
                  value={String(val)}
                  onChange={(e) => onChange(field.key, e.target.value)}
                  className={inputClass}
                >
                  <option value="">—</option>
                  {field.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            );
          }

          return (
            <div key={field.key} className="space-y-1.5">
              <label htmlFor={id} className="block text-xs font-semibold text-[var(--cm-text)]">
                {label}
              </label>
              <input
                id={id}
                type={field.type}
                min={field.type === "number" ? 1 : undefined}
                max={field.type === "number" ? 500 : undefined}
                value={val}
                onChange={(e) => {
                  if (field.type === "number") {
                    const num = e.target.value === "" ? undefined : Number(e.target.value);
                    onChange(field.key, num);
                  } else {
                    onChange(field.key, e.target.value);
                  }
                }}
                className={inputClass}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
