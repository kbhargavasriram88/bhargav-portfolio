"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileText, Menu, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { PORTFOLIO_NAME } from "@/lib/portfolio-content";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { name: "About", href: "/#about" },
  { name: "Skills", href: "/#skills" },
  { name: "Projects", href: "/#projects" },
  { name: "Experience", href: "/#experience" },
  { name: "Contact", href: "/#contact" },
];

export function Navbar({ certificatesEnabled }: { certificatesEnabled: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const links = certificatesEnabled
    ? [...NAV_LINKS.slice(0, -1), { name: "Certifications", href: "/certificates" }, NAV_LINKS[NAV_LINKS.length - 1]]
    : NAV_LINKS;

  useEffect(() => {
    const updateScroll = () => setIsScrolled(window.scrollY > 12);
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, []);

  return (
    <header className={cn(
      "fixed top-0 z-50 w-full border-b transition-colors duration-150 print:hidden",
      isScrolled ? "border-border bg-background/95 backdrop-blur-md" : "border-border/70 bg-background/85 backdrop-blur-sm",
    )}>
      <div className="container mx-auto flex h-16 items-center justify-between gap-3 px-4 md:px-6">
        <Link href="/" className="min-w-0 truncate rounded text-sm font-semibold tracking-tight" onClick={() => setIsOpen(false)}>
          {PORTFOLIO_NAME}
        </Link>
        <nav aria-label="Primary navigation" className="hidden items-center gap-5 lg:flex">
          {links.map(({ name, href }) => (
            <Link key={href} href={href} className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              {name}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-1.5">
          <ThemeToggle />
          <Link href="/resume" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5 rounded-lg")}>
            <FileText className="size-4" aria-hidden="true" /> Resume
          </Link>
          <button
            type="button"
            aria-label={isOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={isOpen}
            aria-controls="mobile-navigation"
            onClick={() => setIsOpen(!isOpen)}
            className="grid size-9 cursor-pointer place-items-center rounded-lg border border-border lg:hidden"
          >
            {isOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      <nav
        id="mobile-navigation"
        aria-label="Mobile navigation"
        hidden={!isOpen}
        className="border-t border-border bg-background px-4 py-2 lg:hidden"
      >
        {links.map(({ name, href }) => (
          <Link key={href} href={href} onClick={() => setIsOpen(false)} className="block rounded-md px-3 py-2 text-sm hover:bg-muted">
            {name}
          </Link>
        ))}
      </nav>
    </header>
  );
}
