"use client";

import React, { useState } from "react";
import Image from "next/image";
import { SplitSquareHorizontal } from "lucide-react";
import type { CreativeBeforeAfterItem } from "@/lib/creative/types";
import { pickLocalized } from "@/lib/i18n/creative";
import { useCreativeLanguage } from "./CreativeLanguageProvider";
import { CreativeCard, CreativeContainer, CreativeSectionHeading } from "./CreativeUI";

function BeforeAfterComparisonCard({ item }: { item: CreativeBeforeAfterItem }) {
  const { lang, t } = useCreativeLanguage();
  const [mode, setMode] = useState<"side-by-side" | "tabs" | "slider">(
    item.mediaType === "image" ? "slider" : "side-by-side"
  );
  const [activeTab, setActiveTab] = useState<"before" | "after">("after");
  const [sliderPos, setSliderPos] = useState(50);

  const title = pickLocalized(item.title, lang);
  const description = pickLocalized(item.description, lang);

  return (
    <CreativeCard className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="cm-heading text-lg font-bold text-[var(--cm-text)]">{title}</h3>
          <p className="text-sm text-[var(--cm-text-secondary)] mt-1">{description}</p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-full border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] p-1 text-xs font-semibold self-start">
          {item.mediaType === "image" && (
            <button
              type="button"
              onClick={() => setMode("slider")}
              className={`rounded-full px-3 py-1 cursor-pointer ${
                mode === "slider"
                  ? "bg-[var(--cm-accent-cyan)] text-[#050B19]"
                  : "text-[var(--cm-text-secondary)]"
              }`}
            >
              {t.beforeAfter.sliderMode}
            </button>
          )}
          <button
            type="button"
            onClick={() => setMode("side-by-side")}
            className={`rounded-full px-3 py-1 cursor-pointer ${
              mode === "side-by-side"
                ? "bg-[var(--cm-accent-cyan)] text-[#050B19]"
                : "text-[var(--cm-text-secondary)]"
            }`}
          >
            {t.beforeAfter.sideBySide}
          </button>
          <button
            type="button"
            onClick={() => setMode("tabs")}
            className={`rounded-full px-3 py-1 cursor-pointer ${
              mode === "tabs"
                ? "bg-[var(--cm-accent-cyan)] text-[#050B19]"
                : "text-[var(--cm-text-secondary)]"
            }`}
          >
            {t.beforeAfter.tabMode}
          </button>
        </div>
      </div>

      {mode === "slider" && item.mediaType === "image" ? (
        <div className="space-y-3">
          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[var(--cm-border)] bg-[#050B19]">
            <Image src={item.afterUrl} alt={`${title} — ${t.beforeAfter.afterLabel}`} fill className="object-cover" />
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
            >
              <Image src={item.beforeUrl} alt={`${title} — ${t.beforeAfter.beforeLabel}`} fill className="object-cover" />
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={sliderPos}
            onChange={(e) => setSliderPos(Number(e.target.value))}
            aria-label="Comparison slider"
            className="w-full accent-[#22D3EE] cursor-pointer"
          />
        </div>
      ) : mode === "tabs" ? (
        <div className="space-y-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("before")}
              className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                activeTab === "before"
                  ? "bg-[var(--cm-accent-cyan)] text-white"
                  : "border border-[var(--cm-border)] text-[var(--cm-text-secondary)]"
              }`}
            >
              {t.beforeAfter.beforeLabel}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("after")}
              className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                activeTab === "after"
                  ? "bg-[var(--cm-accent-cyan)] text-[#050B19]"
                  : "border border-[var(--cm-border)] text-[var(--cm-text-secondary)]"
              }`}
            >
              {t.beforeAfter.afterLabel}
            </button>
          </div>
          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[var(--cm-border)] bg-[#050B19]">
            {item.mediaType === "image" ? (
              <Image
                src={activeTab === "before" ? item.beforeUrl : item.afterUrl}
                alt={title}
                fill
                className="object-cover"
              />
            ) : (
              <video
                key={activeTab}
                controls
                playsInline
                preload="metadata"
                className="h-full w-full object-contain"
              >
                <source src={activeTab === "before" ? item.beforeUrl : item.afterUrl} />
              </video>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { label: t.beforeAfter.beforeLabel, url: item.beforeUrl },
            { label: t.beforeAfter.afterLabel, url: item.afterUrl },
          ].map((panel) => (
            <div key={panel.label} className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--cm-text-secondary)]">
                {panel.label}
              </p>
              <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[var(--cm-border)] bg-[#050B19]">
                {item.mediaType === "image" ? (
                  <Image src={panel.url} alt={`${title} — ${panel.label}`} fill className="object-cover" />
                ) : (
                  <video controls playsInline preload="metadata" className="h-full w-full object-contain">
                    <source src={panel.url} />
                  </video>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {item.improvements.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs font-semibold text-[var(--cm-text-secondary)]">
            {t.beforeAfter.improvementsLabel}:
          </span>
          {item.improvements.map((imp) => (
            <span
              key={imp}
              className="rounded-full border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] px-2.5 py-0.5 text-xs text-[var(--cm-accent-cyan)]"
            >
              {imp}
            </span>
          ))}
        </div>
      )}
    </CreativeCard>
  );
}

export function CreativeBeforeAfter({ items }: { items: CreativeBeforeAfterItem[] }) {
  const { t } = useCreativeLanguage();
  const verifiedItems = items.filter((item) => item.permissionVerified);

  return (
    <section id="before-after" className="py-12 sm:py-16">
      <CreativeContainer className="space-y-8">
        <CreativeSectionHeading
          badge={t.beforeAfter.badge}
          title={t.beforeAfter.title}
          subtitle={t.beforeAfter.subtitle}
        />

        {verifiedItems.length > 0 ? (
          <div className="space-y-6">
            {verifiedItems.map((item) => (
              <BeforeAfterComparisonCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <CreativeCard className="p-6 sm:p-8 flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] text-[var(--cm-accent-cyan)]">
              <SplitSquareHorizontal className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h3 className="cm-heading text-lg font-bold text-[var(--cm-text)]">
                {t.beforeAfter.emptyTitle}
              </h3>
              <p className="text-sm text-[var(--cm-text-secondary)] max-w-2xl leading-relaxed">
                {t.beforeAfter.emptyDesc}
              </p>
            </div>
          </CreativeCard>
        )}
      </CreativeContainer>
    </section>
  );
}
