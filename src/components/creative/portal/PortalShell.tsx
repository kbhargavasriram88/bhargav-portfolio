"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Bell,
  Download,
  Film,
  FolderKanban,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PlaySquare,
  RotateCcw,
  Settings,
  Upload,
  User,
  X,
} from "lucide-react";
import type { CreativeClientSession } from "@/lib/creative/portal-auth";
import { useCreativeLanguage } from "@/components/creative/CreativeLanguageProvider";
import { CreativeThemeToggle } from "@/components/creative/CreativeThemeToggle";
import { CreativeLanguageToggle } from "@/components/creative/CreativeLanguageToggle";
import { CREATIVE_PORTAL_I18N } from "@/lib/i18n/creative/portal";

export function PortalShell({
  client,
  children,
}: {
  client: CreativeClientSession;
  children: React.ReactNode;
}) {
  const { lang } = useCreativeLanguage();
  const dict = CREATIVE_PORTAL_I18N[lang] ?? CREATIVE_PORTAL_I18N.en;
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: dict.nav.dashboard, href: "/video-editor/client-portal/dashboard", icon: LayoutDashboard },
    { label: dict.nav.projects, href: "/video-editor/client-portal/projects", icon: FolderKanban },
    { label: dict.nav.review, href: "/video-editor/client-portal/review", icon: PlaySquare },
    { label: dict.nav.revisions, href: "/video-editor/client-portal/revisions", icon: RotateCcw },
    { label: dict.nav.files, href: "/video-editor/client-portal/files", icon: FolderOpen },
    { label: dict.nav.uploads, href: "/video-editor/client-portal/uploads", icon: Upload },
    { label: dict.nav.downloads, href: "/video-editor/client-portal/downloads", icon: Download },
    { label: dict.nav.messages, href: "/video-editor/client-portal/messages", icon: MessageSquare },
    { label: dict.nav.notifications, href: "/video-editor/client-portal/notifications", icon: Bell },
    { label: dict.nav.profile, href: "/video-editor/client-portal/profile", icon: User },
    { label: dict.nav.settings, href: "/video-editor/client-portal/settings", icon: Settings },
  ];

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="min-h-screen flex bg-[var(--cm-bg)] text-[var(--cm-text)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-[var(--cm-border)] bg-[var(--cm-bg-secondary)]">
        <div className="p-5 border-b border-[var(--cm-border)] space-y-1">
          <Link
            href="/video-editor/client-portal/dashboard"
            className="flex items-center gap-2 font-bold text-sm text-[var(--cm-text)]"
          >
            <Film className="h-4 w-4 text-[var(--cm-accent-cyan)]" aria-hidden="true" />
            <span>{dict.portalName}</span>
          </Link>
          <p className="text-[11px] font-mono text-[var(--cm-accent-cyan)]">{client.clientId}</p>
        </div>

        <nav aria-label="Portal sidebar" className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[var(--cm-hover-bg)] text-[var(--cm-accent-cyan)] font-semibold"
                    : "text-[var(--cm-text-secondary)] hover:text-[var(--cm-text)] hover:bg-[var(--cm-surface)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--cm-border)] space-y-2">
          <Link
            href="/video-editor"
            className="block rounded-xl px-3 py-2 text-xs font-medium text-[var(--cm-text-secondary)] hover:text-[var(--cm-text)]"
          >
            ← {dict.nav.backToPortfolio}
          </Link>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/video-editor/client-portal/login" })}
            className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-500/10 cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{dict.nav.logout}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 border-b border-[var(--cm-border)] bg-[var(--cm-surface)] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen((p) => !p)}
              aria-label="Toggle navigation"
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] cursor-pointer"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <div className="min-w-0">
              <p className="text-sm font-bold truncate">{client.fullName}</p>
              <p className="text-[11px] font-mono text-[var(--cm-text-secondary)] truncate">
                {client.clientId}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <CreativeLanguageToggle />
            <CreativeThemeToggle />
            <Link
              href="/video-editor/client-portal/notifications"
              aria-label={dict.nav.notifications}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] text-[var(--cm-text)] hover:border-[var(--cm-accent-cyan)]"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </header>

        {mobileOpen && (
          <div className="lg:hidden border-b border-[var(--cm-border)] bg-[var(--cm-surface)] p-4 space-y-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[var(--cm-text)]"
                >
                  <Icon className="h-4 w-4 text-[var(--cm-accent-cyan)]" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/video-editor/client-portal/login" })}
              className="w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-rose-500 cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>{dict.nav.logout}</span>
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
