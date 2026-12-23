"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { CreativePackageItem } from "@/lib/creative/types";
import { pickLocalized } from "@/lib/i18n/creative";
import { useCreativeLanguage } from "./CreativeLanguageProvider";
import { CreativeCard, CreativeContainer, CreativeSectionHeading } from "./CreativeUI";

export function CreativePricing({ packages }: { packages: CreativePackageItem[] }) {
  const { lang, t } = useCreativeLanguage();

  return (
    <section id="pricing" className="py-12 sm:py-16">
      <CreativeContainer className="space-y-8">
        <CreativeSectionHeading
          badge={t.pricing.badge}
          title={t.pricing.title}
          subtitle={t.pricing.subtitle}
        />

        <p className="rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] px-4 py-3 text-xs sm:text-sm text-[var(--cm-text-secondary)]">
          {t.pricing.notice}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {packages.map((pkg) => (
            <CreativeCard
              key={pkg.id}
              className={`flex flex-col justify-between space-y-5 ${
                pkg.featured ? "border-[var(--cm-accent-cyan)]/60" : ""
              }`}
            >
              <div className="space-y-3">
                {pkg.featured && (
                  <span className="inline-block rounded-full bg-[var(--cm-accent-cyan)]/15 border border-[var(--cm-accent-cyan)]/40 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--cm-accent-cyan)]">
                    {t.pricing.featuredBadge}
                  </span>
                )}
                <h3 className="cm-heading text-base font-bold text-[var(--cm-text)] leading-snug">
                  {pickLocalized(pkg.name, lang)}
                </h3>
                <p className="text-lg font-medium tabular-nums text-[var(--cm-accent-cyan)]">
                  {pickLocalized(pkg.pricingLabel, lang)}
                </p>
                <p className="text-xs sm:text-sm text-[var(--cm-text-secondary)] leading-relaxed">
                  {pickLocalized(pkg.description, lang)}
                </p>
              </div>

              <Link
                href={
                  pkg.category === "short-form" || pkg.category === "long-form"
                    ? `/video-editor/request-editing?service=${pkg.category}`
                    : pkg.category === "monthly"
                    ? "/video-editor/request-editing?service=complete-creator-package"
                    : "/video-editor/request-editing"
                }
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] px-4 py-2 text-xs font-bold text-[var(--cm-text)] hover:border-[var(--cm-accent-cyan)] hover:text-[var(--cm-accent-cyan)] transition-colors"
              >
                <span>{t.pricing.requestQuoteCta}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </CreativeCard>
          ))}
        </div>
      </CreativeContainer>
    </section>
  );
}
