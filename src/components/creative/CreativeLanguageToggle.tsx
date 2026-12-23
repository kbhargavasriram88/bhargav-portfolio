"use client";

import React from "react";
import { useCreativeLanguage } from "./CreativeLanguageProvider";

export function CreativeLanguageToggle() {
  const { lang, setLang, t } = useCreativeLanguage();

  return (
    <div
      role="group"
      aria-label={t.controls.languageLabel}
      className="inline-flex items-center rounded-full border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] p-0.5 text-xs font-semibold"
    >
      <button
        type="button"
        onClick={() => setLang("en")}
        aria-pressed={lang === "en"}
        className={`rounded-full px-2.5 py-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cm-focus-ring)] ${
          lang === "en"
            ? "bg-[var(--cm-accent-cyan)] text-[#050B19] font-bold"
            : "text-[var(--cm-text-secondary)] hover:text-[var(--cm-text)]"
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang("te")}
        aria-pressed={lang === "te"}
        className={`rounded-full px-2.5 py-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cm-focus-ring)] ${
          lang === "te"
            ? "bg-[var(--cm-accent-cyan)] text-[#050B19] font-bold"
            : "text-[var(--cm-text-secondary)] hover:text-[var(--cm-text)]"
        }`}
      >
        తెలుగు
      </button>
    </div>
  );
}
