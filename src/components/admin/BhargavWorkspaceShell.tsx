"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Code,
  FileText,
  Film,
  FolderGit2,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Palette,
  Settings,
  Users,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

type WorkspaceMode = "overview" | "development" | "creative";

const DEV_ROUTES = [
  { name: "Dev Hub", href: "/admin/development", icon: Code },
  { name: "Client Onboarding", href: "/admin/development/onboarding", icon: FolderKanban },
  { name: "Freelance Hub", href: "/admin/freelance", icon: Briefcase },
  { name: "Website Requests", href: "/admin/requests", icon: FileText },
  { name: "Projects", href: "/admin/projects", icon: FolderGit2 },
  { name: "Skills", href: "/admin/skills", icon: Code },
  { name: "Services", href: "/admin/services", icon: Briefcase },
  { name: "Experience", href: "/admin/experience", icon: Briefcase },
  { name: "Certificates", href: "/admin/certificates", icon: Award },
  { name: "Testimonials", href: "/admin/testimonials", icon: MessageSquare },
  { name: "Messages", href: "/admin/messages", icon: MessageSquare },
  { name: "Settings", href: "/admin/settings", icon: Settings },
];

const CREATIVE_ROUTES = [
  { name: "Creative Hub", href: "/admin/creative", icon: Film },
  { name: "Editing Requests", href: "/admin/creative/requests", icon: FileText },
  { name: "Creative Clients", href: "/admin/creative/clients", icon: Users },
  { name: "Client Projects & Review", href: "/admin/creative/projects", icon: FolderKanban },
  { name: "Portfolio CMS", href: "/admin/creative/content", icon: Palette },
];

export function BhargavWorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const mode: WorkspaceMode = pathname.startsWith("/admin/creative")
    ? "creative"
    : pathname === "/admin"
    ? "overview"
    : "development";

  const sidebarLinks =
    mode === "creative"
      ? CREATIVE_ROUTES
      : mode === "development"
      ? DEV_ROUTES
      : [
          { name: "Unified Overview", href: "/admin", icon: LayoutDashboard },
          { name: "Development Workspace", href: "/admin/development", icon: Code },
          { name: "Creative Studio", href: "/admin/creative", icon: Film },
        ];

  return (
    <div className="flex min-h-screen bg-[#fafafa] text-[#171717] dark:bg-[#141415] dark:text-[#ededed]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col border-r border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#0f0f10] transition-[width] duration-200 ${
          collapsed ? "w-16" : "w-64"
        }`}
      >
        <div className="p-4 border-b border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between gap-2">
          {!collapsed && (
            <Link href="/admin" className="min-w-0">
              <p className="text-sm font-medium tracking-tight truncate">Bhargav Workspace</p>
              <p className="text-xs text-[#737373] dark:text-[#85858b] truncate">
                Unified Management Console
              </p>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((p) => !p)}
            aria-label="Toggle sidebar"
            className="rounded-lg border border-black/[0.08] dark:border-white/[0.08] p-1.5 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] cursor-pointer"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" strokeWidth={1.5} /> : <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />}
          </button>
        </div>

        {/* Workspace Switcher */}
        {!collapsed && (
          <div className="p-3 border-b border-black/[0.08] dark:border-white/[0.08] grid grid-cols-3 gap-1 text-xs font-medium">
            <Link
              href="/admin"
              className={`rounded-md py-1.5 text-center transition-colors ${
                mode === "overview"
                  ? "bg-[#171717] text-white dark:bg-[#ededed] dark:text-[#141415]"
                  : "text-[#525252] dark:text-[#a1a1a6] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
              }`}
            >
              Overview
            </Link>
            <Link
              href="/admin/development"
              className={`rounded-md py-1.5 text-center transition-colors ${
                mode === "development"
                  ? "bg-[#059669] dark:bg-[#10b981] text-white dark:text-[#0b1210]"
                  : "text-[#525252] dark:text-[#a1a1a6] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
              }`}
            >
              Dev
            </Link>
            <Link
              href="/admin/creative"
              className={`rounded-md py-1.5 text-center transition-colors ${
                mode === "creative"
                  ? "bg-[#0891b2] dark:bg-[#22d3ee] text-white dark:text-[#07080d]"
                  : "text-[#525252] dark:text-[#a1a1a6] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
              }`}
            >
              Creative
            </Link>
          </div>
        )}

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {sidebarLinks.map((link) => {
            const Icon = link.icon;
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                title={link.name}
                className={`flex items-center gap-2.5 px-3 h-9 rounded-lg text-sm transition-colors ${
                  active
                    ? mode === "creative"
                      ? "bg-[#0891b2]/12 dark:bg-[#22d3ee]/12 text-[#0891b2] dark:text-[#22d3ee] font-medium"
                      : mode === "development"
                      ? "bg-[#059669]/12 dark:bg-[#10b981]/12 text-[#059669] dark:text-[#10b981] font-medium"
                      : "bg-black/[0.06] dark:bg-white/[0.08] text-[#171717] dark:text-[#ededed] font-medium"
                    : "text-[#525252] dark:text-[#a1a1a6] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] hover:text-[#171717] dark:hover:text-[#ededed]"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                {!collapsed && <span className="truncate">{link.name}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-black/[0.08] dark:border-white/[0.08]">
          <Link
            href="/api/auth/signout"
            className="flex items-center gap-2.5 px-3 h-9 rounded-lg text-sm font-medium text-[#dc2626] dark:text-[#e5484d] hover:bg-[#dc2626]/10 transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            {!collapsed && <span>Sign Out</span>}
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white dark:bg-[#19191b] border-b border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between px-4 md:px-6 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen((p) => !p)}
              aria-label="Toggle workspace menu"
              className="md:hidden rounded-lg border border-black/[0.08] dark:border-white/[0.08] p-1.5 cursor-pointer"
            >
              {mobileOpen ? <X className="h-5 w-5" strokeWidth={1.5} /> : <Menu className="h-5 w-5" strokeWidth={1.5} />}
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium truncate">
              <Link href="/admin" className="text-[#737373] dark:text-[#85858b] hover:underline">
                Bhargav Workspace
              </Link>
              <span className="text-[#737373] dark:text-[#85858b]">/</span>
              <span
                className={
                  mode === "creative"
                    ? "text-[#0891b2] dark:text-[#22d3ee]"
                    : mode === "development"
                    ? "text-[#059669] dark:text-[#10b981]"
                    : ""
                }
              >
                {mode === "creative"
                  ? "Creative Studio"
                  : mode === "development"
                  ? "Development"
                  : "Overview"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/"
              target="_blank"
              className="text-xs sm:text-sm text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] hover:underline"
            >
              View Site
            </Link>
            <ThemeToggle />
          </div>
        </header>

        {mobileOpen && (
          <div className="md:hidden border-b border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-4 space-y-3">
            <div className="grid grid-cols-3 gap-2 text-xs font-medium">
              <Link href="/admin" onClick={() => setMobileOpen(false)} className="rounded-lg border border-black/[0.08] dark:border-white/[0.08] p-2 text-center">
                Overview
              </Link>
              <Link href="/admin/development" onClick={() => setMobileOpen(false)} className="rounded-lg border border-[#059669]/40 p-2 text-center text-[#059669] dark:text-[#10b981]">
                Dev
              </Link>
              <Link href="/admin/creative" onClick={() => setMobileOpen(false)} className="rounded-lg border border-[#0891b2]/40 p-2 text-center text-[#0891b2] dark:text-[#22d3ee]">
                Creative
              </Link>
            </div>
            <nav className="space-y-1">
              {sidebarLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 px-3 h-9 rounded-lg text-sm"
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.5} />
                    <span>{link.name}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        )}

        <main className="flex-1 p-4 md:p-6 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
