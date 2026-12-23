"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  ArrowLeftRight,
  FileText,
  Printer,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { OfferBanner } from "@/components/OfferBanner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { name: "Home", href: "/portfolio#home" },
  { name: "About", href: "/portfolio#about" },
  { name: "Skills", href: "/portfolio#skills" },
  { name: "Projects", href: "/portfolio#projects" },
  { name: "Services", href: "/portfolio#services" },
  { name: "Experience", href: "/portfolio#experience" },
  { name: "Contact", href: "/portfolio#contact" },
];

export function Navbar({
  offer,
  requestForm,
}: {
  offer?: any;
  requestForm?: any;
  certificatesEnabled?: boolean;
}) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [isScrolled, setIsScrolled] = React.useState(false);
  const [resumeOpen, setResumeOpen] = React.useState(false);
  const pathname = usePathname();

  React.useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      <header
        className={cn(
          "fixed top-0 w-full z-50 border-b transition-colors duration-150",
          isScrolled
            ? "bg-background/95 backdrop-blur-md border-border"
            : "bg-background/85 backdrop-blur-sm border-border/70"
        )}
      >
        <OfferBanner offer={offer} requestForm={requestForm} />
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex items-center justify-between h-16 gap-2 sm:gap-3">
            {/* Left: Brand Title */}
            <Link
              href="/portfolio#home"
              className="flex items-center min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
            >
              <span className="text-sm font-semibold tracking-tight text-foreground truncate">
                Kadali Bhargava Sri Ram
              </span>
            </Link>

            {/* Center: Smooth-scroll anchor links */}
            <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-5">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors duration-150"
                >
                  {link.name}
                </Link>
              ))}
            </nav>

            {/* Right: Actions */}
            <div className="hidden md:flex items-center gap-2">
              <Link
                href="/"
                title="Switch Portfolio"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary px-2.5 py-1.5 h-8 text-xs font-medium text-secondary-foreground hover:bg-secondary/80 transition-colors"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-muted-foreground" strokeWidth={1.5} />
                <span>All Portfolios</span>
              </Link>

              <ThemeToggle />

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setResumeOpen(true)}
                className="rounded-lg h-8 px-2.5 text-xs font-medium gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-muted-foreground" strokeWidth={1.5} />
                <span>Resume</span>
              </Button>

              {requestForm?.enabled !== false && (
                <Link
                  href="/portfolio/request-website"
                  className="inline-flex items-center justify-center h-8 px-3.5 text-xs font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer"
                >
                  {requestForm?.buttonText || "Request a Website"}
                </Link>
              )}
            </div>

            {/* Mobile Controls */}
            <div className="flex items-center gap-1.5 sm:gap-2 md:hidden shrink-0">
              {requestForm?.enabled !== false && (
                <Link
                  href="/portfolio/request-website"
                  className="inline-flex items-center justify-center h-8 px-2.5 sm:px-3 text-[11px] sm:text-xs font-medium whitespace-nowrap shrink-0 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer"
                >
                  Request a Website
                </Link>
              )}
              <ThemeToggle />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsOpen(!isOpen)}
                className="md:hidden h-8 w-8 rounded-lg"
                aria-label="Toggle menu"
              >
                {isOpen ? <X className="h-5 w-5" strokeWidth={1.5} /> : <Menu className="h-5 w-5" strokeWidth={1.5} />}
              </Button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Menu */}
        {isOpen && (
          <div className="md:hidden bg-background border-b border-border absolute w-full">
            <div className="container mx-auto px-4 py-4 flex flex-col space-y-2">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  onClick={() => setIsOpen(false)}
                  className="text-sm font-medium text-muted-foreground hover:text-foreground py-1.5"
                >
                  {link.name}
                </Link>
              ))}
              <div className="pt-3 border-t border-border grid grid-cols-2 gap-2">
                <Link
                  href="/"
                  onClick={() => setIsOpen(false)}
                  className="inline-flex items-center justify-center h-9 rounded-lg border border-border bg-background hover:bg-muted gap-1.5 text-xs font-medium"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 text-muted-foreground" strokeWidth={1.5} />
                  All Portfolios
                </Link>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsOpen(false);
                    setResumeOpen(true);
                  }}
                  className="rounded-lg justify-center gap-1.5 text-xs"
                >
                  <FileText className="w-3.5 h-3.5" strokeWidth={1.5} />
                  Resume
                </Button>
              </div>
              {requestForm?.enabled !== false && (
                <Link
                  href="/portfolio/request-website"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center justify-center w-full h-10 bg-primary text-primary-foreground hover:bg-primary/90 font-medium rounded-lg transition-colors cursor-pointer text-sm"
                >
                  Request a Website
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Resume Preview Modal */}
      <Dialog open={resumeOpen} onOpenChange={setResumeOpen}>
        <DialogContent className="sm:max-w-2xl bg-card border border-border p-6 max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-foreground">
              Resume — Kadali Bhargava Sri Ram
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Full-Stack Developer &amp; AI/ML Enthusiast • Andhra Pradesh, India
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 pt-2 text-sm">
            <div className="rounded-xl border border-border bg-background p-4 space-y-1">
              <p className="font-semibold text-foreground">KADALI BHARGAVA SRI RAM</p>
              <p className="text-xs text-muted-foreground font-mono">
                k.bhargavasriram88@gmail.com • +91 8332924488
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-mono uppercase tracking-wider text-primary">Experience</h4>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li>
                  <strong className="text-foreground">Founder &amp; CEO</strong> — Bhargav Tech Solutions: Building innovative platforms that help students learn, build, and become industry-ready.
                </li>
                <li>
                  <strong className="text-foreground">Full Stack Developer</strong> — Sun Nexus Solutions: Building scalable web applications and AI-enabled learning tools.
                </li>
                <li>
                  <strong className="text-foreground">Frontend Developer Intern</strong> — Agneyra Technologies: Developed responsive frontend interfaces.
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-mono uppercase tracking-wider text-primary">Education</h4>
              <ul className="space-y-1 text-xs text-muted-foreground">
                <li>
                  <strong className="text-foreground">B.Tech CSE AI &amp; ML</strong> — Present
                </li>
                <li>
                  <strong className="text-foreground">Intermediate</strong> — Completed
                </li>
                <li>
                  <strong className="text-foreground">SSC</strong> — Completed
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-mono uppercase tracking-wider text-primary">Technical Skills</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                React.js, JavaScript (ES6+), HTML, CSS, Python, SQL, MongoDB, NeonDB, Vercel, Netlify, Git, GitHub
              </p>
            </div>

            <div className="pt-3 border-t border-border flex flex-wrap items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => window.print()}
                className="rounded-lg gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" strokeWidth={1.5} />
                Print
              </Button>
              <Link
                href="/resume.pdf"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center h-8 px-3 text-xs font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5"
              >
                <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
                Download PDF
              </Link>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
