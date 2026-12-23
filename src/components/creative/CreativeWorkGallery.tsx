"use client";

import React, { useMemo, useState } from "react";
import { Film, Search } from "lucide-react";
import type { CreativeCategory, CreativeProject } from "@/lib/creative/types";
import { useCreativeLanguage } from "./CreativeLanguageProvider";
import { CreativeCard, CreativeContainer, CreativeSectionHeading } from "./CreativeUI";
import { CreativeProjectCard } from "./CreativeProjectCard";

const ALL_CATEGORIES: Array<"all" | CreativeCategory> = [
  "all",
  "short-form",
  "long-form",
  "educational",
  "motion-graphics",
  "thumbnails",
  "social-graphics",
  "promotional",
  "before-after",
];

export function CreativeWorkGallery({ projects }: { projects: CreativeProject[] }) {
  const { lang, t } = useCreativeLanguage();
  const [selectedCategory, setSelectedCategory] = useState<"all" | CreativeCategory>("all");
  const [query, setQuery] = useState("");

  const publishedProjects = useMemo(
    () => projects.filter((p) => p.published),
    [projects]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publishedProjects.filter((project) => {
      const matchesCat =
        selectedCategory === "all" || project.category === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      const tr = lang === "te" ? project.translations?.te : undefined;
      const title = (tr?.title || project.title).toLowerCase();
      const desc = (tr?.description || project.description).toLowerCase();
      return title.includes(q) || desc.includes(q);
    });
  }, [publishedProjects, selectedCategory, query, lang]);

  return (
    <section className="py-12 sm:py-16">
      <CreativeContainer className="space-y-8">
        <CreativeSectionHeading
          badge={t.work.galleryBadge}
          title={t.work.galleryTitle}
          subtitle={t.work.gallerySubtitle}
        />

        {/* Filter Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label={t.work.galleryTitle}
            className="flex flex-wrap gap-2"
          >
            {ALL_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cm-focus-ring)] ${
                    active
                      ? "bg-[var(--cm-accent-cyan)] text-[#050B19] font-bold"
                      : "border border-[var(--cm-border)] bg-[var(--cm-surface)] text-[var(--cm-text-secondary)] hover:text-[var(--cm-text)] hover:border-[var(--cm-accent-cyan)]/50"
                  }`}
                >
                  {t.work.categories[cat]}
                </button>
              );
            })}
          </div>

          {publishedProjects.length > 0 && (
            <div className="relative w-full lg:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--cm-text-secondary)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.work.searchPlaceholder}
                aria-label={t.work.searchPlaceholder}
                className="w-full rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] pl-9 pr-4 py-1.5 text-sm text-[var(--cm-text)] placeholder:text-[var(--cm-text-secondary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cm-focus-ring)]"
              />
            </div>
          )}
        </div>

        {/* Grid or Empty State */}
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((project) => (
              <CreativeProjectCard key={project.id} project={project} />
            ))}
          </div>
        ) : (
          <CreativeCard className="p-8 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] text-[var(--cm-accent-cyan)]">
              <Film className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="cm-heading text-lg font-bold text-[var(--cm-text)]">
              {t.work.emptyTitle}
            </h3>
            <p className="text-sm text-[var(--cm-text-secondary)] max-w-lg mx-auto">
              {publishedProjects.length === 0
                ? t.work.emptyDesc
                : t.work.emptyCategoryDesc}
            </p>
          </CreativeCard>
        )}
      </CreativeContainer>
    </section>
  );
}
