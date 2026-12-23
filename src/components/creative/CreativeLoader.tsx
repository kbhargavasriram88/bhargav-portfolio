"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Film, Play } from "lucide-react";
import { useCreativeLanguage } from "./CreativeLanguageProvider";
import { CreativeWaveform } from "./CreativeUI";

const LOADER_SESSION_KEY = "creative_studio_loader_seen";

type LoaderPhase = "stage1" | "stage2" | "exiting" | "hidden";

export function CreativeLoader() {
  const { t } = useCreativeLanguage();
  const [phase, setPhase] = useState<LoaderPhase>("stage1");

  useEffect(() => {
    let exitTimer: ReturnType<typeof setTimeout> | undefined;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;

    try {
      const alreadySeen = sessionStorage.getItem(LOADER_SESSION_KEY) === "1";
      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (alreadySeen || prefersReduced) {
        sessionStorage.setItem(LOADER_SESSION_KEY, "1");
        hideTimer = setTimeout(() => setPhase("hidden"), 0);
        return () => {
          if (hideTimer) clearTimeout(hideTimer);
        };
      }
    } catch {
      // Ignore storage/media query errors
    }

    // Transition Stage 1 -> Stage 2 as soon as the client route has painted
    const rafId = window.requestAnimationFrame(() => {
      setPhase("stage2");
      try {
        sessionStorage.setItem(LOADER_SESSION_KEY, "1");
      } catch {
        // Ignore storage errors
      }
      exitTimer = setTimeout(() => {
        setPhase("exiting");
        hideTimer = setTimeout(() => {
          setPhase("hidden");
        }, 200);
      }, 280);
    });

    // Bounded fallback so optional assets or delayed frames never block interaction
    const maxFallbackTimer = setTimeout(() => {
      setPhase("hidden");
    }, 1200);

    return () => {
      if (rafId !== undefined) window.cancelAnimationFrame(rafId);
      if (exitTimer) clearTimeout(exitTimer);
      if (hideTimer) clearTimeout(hideTimer);
      clearTimeout(maxFallbackTimer);
    };
  }, []);

  const handleDismiss = () => {
    try {
      sessionStorage.setItem(LOADER_SESSION_KEY, "1");
    } catch {
      // Ignore storage errors
    }
    setPhase("exiting");
    setTimeout(() => setPhase("hidden"), 250);
  };

  if (phase === "hidden") {
    return null;
  }

  const isStage2 = phase === "stage2" || phase === "exiting";

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={isStage2 ? t.loader.stage2Status : t.loader.stage1Status}
      onClick={handleDismiss}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050B19] text-[#F8FAFC] px-4 transition-opacity duration-400 ${
        phase === "exiting" ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      {/* Ambient cyan/purple lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute top-1/4 left-1/4 h-72 w-72 rounded-full bg-[#22D3EE]/15 blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/4 h-72 w-72 rounded-full bg-[#A855F7]/18 blur-[120px]" />
      </div>

      {/* Center Rings & Icon */}
      <div className="relative flex flex-col items-center gap-6 z-10 max-w-sm w-full text-center">
        <div className="relative flex h-36 w-36 items-center justify-center">
          <div
            aria-hidden="true"
            className="cm-ring-cw absolute inset-0 rounded-full border-2 border-dashed border-[#22D3EE]/45"
          />
          <div
            aria-hidden="true"
            className="cm-ring-ccw absolute inset-3 rounded-full border border-dashed border-[#A855F7]/55"
          />
          <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-[#22D3EE]/50 bg-[#0B1426] shadow-[0_0_30px_rgba(34,211,238,0.28)]">
            {isStage2 ? (
              <CheckCircle2 className="h-9 w-9 text-[#22D3EE]" aria-hidden="true" />
            ) : (
              <Play className="h-8 w-8 text-[#22D3EE] fill-current ml-0.5" aria-hidden="true" />
            )}
          </div>
        </div>

        {/* Brand */}
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.18em] text-[#C4B5FD]">
            <Film className="h-3.5 w-3.5 text-[#22D3EE]" aria-hidden="true" />
            <span>{t.brand.name}</span>
          </div>
          <p className="text-base sm:text-lg font-bold tracking-tight text-[#F8FAFC]">
            {isStage2 ? t.loader.stage2Status : t.loader.stage1Status}
          </p>
          {isStage2 && (
            <p className="text-xs text-[#22D3EE] font-medium">
              {t.loader.entering}
            </p>
          )}
        </div>

        {/* Audio Waveform & Indeterminate Timeline Bar */}
        <div className="w-full space-y-3">
          <div className="flex justify-center">
            <CreativeWaveform bars={12} />
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#101E35] border border-[#24344D]">
            {isStage2 ? (
              <div className="h-full w-full rounded-full bg-gradient-to-r from-[#22D3EE] to-[#A855F7] transition-all duration-300" />
            ) : (
              <div className="cm-indeterminate-bar h-full w-1/3 rounded-full bg-gradient-to-r from-[#22D3EE] to-[#A855F7]" />
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleDismiss();
          }}
          className="text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] underline underline-offset-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] rounded px-2 py-1"
        >
          {t.loader.skip}
        </button>
      </div>
    </div>
  );
}
