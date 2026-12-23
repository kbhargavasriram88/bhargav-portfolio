"use client";

import React, { useState } from "react";
import Image from "next/image";
import { AlertCircle, Loader2, Play } from "lucide-react";
import type { CreativeAspectRatio, CreativeVideoSource } from "@/lib/creative/types";
import { useCreativeLanguage } from "./CreativeLanguageProvider";

const ASPECT_CLASSES: Record<CreativeAspectRatio, string> = {
  "16:9": "aspect-video",
  "9:16": "aspect-[9/16] max-w-[340px] mx-auto",
  "1:1": "aspect-square max-w-[460px] mx-auto",
  "4:5": "aspect-[4/5] max-w-[400px] mx-auto",
};

function extractYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) {
      return parsed.pathname.slice(1) || null;
    }
    if (parsed.pathname.includes("/shorts/")) {
      return parsed.pathname.split("/shorts/")[1]?.split("/")[0] || null;
    }
    if (parsed.pathname.includes("/embed/")) {
      return parsed.pathname.split("/embed/")[1]?.split("/")[0] || null;
    }
    return parsed.searchParams.get("v");
  } catch {
    return null;
  }
}

export function CreativeVideoPlayer({
  source,
  url,
  title,
  posterUrl,
  aspectRatio = "16:9",
  captionsUrl,
}: {
  source: CreativeVideoSource;
  url?: string;
  title: string;
  posterUrl?: string;
  aspectRatio?: CreativeAspectRatio;
  captionsUrl?: string;
}) {
  const { t } = useCreativeLanguage();
  const [activated, setActivated] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  if (source === "none" || !url) {
    return null;
  }

  const ratioClass = ASPECT_CLASSES[aspectRatio] || "aspect-video";

  if (source === "youtube") {
    const ytId = extractYouTubeId(url);
    if (!ytId) {
      return (
        <div
          className={`${ratioClass} w-full rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] flex items-center justify-center p-6 text-center text-sm text-[var(--cm-text-secondary)]`}
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-[var(--cm-accent-cyan)]" aria-hidden="true" />
            {t.controls.mediaError}
          </span>
        </div>
      );
    }

    return (
      <div
        className={`${ratioClass} w-full relative overflow-hidden rounded-2xl border border-[var(--cm-border)] bg-[#050B19] shadow-[var(--cm-shadow-card)]`}
      >
        {!activated ? (
          <button
            type="button"
            onClick={() => setActivated(true)}
            aria-label={`${t.controls.playVideo}: ${title}`}
            className="group relative flex h-full w-full items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cm-focus-ring)]"
          >
            {posterUrl && (
              <Image
                src={posterUrl}
                alt={title}
                fill
                className="object-cover opacity-85 transition-opacity group-hover:opacity-100"
              />
            )}
            <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-[#22D3EE] text-[#050B19] shadow-lg transition-transform  motion-reduce:transition-none">
              <Play className="h-7 w-7 fill-current ml-0.5" aria-hidden="true" />
            </div>
          </button>
        ) : (
          <iframe
            title={title}
            src={`https://www.youtube-nocookie.com/embed/${ytId}?rel=0&autoplay=1`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
            className="h-full w-full border-0"
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={`${ratioClass} w-full relative overflow-hidden rounded-2xl border border-[var(--cm-border)] bg-[#050B19] shadow-[var(--cm-shadow-card)]`}
    >
      {isLoading && !hasError && (
        <div
          aria-live="polite"
          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#050B19]/70 text-xs text-[#F8FAFC] gap-2"
        >
          <Loader2 className="h-4 w-4 animate-spin text-[#22D3EE]" aria-hidden="true" />
          <span>{t.controls.loadingMedia}</span>
        </div>
      )}
      {hasError ? (
        <div className="flex h-full w-full items-center justify-center p-6 text-center text-sm text-[#94A3B8]">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-[#A855F7]" aria-hidden="true" />
            {t.controls.mediaError}
          </span>
        </div>
      ) : (
        <video
          controls
          playsInline
          preload="metadata"
          poster={posterUrl}
          onLoadStart={() => setIsLoading(true)}
          onCanPlay={() => setIsLoading(false)}
          onError={() => {
            setIsLoading(false);
            setHasError(true);
          }}
          className="h-full w-full object-contain bg-black"
        >
          <source src={url} />
          {captionsUrl && (
            <track kind="captions" src={captionsUrl} label="Captions" default />
          )}
        </video>
      )}
    </div>
  );
}
