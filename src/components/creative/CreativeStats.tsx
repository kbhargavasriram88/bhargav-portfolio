"use client";

import React from "react";
import type { CreativeStatItem } from "@/lib/creative/types";
import { pickLocalized } from "@/lib/i18n/creative";
import { useCreativeLanguage } from "./CreativeLanguageProvider";
import { CreativeCard, CreativeContainer, CreativeSectionHeading } from "./CreativeUI";

export function CreativeStats({ stats }: { stats: CreativeStatItem[] }) {
  const { lang, t } = useCreativeLanguage();
  const verifiedStats = stats.filter((s) => s.verified && s.value.trim().length > 0);

  if (verifiedStats.length === 0) {
    return null;
  }

  return (
    <section aria-label={t.stats.title} className="py-10 sm:py-12">
      <CreativeContainer className="space-y-6">
        <CreativeSectionHeading badge={t.stats.badge} title={t.stats.title} />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {verifiedStats.map((stat) => (
            <CreativeCard key={stat.id} className="text-center p-5 space-y-1">
              <p className="cm-heading text-2xl sm:text-3xl font-medium text-[var(--cm-accent-cyan)]">
                {stat.value}
              </p>
              <p className="text-xs sm:text-sm font-medium text-[var(--cm-text-secondary)]">
                {pickLocalized(stat.label, lang)}
              </p>
            </CreativeCard>
          ))}
        </div>
      </CreativeContainer>
    </section>
  );
}
