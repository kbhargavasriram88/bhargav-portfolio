"use client";

import React from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight, Film, Play } from "lucide-react";
import type { CreativeContactConfig, CreativeShowreelConfig, CreativeToolItem } from "@/lib/creative/types";
import { pickLocalized } from "@/lib/i18n/creative";
import { useCreativeLanguage } from "./CreativeLanguageProvider";
import { CreativeContainer, CreativeTimeline, CreativeWaveform } from "./CreativeUI";

export function CreativeHero({
  showreel,
  tools,
  contact,
}: {
  showreel: CreativeShowreelConfig | null;
  tools: CreativeToolItem[];
  contact: CreativeContactConfig;
}) {
  const { lang, t } = useCreativeLanguage();
  const hasShowreel = Boolean(showreel?.enabled && showreel.videoUrl);
  const confirmedTools = tools.filter((tool) => tool.confirmed);

  return (
    <section
      id="hero"
      className="relative py-16 sm:py-20 lg:py-24 border-b border-[var(--cm-border)]"
    >
      <CreativeContainer>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Content */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3 py-1 text-xs font-mono text-[var(--cm-accent-cyan)]">
                <Film className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                <span>{t.hero.badge}</span>
              </span>

              {contact.availabilityConfirmed && contact.availabilityLabel && (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface)] px-2.5 py-1 text-xs font-mono text-[var(--cm-text-secondary)]">
                  <span className="h-2 w-2 rounded-full bg-[#16a34a] dark:bg-[#4cc38a]" aria-hidden="true" />
                  {pickLocalized(contact.availabilityLabel, lang)}
                </span>
              )}
            </div>

            <div className="space-y-3">
              <p className="text-xs sm:text-sm font-mono text-[var(--cm-text-secondary)]">
                {t.brand.name}
              </p>
              <h1 className="cm-heading text-3xl sm:text-5xl lg:text-6xl font-medium tracking-[-0.025em] text-[var(--cm-text)] leading-[1.06]">
                {t.hero.headline}
              </h1>
              <p className="text-lg sm:text-xl font-medium text-[var(--cm-accent-cyan)]">
                {t.hero.supportingHeadline}
              </p>
              <p className="text-sm sm:text-base text-[var(--cm-text-secondary)] max-w-2xl leading-relaxed">
                {t.hero.description}
              </p>
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/video-editor/work"
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--cm-accent-cyan)] px-5 py-2.5 text-sm font-medium text-[var(--cm-accent-cyan-foreground)] hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cm-focus-ring)]"
              >
                <span>{t.hero.primaryCta}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </Link>

              <Link
                href="/video-editor/request-editing"
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface)] px-5 py-2.5 text-sm font-medium text-[var(--cm-text)] hover:bg-[var(--cm-hover-bg)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cm-focus-ring)]"
              >
                <span>{t.hero.secondaryCta}</span>
              </Link>

              {hasShowreel && (
                <Link
                  href="/video-editor#showreel"
                  className="inline-flex items-center gap-2 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] px-4 py-2.5 text-sm font-medium text-[var(--cm-accent-cyan)] hover:bg-[var(--cm-hover-bg)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cm-focus-ring)]"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>{t.hero.showreelCta}</span>
                </Link>
              )}
            </div>

            {/* Verified Software Badges & Socials (only when confirmed) */}
            {(confirmedTools.length > 0 || contact.socialLinks.length > 0) && (
              <div className="pt-2 flex flex-wrap items-center gap-2">
                {confirmedTools.map((tool) => (
                  <span
                    key={tool.id}
                    className="rounded-md border border-[var(--cm-border)] bg-[var(--cm-surface)] px-2.5 py-1 text-xs font-normal text-[var(--cm-text-secondary)]"
                  >
                    {tool.name}
                  </span>
                ))}
                {contact.socialLinks.map((social) => (
                  <Link
                    key={social.href}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-md border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] px-2.5 py-1 text-xs font-medium text-[var(--cm-accent-cyan)] hover:underline"
                  >
                    {social.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Right Visual Composition */}
          <div className="lg:col-span-5 space-y-4">
            <CreativeTimeline
              title={t.hero.timelineTitle}
              status={t.hero.timelineStatus}
            />
            <div className="rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-surface)] p-4 flex items-center justify-between gap-4 shadow-[var(--cm-shadow-card)]">
              <div className="min-w-0">
                <p className="text-xs font-mono text-[var(--cm-accent-cyan)]">
                  {t.brand.shortName}
                </p>
                <p className="text-xs text-[var(--cm-text-secondary)] mt-0.5 truncate">
                  {t.brand.philosophy}
                </p>
              </div>
              <CreativeWaveform className="shrink-0" bars={10} />
            </div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="mt-12 flex justify-center">
          <Link
            href="/video-editor#showreel"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--cm-text-secondary)] hover:text-[var(--cm-accent-cyan)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cm-focus-ring)] rounded-md px-3 py-1"
          >
            <span>{t.hero.scrollHint}</span>
            <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          </Link>
        </div>
      </CreativeContainer>
    </section>
  );
}
