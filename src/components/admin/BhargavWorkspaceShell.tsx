"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Award, Briefcase, ChevronLeft, ChevronRight, Code, FolderGit2, LayoutDashboard, LogOut, Menu, MessageSquare, Settings, X } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/utils";

const LINKS = [
  { name: "Overview", href: "/admin", icon: LayoutDashboard },
  { name: "Projects", href: "/admin/projects", icon: FolderGit2 },
  { name: "Skills", href: "/admin/skills", icon: Code },
  { name: "Experience", href: "/admin/experience", icon: Briefcase },
  { name: "Certificates", href: "/admin/certificates", icon: Award },
  { name: "Messages", href: "/admin/messages", icon: MessageSquare },
  { name: "Settings", href: "/admin/settings", icon: Settings },
];

export function BhargavWorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  function navigation(iconOnly = false) {
    return (
      <nav aria-label="Portfolio admin" className="space-y-1">
        {LINKS.map(({ name, href, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            title={name}
            onClick={() => setMobileOpen(false)}
            className={cn(
              "flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm transition-colors",
              pathname === href ? "bg-accent font-medium text-accent-foreground" : "text-muted-foreground hover:bg-muted",
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            <span className={iconOnly ? "sr-only" : undefined}>{name}</span>
          </Link>
        ))}
        <a href="/api/auth/signout" className="flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm text-destructive hover:bg-muted" title="Sign out">
          <LogOut className="size-4 shrink-0" aria-hidden="true" />
          <span className={iconOnly ? "sr-only" : undefined}>Sign out</span>
        </a>
      </nav>
    );
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className={cn("hidden shrink-0 flex-col border-r border-border bg-card transition-[width] duration-200 md:flex", collapsed ? "w-16" : "w-60")}>
        <div className="flex h-16 items-center justify-between gap-2 border-b border-border px-3">
          {!collapsed && <Link href="/admin" className="truncate px-2 text-sm font-semibold">Portfolio Admin</Link>}
          <button type="button" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="cursor-pointer rounded-lg border border-border p-1.5">
            {collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
          </button>
        </div>
        <div className="p-3">{navigation(collapsed)}</div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-card px-4 md:px-6">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle admin navigation" aria-expanded={mobileOpen} aria-controls="mobile-admin-navigation" className="cursor-pointer rounded-lg border border-border p-1.5 md:hidden">
              {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
            <span className="text-sm font-medium">{LINKS.find((link) => link.href === pathname)?.name || "Portfolio Admin"}</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">View site</Link>
            <ThemeToggle />
          </div>
        </header>
        <div id="mobile-admin-navigation" hidden={!mobileOpen} className="border-b border-border bg-card p-3 md:hidden">
          {navigation()}
        </div>
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
