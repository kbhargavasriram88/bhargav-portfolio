"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Film, Image as ImageIcon, Palette } from "lucide-react";
import type { CreativeProject } from "@/lib/creative/types";
import { useCreativeLanguage } from "./CreativeLanguageProvider";
import { CreativeCard, CreativeContainer, CreativeSectionHeading } from "./CreativeUI";
import { CreativeProjectCard } from "./CreativeProjectCard";

export function CreativeFeaturedWork({ projects }: { projects: CreativeProject[] }) {
  const { t } = useCreativeLanguage();
  const featured = projects.filter((p) => p.published && p.featured);
  const displayProjects = featured.length > 0 ? featured : projects.filter((p) => p.published).slice(0, 6);

  return (
    <section id="work" className="py-12 sm:py-16">
      <CreativeContainer className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <CreativeSectionHeading
            badge={t.work.featuredBadge}
            title={t.work.featuredTitle}
            subtitle={t.work.featuredSubtitle}
          />
          <Link
            href="/video-editor/work"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] px-4 py-2 text-sm font-semibold text-[var(--cm-accent-cyan)] hover:border-[var(--cm-accent-cyan)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cm-focus-ring)] self-start sm:self-auto"
          >
            <span>{t.work.viewAllCta}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {displayProjects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayProjects.map((project) => (
              <CreativeProjectCard key={project.id} project={project} />
            ))}
          </div>
        ) : (
          <CreativeCard className="p-6 sm:p-8 space-y-5">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] text-[var(--cm-accent-cyan)]">
                <Film className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h3 className="cm-heading text-lg font-bold text-[var(--cm-text)]">
                  {t.work.emptyTitle}
                </h3>
                <p className="text-sm text-[var(--cm-text-secondary)] max-w-2xl leading-relaxed">
                  {t.work.emptyDesc}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/video-editor/work"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] px-4 py-2 text-xs font-semibold text-[var(--cm-text)] hover:border-[var(--cm-accent-cyan)] transition-colors"
              >
                <Film className="h-3.5 w-3.5 text-[var(--cm-accent-cyan)]" aria-hidden="true" />
                {t.nav.work}
              </Link>
              <Link
                href="/video-editor/thumbnails"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] px-4 py-2 text-xs font-semibold text-[var(--cm-text)] hover:border-[var(--cm-accent-cyan)] transition-colors"
              >
                <ImageIcon className="h-3.5 w-3.5 text-[var(--cm-accent-cyan)]" aria-hidden="true" />
                {t.nav.thumbnails}
              </Link>
              <Link
                href="/video-editor/graphics"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] px-4 py-2 text-xs font-semibold text-[var(--cm-text)] hover:border-[var(--cm-accent-cyan)] transition-colors"
              >
                <Palette className="h-3.5 w-3.5 text-[var(--cm-accent-cyan)]" aria-hidden="true" />
                {t.nav.graphics}
              </Link>
            </div>
          </CreativeCard>
        )}
      </CreativeContainer>
    </section>
  );
}
