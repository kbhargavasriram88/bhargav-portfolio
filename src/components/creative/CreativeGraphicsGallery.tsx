"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Palette, X } from "lucide-react";
import type { CreativeGraphicItem } from "@/lib/creative/types";
import { pickLocalized } from "@/lib/i18n/creative";
import { useCreativeLanguage } from "./CreativeLanguageProvider";
import { CreativeCard, CreativeContainer, CreativeSectionHeading } from "./CreativeUI";

const GRAPHIC_CATEGORIES: Array<CreativeGraphicItem["category"]> = [
  "poster",
  "social-post",
  "carousel",
  "promotional",
  "educational",
  "banner",
];

export function CreativeGraphicsGallery({ items }: { items: CreativeGraphicItem[] }) {
  const { lang, t } = useCreativeLanguage();
  const [filter, setFilter] = useState<"all" | CreativeGraphicItem["category"]>("all");
  const [lightbox, setLightbox] = useState<{ item: CreativeGraphicItem; slide: number } | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const filtered = useMemo(
    () => (filter === "all" ? items : items.filter((item) => item.category === filter)),
    [items, filter]
  );

  useEffect(() => {
    if (!lightbox) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightbox(null);
        lastTriggerRef.current?.focus();
      } else if (e.key === "ArrowRight") {
        setLightbox((prev) =>
          prev
            ? {
                ...prev,
                slide: (prev.slide + 1) % prev.item.images.length,
              }
            : null
        );
      } else if (e.key === "ArrowLeft") {
        setLightbox((prev) =>
          prev
            ? {
                ...prev,
                slide: (prev.slide - 1 + prev.item.images.length) % prev.item.images.length,
              }
            : null
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightbox]);

  const closeModal = () => {
    setLightbox(null);
    lastTriggerRef.current?.focus();
  };

  return (
    <section className="py-12 sm:py-16">
      <CreativeContainer className="space-y-8">
        <CreativeSectionHeading
          badge={t.graphics.badge}
          title={t.graphics.title}
          subtitle={t.graphics.subtitle}
        />

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              filter === "all"
                ? "bg-[var(--cm-accent-cyan)] text-[#050B19]"
                : "border border-[var(--cm-border)] bg-[var(--cm-surface)] text-[var(--cm-text-secondary)]"
            }`}
          >
            {t.graphics.allFilter}
          </button>
          {GRAPHIC_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                filter === cat
                  ? "bg-[var(--cm-accent-cyan)] text-[#050B19]"
                  : "border border-[var(--cm-border)] bg-[var(--cm-surface)] text-[var(--cm-text-secondary)]"
              }`}
            >
              {t.graphics.categories[cat]}
            </button>
          ))}
        </div>

        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => {
              const title = pickLocalized(item.title, lang);
              const cover = item.images[0];
              if (!cover) return null;

              return (
                <CreativeCard key={item.id} className="p-0 overflow-hidden flex flex-col">
                  <button
                    type="button"
                    onClick={(e) => {
                      lastTriggerRef.current = e.currentTarget;
                      setLightbox({ item, slide: 0 });
                    }}
                    aria-label={title}
                    className="relative aspect-square w-full bg-[#050B19] overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cm-focus-ring)]"
                  >
                    <Image src={cover.url} alt={cover.alt || title} fill loading="lazy" className="object-cover" />
                    {item.images.length > 1 && (
                      <span className="absolute top-3 right-3 rounded-full bg-[#050B19]/85 px-2.5 py-1 text-[11px] font-bold text-[#22D3EE]">
                        {item.images.length}x
                      </span>
                    )}
                  </button>
                  <div className="p-4 space-y-1">
                    <span className="text-[11px] font-semibold text-[var(--cm-accent-cyan)]">
                      {t.graphics.categories[item.category]}
                    </span>
                    <h3 className="cm-heading text-base font-bold text-[var(--cm-text)]">{title}</h3>
                  </div>
                </CreativeCard>
              );
            })}
          </div>
        ) : (
          <CreativeCard className="p-8 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] text-[var(--cm-accent-cyan)]">
              <Palette className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="cm-heading text-lg font-bold text-[var(--cm-text)]">
              {t.graphics.emptyTitle}
            </h3>
            <p className="text-sm text-[var(--cm-text-secondary)] max-w-lg mx-auto">
              {t.graphics.emptyDesc}
            </p>
          </CreativeCard>
        )}
      </CreativeContainer>

      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={pickLocalized(lightbox.item.title, lang)}
          onClick={closeModal}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050B19]/90 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full rounded-2xl border border-[#24344D] bg-[#0B1426] p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-base font-bold text-[#F8FAFC]">
                {pickLocalized(lightbox.item.title, lang)}
                {lightbox.item.images.length > 1 &&
                  ` — ${t.graphics.slideLabel} ${lightbox.slide + 1}/${lightbox.item.images.length}`}
              </h3>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={closeModal}
                aria-label={t.controls.close}
                className="rounded-full border border-[#24344D] p-2 text-[#F8FAFC] hover:border-[#22D3EE] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="relative aspect-square max-h-[70vh] w-full overflow-hidden rounded-xl bg-black mx-auto">
              <Image
                src={lightbox.item.images[lightbox.slide].url}
                alt={lightbox.item.images[lightbox.slide].alt}
                fill
                className="object-contain"
              />
            </div>
            {lightbox.item.images.length > 1 && (
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setLightbox((prev) =>
                      prev
                        ? {
                            ...prev,
                            slide: (prev.slide - 1 + prev.item.images.length) % prev.item.images.length,
                          }
                        : null
                    )
                  }
                  aria-label={t.controls.previous}
                  className="rounded-full border border-[#24344D] p-2 text-[#F8FAFC] hover:border-[#22D3EE] cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setLightbox((prev) =>
                      prev
                        ? { ...prev, slide: (prev.slide + 1) % prev.item.images.length }
                        : null
                    )
                  }
                  aria-label={t.controls.next}
                  className="rounded-full border border-[#24344D] p-2 text-[#F8FAFC] hover:border-[#22D3EE] cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
