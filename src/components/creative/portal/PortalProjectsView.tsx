"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, FolderKanban, Search } from "lucide-react";
import { useCreativeLanguage } from "@/components/creative/CreativeLanguageProvider";
import { CreativeCard } from "@/components/creative/CreativeUI";
import { CREATIVE_PORTAL_I18N } from "@/lib/i18n/creative/portal";

interface ProjectItem {
  id: string;
  projectRef: string;
  title: string;
  description: string;
  serviceCategory: string;
  status: string;
  progress: number;
  expectedDeliveryDate: string;
}

export function PortalProjectsView({ projects }: { projects: ProjectItem[] }) {
  const { lang } = useCreativeLanguage();
  const dict = CREATIVE_PORTAL_I18N[lang] ?? CREATIVE_PORTAL_I18N.en;
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.projectRef.toLowerCase().includes(q)
      );
    });
  }, [projects, search, statusFilter]);

  const statuses = useMemo(
    () => ["ALL", ...Array.from(new Set(projects.map((p) => p.status)))],
    [projects]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="cm-heading text-2xl sm:text-3xl font-medium">{dict.projects.title}</h1>
        <p className="text-sm text-[var(--cm-text-secondary)] mt-1">{dict.projects.subtitle}</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--cm-text-secondary)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={dict.projects.searchPlaceholder}
            className="w-full rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] pl-9 pr-4 py-2 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter projects by status"
          className="rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] px-4 py-2 text-sm"
        >
          {statuses.map((st) => (
            <option key={st} value={st}>
              {st === "ALL" ? dict.projects.allStatuses : st}
            </option>
          ))}
        </select>
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((p) => (
            <CreativeCard key={p.id} className="flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs font-mono">
                  <span className="text-[var(--cm-accent-cyan)]">{p.projectRef}</span>
                  <span className="rounded-full border border-[var(--cm-border)] px-2.5 py-0.5 text-[var(--cm-accent-cyan)]">
                    {p.status}
                  </span>
                </div>
                <h2 className="cm-heading text-lg font-bold">{p.title}</h2>
                <p className="text-xs text-[var(--cm-text-secondary)] line-clamp-2">{p.description}</p>
              </div>

              <div className="space-y-2 pt-2 border-t border-[var(--cm-border)]">
                <div className="flex justify-between text-xs text-[var(--cm-text-secondary)]">
                  <span>{dict.projects.progress}</span>
                  <span className="font-bold text-[var(--cm-text)]">{p.progress}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-[var(--cm-bg-secondary)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--cm-accent-cyan)]"
                    style={{ width: `${p.progress}%` }}
                  />
                </div>
                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs text-[var(--cm-text-secondary)]">
                    {p.expectedDeliveryDate ? `${dict.projects.deadline}: ${p.expectedDeliveryDate}` : ""}
                  </span>
                  <Link
                    href={`/video-editor/client-portal/projects/${p.id}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[var(--cm-accent-cyan)] hover:underline"
                  >
                    <span>{dict.dashboard.viewProject}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </CreativeCard>
          ))}
        </div>
      ) : (
        <CreativeCard className="p-8 text-center space-y-2">
          <FolderKanban className="h-8 w-8 mx-auto text-[var(--cm-accent-cyan)]" aria-hidden="true" />
          <h3 className="font-bold">{dict.dashboard.noProjectsTitle}</h3>
          <p className="text-sm text-[var(--cm-text-secondary)]">{dict.dashboard.noProjectsDesc}</p>
        </CreativeCard>
      )}
    </div>
  );
}
