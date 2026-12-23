"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useCreativeLanguage } from "./CreativeLanguageProvider";
import { CreativeContainer, CreativeSectionHeading } from "./CreativeUI";

export function CreativeFAQ() {
  const { t } = useCreativeLanguage();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="py-12 sm:py-16">
      <CreativeContainer className="space-y-8">
        <CreativeSectionHeading
          badge={t.faq.badge}
          title={t.faq.title}
          subtitle={t.faq.subtitle}
        />

        <div className="space-y-3 max-w-4xl">
          {t.faq.items.map((item, idx) => {
            const isOpen = openIndex === idx;
            const panelId = `creative-faq-panel-${idx}`;
            return (
              <div
                key={item.question}
                className="rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-surface)] overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm sm:text-base font-bold text-[var(--cm-text)] hover:bg-[var(--cm-hover-bg)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cm-focus-ring)]"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[var(--cm-accent-cyan)] transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div
                    id={panelId}
                    className="px-5 pb-4 pt-1 text-sm text-[var(--cm-text-secondary)] leading-relaxed border-t border-[var(--cm-border)]/60"
                  >
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </CreativeContainer>
    </section>
  );
}
