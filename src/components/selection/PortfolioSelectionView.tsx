"use client";

import React, { useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Code2,
  Cpu,
  Film,
  Globe,
  Layers,
  Play,
  Terminal,
  Wand2,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

type Lang = "en" | "te";

const SELECTION_COPY: Record<
  Lang,
  {
    brand: string;
    headline: string;
    supporting: string;
    question: string;
    philosophy: string;
    dev: {
      brand: string;
      title: string;
      description: string;
      cta: string;
      tags: string[];
    };
    creative: {
      brand: string;
      title: string;
      description: string;
      cta: string;
      tags: string[];
    };
  }
> = {
  en: {
    brand: "BHARGAVA SRI RAM",
    headline: "Two Passions. One Vision.",
    supporting: "Building digital experiences. Creating visual stories.",
    question: "Which portfolio would you like to explore?",
    philosophy: "Learn • Build • Innovate • Create",
    dev: {
      brand: "Developer Portfolio",
      title: "Full-Stack Developer & AI/ML Enthusiast",
      description:
        "Explore my technical skills, software projects, AI/ML work and website development services.",
      cta: "Explore Developer Portfolio",
      tags: ["Next.js & React", "AI / ML", "Full-Stack Systems"],
    },
    creative: {
      brand: "Bhargava Sri Ram — Video Editor",
      title: "Video Editor & Creative Content Creator",
      description:
        "Explore my video editing projects, motion graphics, thumbnails, visual storytelling and creative services.",
      cta: "Explore Video Editor Portfolio",
      tags: ["Video Editing", "Motion Graphics", "Thumbnails & Design"],
    },
  },
  te: {
    brand: "భార్గవ్ శ్రీ రామ్",
    headline: "రెండు అభిరుచులు. ఒకే దృక్పథం.",
    supporting: "డిజిటల్ అనుభవాలను నిర్మించడం. దృశ్య కథలను సృష్టించడం.",
    question: "మీరు ఏ పోర్ట్‌ఫోలియోను చూడాలనుకుంటున్నారు?",
    philosophy: "నేర్చుకోండి • నిర్మించండి • ఆవిష్కరించండి • సృష్టించండి",
    dev: {
      brand: "డెవలపర్ పోర్ట్‌ఫోలియో",
      title: "ఫుల్-స్టాక్ డెవలపర్ & AI/ML ఆసక్తిపరుడు",
      description:
        "నా సాంకేతిక నైపుణ్యాలు, సాఫ్ట్‌వేర్ ప్రాజెక్టులు, AI/ML పనులు మరియు వెబ్‌సైట్ డెవలప్‌మెంట్ సేవలను చూడండి.",
      cta: "డెవలపర్ పోర్ట్‌ఫోలియో చూడండి",
      tags: ["Next.js & React", "AI / ML", "ఫుల్-స్టాక్ సిస్టమ్స్"],
    },
    creative: {
      brand: "భార్గవ్ శ్రీ రామ్ — వీడియో ఎడిటర్",
      title: "వీడియో ఎడిటర్ & క్రియేటివ్ కంటెంట్ క్రియేటర్",
      description:
        "నా వీడియో ఎడిటింగ్ ప్రాజెక్టులు, మోషన్ గ్రాఫిక్స్, థంబ్‌నెయిల్స్, విజువల్ స్టోరీటెల్లింగ్ మరియు క్రియేటివ్ సేవలను చూడండి.",
      cta: "వీడియో ఎడిటర్ పోర్ట్‌ఫోలియో చూడండి",
      tags: ["వీడియో ఎడిటింగ్", "మోషన్ గ్రాఫిక్స్", "థంబ్‌నెయిల్స్ & డిజైన్"],
    },
  },
};

const LANG_EVENT = "creative-lang-change";

function subscribeLang(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(LANG_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LANG_EVENT, callback);
  };
}

function getLangSnapshot(): Lang {
  try {
    const saved = localStorage.getItem("creative_lang");
    return saved === "te" ? "te" : "en";
  } catch {
    return "en";
  }
}

export function PortfolioSelectionView() {
  const lang = useSyncExternalStore<Lang>(subscribeLang, getLangSnapshot, () => "en");

  const toggleLanguage = (next: Lang) => {
    try {
      localStorage.setItem("creative_lang", next);
      window.dispatchEvent(new Event(LANG_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  const t = SELECTION_COPY[lang];

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#fafafa] text-[#171717] dark:bg-[#141415] dark:text-[#ededed]">
      {/* Top Bar */}
      <header className="w-full border-b border-black/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center">
            <span className="text-sm sm:text-base font-medium tracking-tight text-[#171717] dark:text-[#ededed]">
              {t.brand}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div
              role="group"
              aria-label="Language switch"
              className="inline-flex items-center rounded-lg border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] p-0.5 text-xs font-medium"
            >
              <button
                type="button"
                onClick={() => toggleLanguage("en")}
                aria-pressed={lang === "en"}
                className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                  lang === "en"
                    ? "bg-[#171717] text-white dark:bg-[#ededed] dark:text-[#141415]"
                    : "text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed]"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => toggleLanguage("te")}
                aria-pressed={lang === "te"}
                className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                  lang === "te"
                    ? "bg-[#171717] text-white dark:bg-[#ededed] dark:text-[#141415]"
                    : "text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed]"
                }`}
              >
                తెలుగు
              </button>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col justify-center container mx-auto px-4 sm:px-6 py-12 md:py-16">
        {/* Hero Intro */}
        <div className="mx-auto max-w-2xl text-center space-y-3 mb-10 md:mb-12">
          <p className="text-xs font-mono text-[#737373] dark:text-[#85858b]">
            {t.brand}
          </p>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-medium tracking-[-0.02em] text-[#171717] dark:text-[#ededed]">
            {t.headline}
          </h1>
          <p className="text-base sm:text-lg text-[#525252] dark:text-[#a1a1a6]">
            {t.supporting}
          </p>
          <p className="pt-1 text-sm text-[#737373] dark:text-[#85858b]">
            {t.question}
          </p>
        </div>

        {/* Split-Screen Portfolio Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto w-full items-stretch">
          {/* Card 1 — Developer Portfolio (Graphite + Emerald) */}
          <Link
            href="/portfolio"
            aria-label={`${t.dev.brand} — ${t.dev.cta}`}
            className="group flex flex-col justify-between rounded-2xl border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6 sm:p-8 shadow-[0_1px_2px_rgba(0,0,0,0.05)] dark:shadow-none transition-colors duration-150 hover:border-[#059669]/40 dark:hover:border-[#10b981]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#141415]"
          >
            <div className="space-y-6">
              {/* Top Meta + Icons */}
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-mono font-medium text-[#059669] dark:text-[#10b981]">
                  <Terminal className="w-4 h-4" strokeWidth={1.5} />
                  {t.dev.brand}
                </span>
                <div className="flex items-center gap-2.5 text-[#737373] dark:text-[#85858b]">
                  <Code2 className="w-4 h-4" strokeWidth={1.5} />
                  <Cpu className="w-4 h-4" strokeWidth={1.5} />
                  <Globe className="w-4 h-4" strokeWidth={1.5} />
                </div>
              </div>

              {/* Code Editor Preview */}
              <div
                aria-hidden="true"
                className="rounded-xl border border-black/[0.08] dark:border-white/[0.08] bg-[#141415] text-[#ededed] p-4 font-mono text-xs"
              >
                <div className="flex items-center justify-between mb-3 text-[11px] text-[#85858b]">
                  <span>portfolio.ts</span>
                  <span className="tabular-nums">01</span>
                </div>
                <div className="space-y-1 leading-relaxed">
                  <p>
                    <span className="text-[#10b981]">const</span>{" "}
                    <span className="text-[#ededed]">stack</span> = [
                    <span className="text-[#a1a1a6]">&quot;Next.js&quot;</span>,{" "}
                    <span className="text-[#a1a1a6]">&quot;AI/ML&quot;</span>];
                  </p>
                  <p className="text-[#85858b]">
                    {"//"} Scalable web apps &amp; intelligent systems
                  </p>
                </div>
              </div>

              {/* Title & Description */}
              <div className="space-y-2">
                <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-[#171717] dark:text-[#ededed]">
                  {t.dev.title}
                </h2>
                <p className="text-sm text-[#525252] dark:text-[#a1a1a6] leading-relaxed">
                  {t.dev.description}
                </p>
              </div>

              {/* Tags */}
              <div className="flex flex-wrap gap-2">
                {t.dev.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] px-2.5 py-1 text-xs font-normal text-[#525252] dark:text-[#a1a1a6]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* CTA */}
            <div className="mt-6 pt-5 border-t border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between">
              <span className="inline-flex items-center gap-2 rounded-lg bg-[#059669] dark:bg-[#10b981] px-4 py-2.5 text-sm font-medium text-white dark:text-[#0b1210] transition-colors group-hover:bg-[#047857] dark:group-hover:bg-[#34d399]">
                {t.dev.cta}
                <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none" strokeWidth={1.5} />
              </span>
            </div>
          </Link>

          {/* Card 2 — Video Editor Portfolio (Ink + Cyan) */}
          <Link
            href="/video-editor"
            aria-label={`${t.creative.brand} — ${t.creative.cta}`}
            className="group flex flex-col justify-between rounded-2xl border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#11141c] p-6 sm:p-8 shadow-[0_1px_2px_rgba(0,0,0,0.05)] dark:shadow-none transition-colors duration-150 hover:border-[#0891b2]/40 dark:hover:border-[#22d3ee]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#141415]"
          >
            <div className="space-y-6">
              {/* Top Meta + Icons */}
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-mono font-medium text-[#0891b2] dark:text-[#22d3ee]">
                  <Film className="w-4 h-4" strokeWidth={1.5} />
                  {t.creative.brand}
                </span>
                <div className="flex items-center gap-2.5 text-[#737373] dark:text-[#7a8296]">
                  <Play className="w-4 h-4" strokeWidth={1.5} />
                  <Wand2 className="w-4 h-4" strokeWidth={1.5} />
                  <Layers className="w-4 h-4" strokeWidth={1.5} />
                </div>
              </div>

              {/* Video Editing Timeline Preview */}
              <div
                aria-hidden="true"
                className="rounded-xl border border-black/[0.08] dark:border-white/[0.08] bg-[#0b0d14] text-[#eef0f5] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-[#7a8296]">
                  <span className="text-[#22d3ee]">timeline_seq_01.prproj</span>
                  <span className="tabular-nums">00:24:12</span>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="w-6 text-[10px] font-mono text-[#7a8296]">V1</span>
                    <div className="h-3.5 w-1/3 rounded bg-[#1a1e28] border border-white/10" />
                    <div className="h-3.5 w-1/2 rounded bg-[#22d3ee]/25 border border-[#22d3ee]/40" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-6 text-[10px] font-mono text-[#7a8296]">A1</span>
                    <div className="h-3 w-full rounded bg-[#1a1e28] border border-white/10" />
                  </div>
                </div>
              </div>

              {/* Title & Description */}
              <div className="space-y-2">
                <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-[#171717] dark:text-[#eef0f5]">
                  {t.creative.title}
                </h2>
                <p className="text-sm text-[#525252] dark:text-[#a3a9b8] leading-relaxed">
                  {t.creative.description}
                </p>
              </div>

              {/* Tags */}
              <div className="flex flex-wrap gap-2">
                {t.creative.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#1a1e28] px-2.5 py-1 text-xs font-normal text-[#525252] dark:text-[#a3a9b8]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* CTA */}
            <div className="mt-6 pt-5 border-t border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between">
              <span className="inline-flex items-center gap-2 rounded-lg bg-[#0891b2] dark:bg-[#22d3ee] px-4 py-2.5 text-sm font-medium text-white dark:text-[#07080d] transition-colors group-hover:bg-[#0e7490] dark:group-hover:bg-[#67e8f9]">
                {t.creative.cta}
                <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none" strokeWidth={1.5} />
              </span>
            </div>
          </Link>
        </div>
      </main>

      {/* Footer Philosophy */}
      <footer className="w-full border-t border-black/[0.08] dark:border-white/[0.08] py-4 text-center">
        <p className="text-xs font-mono text-[#737373] dark:text-[#85858b]">
          {t.philosophy}
        </p>
      </footer>
    </div>
  );
}
