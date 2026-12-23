"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Clock, Film } from "lucide-react";
import type { CreativeShowreelConfig } from "@/lib/creative/types";
import { pickLocalized } from "@/lib/i18n/creative";
import { useCreativeLanguage } from "./CreativeLanguageProvider";
import { CreativeCard, CreativeContainer, CreativeSectionHeading } from "./CreativeUI";
import { CreativeVideoPlayer } from "./CreativeVideoPlayer";

export function CreativeShowreel({
  showreel,
}: {
  showreel: CreativeShowreelConfig | null;
}) {
  const { lang, t } = useCreativeLanguage();
  const isAvailable = Boolean(showreel?.enabled && showreel.videoUrl);

  return (
    <section id="showreel" className="py-12 sm:py-16">
      <CreativeContainer className="space-y-8">
        <CreativeSectionHeading
          badge={t.showreel.badge}
          title={
            isAvailable && showreel?.title
              ? pickLocalized(showreel.title, lang, t.showreel.title)
              : t.showreel.title
          }
          subtitle={
            isAvailable && showreel?.description
              ? pickLocalized(showreel.description, lang)
              : undefined
          }
        />

        {isAvailable && showreel ? (
          <div className="space-y-4">
            <CreativeVideoPlayer
              source={showreel.videoSource}
              url={showreel.videoUrl}
              title={pickLocalized(showreel.title, lang, t.showreel.title)}
              posterUrl={showreel.posterUrl}
              aspectRatio={showreel.aspectRatio}
              captionsUrl={showreel.captionsUrl}
            />
            {showreel.duration && (
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--cm-text-secondary)]">
                <Clock className="h-3.5 w-3.5 text-[var(--cm-accent-cyan)]" aria-hidden="true" />
                <span>
                  {t.showreel.durationLabel}: {showreel.duration}
                </span>
              </div>
            )}
          </div>
        ) : (
          <CreativeCard className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 p-6 sm:p-8">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] text-[var(--cm-accent-cyan)]">
                <Film className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h3 className="cm-heading text-lg sm:text-xl font-bold text-[var(--cm-text)]">
                  {t.showreel.comingSoonTitle}
                </h3>
                <p className="text-sm text-[var(--cm-text-secondary)] max-w-2xl leading-relaxed">
                  {t.showreel.comingSoonDesc}
                </p>
              </div>
            </div>
            <Link
              href="/video-editor/work"
              className="shrink-0 inline-flex items-center gap-2 rounded-full border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] px-4 py-2 text-sm font-semibold text-[var(--cm-accent-cyan)] hover:border-[var(--cm-accent-cyan)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cm-focus-ring)]"
            >
              <span>{t.showreel.exploreWorkCta}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </CreativeCard>
        )}
      </CreativeContainer>
    </section>
  );
}
