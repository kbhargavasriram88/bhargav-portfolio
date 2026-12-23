"use client";

import React from "react";
import { Check, Wrench } from "lucide-react";
import type { CreativeToolItem } from "@/lib/creative/types";
import { pickLocalized } from "@/lib/i18n/creative";
import { useCreativeLanguage } from "./CreativeLanguageProvider";
import { CreativeCard, CreativeContainer, CreativeSectionHeading } from "./CreativeUI";

export function CreativeSkills({ tools }: { tools: CreativeToolItem[] }) {
  const { lang, t } = useCreativeLanguage();
  const confirmedTools = tools.filter((tool) => tool.confirmed);

  return (
    <section id="skills" className="py-12 sm:py-16">
      <CreativeContainer className="space-y-10">
        <CreativeSectionHeading
          badge={t.skills.badge}
          title={t.skills.title}
          subtitle={t.skills.subtitle}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {t.skills.categories.map((cat) => (
            <CreativeCard key={cat.id} className="space-y-4">
              <h3 className="cm-heading text-lg font-bold text-[var(--cm-text)]">
                {cat.title}
              </h3>
              <ul className="space-y-2">
                {cat.items.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2 text-sm text-[var(--cm-text-secondary)]"
                  >
                    <Check
                      className="h-4 w-4 shrink-0 text-[var(--cm-accent-cyan)]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </CreativeCard>
          ))}
        </div>

        {/* Editing Software & Tools */}
        <div className="space-y-4">
          <div className="space-y-1">
            <h3 className="cm-heading text-xl font-bold text-[var(--cm-text)]">
              {t.skills.toolsTitle}
            </h3>
            <p className="text-sm text-[var(--cm-text-secondary)]">
              {t.skills.toolsSubtitle}
            </p>
          </div>

          {confirmedTools.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {confirmedTools.map((tool) => (
                <CreativeCard key={tool.id} className="p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-[var(--cm-accent-cyan)]">
                    {tool.category}
                  </p>
                  <p className="cm-heading text-base font-bold text-[var(--cm-text)]">
                    {tool.name}
                  </p>
                  <p className="text-xs text-[var(--cm-text-secondary)]">
                    {pickLocalized(tool.description, lang)}
                  </p>
                </CreativeCard>
              ))}
            </div>
          ) : (
            <CreativeCard className="p-5 flex items-center gap-3 text-sm text-[var(--cm-text-secondary)]">
              <Wrench className="h-4 w-4 shrink-0 text-[var(--cm-accent-cyan)]" aria-hidden="true" />
              <span>{t.skills.toolsEmpty}</span>
            </CreativeCard>
          )}
        </div>
      </CreativeContainer>
    </section>
  );
}
