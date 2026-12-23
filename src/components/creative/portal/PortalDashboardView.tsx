"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Bell, CheckCircle2, FolderKanban, MessageSquare, Upload } from "lucide-react";
import { useCreativeLanguage } from "@/components/creative/CreativeLanguageProvider";
import { CreativeCard } from "@/components/creative/CreativeUI";
import { CREATIVE_PORTAL_I18N } from "@/lib/i18n/creative/portal";

interface DashboardProps {
  data: {
    client: { fullName: string; clientId: string; accountStatus: string };
    summary: {
      activeProjects: number;
      completedProjects: number;
      pendingActions: number;
      unreadMessages: number;
    };
    projects: Array<{
      id: string;
      projectRef: string;
      title: string;
      serviceCategory: string;
      status: string;
      progress: number;
      expectedDeliveryDate: string;
    }>;
    notifications: Array<{
      id: string;
      title: string;
      body: string;
      targetPath: string;
      read: boolean;
    }>;
  };
}

export function PortalDashboardView({ data }: DashboardProps) {
  const { lang } = useCreativeLanguage();
  const dict = CREATIVE_PORTAL_I18N[lang] ?? CREATIVE_PORTAL_I18N.en;

  const stats = [
    { label: dict.dashboard.activeProjects, value: data.summary.activeProjects, icon: FolderKanban },
    { label: dict.dashboard.completedProjects, value: data.summary.completedProjects, icon: CheckCircle2 },
    { label: dict.dashboard.pendingActions, value: data.summary.pendingActions, icon: Bell },
    { label: dict.dashboard.unreadMessages, value: data.summary.unreadMessages, icon: MessageSquare },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="cm-heading text-2xl sm:text-3xl font-medium">
            {dict.dashboard.welcome}, {data.client.fullName}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--cm-text-secondary)] mt-1">
            {dict.dashboard.clientIdLabel}:{" "}
            <span className="font-mono font-bold text-[var(--cm-accent-cyan)]">
              {data.client.clientId}
            </span>{" "}
            • {dict.dashboard.statusLabel}: {data.client.accountStatus}
          </p>
        </div>

        <Link
          href="/video-editor/client-portal/uploads"
          className="inline-flex items-center gap-2 rounded-full bg-[var(--cm-accent-cyan)] px-4 py-2 text-xs font-bold text-[var(--cm-accent-cyan-foreground)] self-start"
        >
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{dict.nav.uploads}</span>
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <CreativeCard key={s.label} className="p-5 space-y-2">
              <div className="flex items-center justify-between text-[var(--cm-text-secondary)]">
                <span className="text-xs font-semibold">{s.label}</span>
                <Icon className="h-4 w-4 text-[var(--cm-accent-cyan)]" aria-hidden="true" />
              </div>
              <p className="cm-heading text-2xl sm:text-3xl font-medium text-[var(--cm-text)]">
                {s.value}
              </p>
            </CreativeCard>
          );
        })}
      </div>

      {/* Projects & Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="cm-heading text-lg font-bold">{dict.dashboard.currentProjects}</h2>
            <Link
              href="/video-editor/client-portal/projects"
              className="text-xs font-semibold text-[var(--cm-accent-cyan)] hover:underline"
            >
              {dict.nav.projects} →
            </Link>
          </div>

          {data.projects.length > 0 ? (
            <div className="space-y-3">
              {data.projects.map((p) => (
                <CreativeCard key={p.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                      <span className="text-[var(--cm-accent-cyan)]">{p.projectRef}</span>
                      <span className="rounded-full border border-[var(--cm-border)] px-2 py-0.5 text-[var(--cm-accent-cyan)]">
                        {p.status}
                      </span>
                    </div>
                    <h3 className="font-bold text-base truncate">{p.title}</h3>
                    <div className="flex items-center gap-3 text-xs text-[var(--cm-text-secondary)]">
                      <span>{dict.projects.progress}: {p.progress}%</span>
                      {p.expectedDeliveryDate && (
                        <span>• {dict.projects.deadline}: {p.expectedDeliveryDate}</span>
                      )}
                    </div>
                  </div>
                  <Link
                    href={`/video-editor/client-portal/projects/${p.id}`}
                    className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] px-4 py-2 text-xs font-bold text-[var(--cm-accent-cyan)] hover:border-[var(--cm-accent-cyan)]"
                  >
                    <span>{dict.dashboard.viewProject}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </CreativeCard>
              ))}
            </div>
          ) : (
            <CreativeCard className="p-8 text-center space-y-2">
              <h3 className="font-bold text-base">{dict.dashboard.noProjectsTitle}</h3>
              <p className="text-sm text-[var(--cm-text-secondary)] max-w-md mx-auto">
                {dict.dashboard.noProjectsDesc}
              </p>
            </CreativeCard>
          )}
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="cm-heading text-lg font-bold">{dict.dashboard.recentNotifications}</h2>
            <Link
              href="/video-editor/client-portal/notifications"
              className="text-xs font-semibold text-[var(--cm-accent-cyan)] hover:underline"
            >
              {dict.nav.notifications}
            </Link>
          </div>
          <CreativeCard className="p-4 space-y-3">
            {data.notifications.length > 0 ? (
              data.notifications.map((n) => (
                <Link
                  key={n.id}
                  href={n.targetPath}
                  className="block rounded-xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] p-3 hover:border-[var(--cm-accent-cyan)] transition-colors"
                >
                  <p className="text-xs font-bold text-[var(--cm-text)]">{n.title}</p>
                  <p className="text-xs text-[var(--cm-text-secondary)] mt-0.5 line-clamp-2">{n.body}</p>
                </Link>
              ))
            ) : (
              <p className="text-xs text-[var(--cm-text-secondary)]">{dict.notifications.empty}</p>
            )}
          </CreativeCard>
        </div>
      </div>
    </div>
  );
}
