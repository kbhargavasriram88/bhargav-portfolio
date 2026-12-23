"use client";

import React from "react";
import { useCreativeLanguage } from "./CreativeLanguageProvider";
import { CreativeCard, CreativeContainer, CreativeSectionHeading } from "./CreativeUI";

export function CreativeWorkflow() {
  const { t } = useCreativeLanguage();

  return (
    <section id="workflow" className="py-12 sm:py-16">
      <CreativeContainer className="space-y-8">
        <CreativeSectionHeading
          badge={t.workflow.badge}
          title={t.workflow.title}
          subtitle={t.workflow.subtitle}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {t.workflow.stages.map((stage) => (
            <CreativeCard key={stage.step} className="space-y-2.5 p-5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--cm-accent-cyan)] text-xs font-mono font-medium text-[var(--cm-accent-cyan-foreground)]">
                {stage.step}
              </span>
              <h3 className="cm-heading text-base font-bold text-[var(--cm-text)]">
                {stage.title}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--cm-text-secondary)] leading-relaxed">
                {stage.description}
              </p>
            </CreativeCard>
          ))}
        </div>
      </CreativeContainer>
    </section>
  );
}
