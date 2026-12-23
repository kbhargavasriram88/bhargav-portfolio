"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Captions,
  Check,
  Clapperboard,
  Film,
  Image as ImageIcon,
  Layers,
  Palette,
  Volume2,
  Wand2,
} from "lucide-react";
import type { CreativeServiceItem } from "@/lib/creative/types";
import { pickLocalized } from "@/lib/i18n/creative";
import { useCreativeLanguage } from "./CreativeLanguageProvider";
import { CreativeCard, CreativeContainer, CreativeSectionHeading } from "./CreativeUI";

const SERVICE_ICONS = {
  clapperboard: Clapperboard,
  film: Film,
  wand: Wand2,
  image: ImageIcon,
  palette: Palette,
  volume: Volume2,
  captions: Captions,
  layers: Layers,
};

export function CreativeServices({
  services,
  showPageLink = true,
}: {
  services: CreativeServiceItem[];
  showPageLink?: boolean;
}) {
  const { lang, t } = useCreativeLanguage();

  return (
    <section id="services" className="py-12 sm:py-16">
      <CreativeContainer className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <CreativeSectionHeading
            badge={t.services.badge}
            title={t.services.title}
            subtitle={t.services.subtitle}
          />
          {showPageLink && (
            <Link
              href="/video-editor/services"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] px-4 py-2 text-sm font-semibold text-[var(--cm-accent-cyan)] hover:border-[var(--cm-accent-cyan)] transition-colors self-start sm:self-auto"
            >
              <span>{t.services.viewAllServices}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map((service) => {
            const Icon = SERVICE_ICONS[service.iconKey] || Film;
            return (
              <CreativeCard
                key={service.id}
                className="flex flex-col justify-between space-y-5 hover:border-[var(--cm-accent-cyan)]/60"
              >
                <div className="space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] text-[var(--cm-accent-cyan)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="cm-heading text-base font-bold text-[var(--cm-text)]">
                    {pickLocalized(service.title, lang)}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--cm-text-secondary)] leading-relaxed">
                    {pickLocalized(service.description, lang)}
                  </p>
                  <ul className="space-y-1.5 pt-1">
                    {service.deliverables.map((del) => {
                      const label = pickLocalized(del, lang);
                      return (
                        <li
                          key={label}
                          className="flex items-start gap-2 text-xs text-[var(--cm-text-secondary)]"
                        >
                          <Check
                            className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[var(--cm-accent-cyan)]"
                            aria-hidden="true"
                          />
                          <span>{label}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <Link
                  href={`/video-editor/request-editing?service=${encodeURIComponent(service.id === "creator-package" ? "complete-creator-package" : service.id)}`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--cm-accent-cyan)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cm-focus-ring)] rounded"
                >
                  <span>{t.services.requestQuoteCta}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </CreativeCard>
            );
          })}
        </div>
      </CreativeContainer>
    </section>
  );
}
