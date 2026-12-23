"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Clock, ExternalLink, Film } from "lucide-react";
import type { CreativeAspectRatio, CreativeProject } from "@/lib/creative/types";
import { useCreativeLanguage } from "./CreativeLanguageProvider";

const CARD_ASPECT_CLASSES: Record<CreativeAspectRatio, string> = {
  "16:9": "aspect-video",
  "9:16": "aspect-[9/16] max-h-[360px] mx-auto",
  "1:1": "aspect-square",
  "4:5": "aspect-[4/5]",
};

export function CreativeProjectCard({ project }: { project: CreativeProject }) {
  const { lang, t } = useCreativeLanguage();
  const tr = lang === "te" ? project.translations?.te : undefined;
  const title = tr?.title || project.title;
  const description = tr?.description || project.description;
  const ratioClass = CARD_ASPECT_CLASSES[project.aspectRatio] || "aspect-video";

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-surface)] overflow-hidden shadow-[var(--cm-shadow-card)] transition-colors hover:border-[var(--cm-accent-cyan)]/60">
      <div>
        <div className="bg-[#050B19] border-b border-[var(--cm-border)] overflow-hidden">
          <div className={`relative w-full ${ratioClass}`}>
            {project.thumbnail ? (
              <Image
                src={project.thumbnail}
                alt={project.thumbnailAlt || title}
                fill
                loading="lazy"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[#94A3B8]">
                <Film className="h-8 w-8 text-[#22D3EE]/70" aria-hidden="true" />
              </div>
            )}
          </div>
        </div>

        <div className="p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
            <span className="rounded-full border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] px-2.5 py-0.5 text-[var(--cm-accent-cyan)]">
              {t.work.categories[project.category]}
            </span>
            <span className="text-[var(--cm-accent-cyan)]">
              {t.work.projectTypes[project.projectType]}
            </span>
          </div>

          <h3 className="cm-heading text-lg font-bold text-[var(--cm-text)] leading-snug">
            {title}
          </h3>

          <p className="text-sm text-[var(--cm-text-secondary)] line-clamp-3 leading-relaxed">
            {description}
          </p>

          {(project.duration || project.editingTechniques.length > 0) && (
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[var(--cm-text-secondary)]">
              {project.duration && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--cm-bg-secondary)] px-2.5 py-0.5">
                  <Clock className="h-3 w-3 text-[var(--cm-accent-cyan)]" aria-hidden="true" />
                  {project.duration}
                </span>
              )}
              {project.editingTechniques.slice(0, 3).map((tech) => (
                <span
                  key={tech}
                  className="rounded-full border border-[var(--cm-border)] px-2 py-0.5 text-[11px]"
                >
                  {tech}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="px-5 pb-5 pt-3 border-t border-[var(--cm-border)] flex flex-wrap items-center justify-between gap-2">
        <Link
          href={`/video-editor/work/${project.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--cm-accent-cyan)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cm-focus-ring)] rounded"
        >
          <span>{t.work.viewProjectCta}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>

        {project.publishedUrl && (
          <Link
            href={project.publishedUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--cm-text-secondary)] hover:text-[var(--cm-text)]"
          >
            <span>{t.work.publishedLinkCta}</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
        )}
      </div>
    </article>
  );
}
