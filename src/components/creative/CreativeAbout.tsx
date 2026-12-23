"use client";

import React from "react";
import { Compass, Layers, Wand2 } from "lucide-react";
import { useCreativeLanguage } from "./CreativeLanguageProvider";
import { CreativeCard, CreativeContainer, CreativeSectionHeading } from "./CreativeUI";

export function CreativeAbout() {
  const { t } = useCreativeLanguage();

  const cards = [
    {
      icon: Compass,
      title: t.about.journeyTitle,
      body: t.about.journeyBody,
    },
    {
      icon: Layers,
      title: t.about.approachTitle,
      body: t.about.approachBody,
    },
    {
      icon: Wand2,
      title: t.about.goalsTitle,
      body: t.about.goalsBody,
    },
  ];

  return (
    <section id="about" className="py-12 sm:py-16">
      <CreativeContainer className="space-y-8">
        <CreativeSectionHeading
          badge={t.about.badge}
          title={t.about.title}
          subtitle={t.about.intro}
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {cards.map((item) => {
            const Icon = item.icon;
            return (
              <CreativeCard key={item.title} className="space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] text-[var(--cm-accent-cyan)]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="cm-heading text-lg font-bold text-[var(--cm-text)]">
                  {item.title}
                </h3>
                <p className="text-sm text-[var(--cm-text-secondary)] leading-relaxed">
                  {item.body}
                </p>
              </CreativeCard>
            );
          })}
        </div>
      </CreativeContainer>
    </section>
  );
}
