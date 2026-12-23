"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Image as ImageIcon, Maximize2, X } from "lucide-react";
import type { CreativeThumbnailItem } from "@/lib/creative/types";
import { pickLocalized } from "@/lib/i18n/creative";
import { useCreativeLanguage } from "./CreativeLanguageProvider";
import { CreativeCard, CreativeContainer, CreativeSectionHeading } from "./CreativeUI";

export function CreativeThumbnailGallery({ items }: { items: CreativeThumbnailItem[] }) {
  const { lang, t } = useCreativeLanguage();
  const [selected, setSelected] = useState<CreativeThumbnailItem | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!selected) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelected(null);
        lastTriggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected]);

  const closeModal = () => {
    setSelected(null);
    lastTriggerRef.current?.focus();
  };

  return (
    <section className="py-12 sm:py-16">
      <CreativeContainer className="space-y-8">
        <CreativeSectionHeading
          badge={t.thumbnails.badge}
          title={t.thumbnails.title}
          subtitle={t.thumbnails.subtitle}
        />

        {items.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => {
              const title = pickLocalized(item.title, lang);
              const desc = pickLocalized(item.description, lang);
              const ratioClass =
                item.aspectRatio === "9:16"
                  ? "aspect-[9/16]"
                  : item.aspectRatio === "1:1"
                  ? "aspect-square"
                  : "aspect-video";

              return (
                <CreativeCard key={item.id} className="p-0 overflow-hidden flex flex-col">
                  <button
                    type="button"
                    onClick={(e) => {
                      lastTriggerRef.current = e.currentTarget;
                      setSelected(item);
                    }}
                    aria-label={title}
                    className={`group relative w-full ${ratioClass} bg-[#050B19] overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cm-focus-ring)]`}
                  >
                    <Image
                      src={item.imageUrl}
                      alt={item.alt || title}
                      fill
                      loading="lazy"
                      className="object-cover transition-transform duration-300  motion-reduce:transition-none"
                    />
                    <span className="absolute bottom-3 right-3 rounded-full bg-[#050B19]/80 p-2 text-[#F8FAFC] opacity-0 group-hover:opacity-100 transition-opacity">
                      <Maximize2 className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </button>
                  <div className="p-4 space-y-1.5">
                    <h3 className="cm-heading text-base font-bold text-[var(--cm-text)]">{title}</h3>
                    {desc && (
                      <p className="text-xs text-[var(--cm-text-secondary)]">{desc}</p>
                    )}
                    {item.relatedProjectSlug && (
                      <Link
                        href={`/video-editor/work/${item.relatedProjectSlug}`}
                        className="inline-block pt-1 text-xs font-semibold text-[var(--cm-accent-cyan)] hover:underline"
                      >
                        {t.thumbnails.relatedProject}
                      </Link>
                    )}
                  </div>
                </CreativeCard>
              );
            })}
          </div>
        ) : (
          <CreativeCard className="p-8 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] text-[var(--cm-accent-cyan)]">
              <ImageIcon className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="cm-heading text-lg font-bold text-[var(--cm-text)]">
              {t.thumbnails.emptyTitle}
            </h3>
            <p className="text-sm text-[var(--cm-text-secondary)] max-w-lg mx-auto">
              {t.thumbnails.emptyDesc}
            </p>
          </CreativeCard>
        )}
      </CreativeContainer>

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={pickLocalized(selected.title, lang)}
          onClick={closeModal}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050B19]/90 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full rounded-2xl border border-[#24344D] bg-[#0B1426] p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-base font-bold text-[#F8FAFC]">
                {pickLocalized(selected.title, lang)}
              </h3>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={closeModal}
                aria-label={t.controls.close}
                className="rounded-full border border-[#24344D] p-2 text-[#F8FAFC] hover:border-[#22D3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
              <Image
                src={selected.imageUrl}
                alt={selected.alt || pickLocalized(selected.title, lang)}
                fill
                className="object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
