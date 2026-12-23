import Link from "next/link";
import { ArrowUp, Mail } from "lucide-react";
import { FaGithub, FaLinkedin } from "react-icons/fa";
import { BUSINESS_SITE_URL, PORTFOLIO_NAME, type PortfolioSettings } from "@/lib/portfolio-content";

export function Footer({ socials }: { socials: PortfolioSettings["socialLinks"] }) {
  return (
    <footer className="border-t border-border bg-background print:hidden">
      <div className="container mx-auto space-y-6 px-4 py-8 md:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/" className="text-sm font-semibold tracking-tight">{PORTFOLIO_NAME}</Link>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
            <Link href="/#projects" className="hover:text-foreground">Projects</Link>
            <Link href="/resume" className="hover:text-foreground">Resume</Link>
            <Link href="/#contact" className="hover:text-foreground">Contact</Link>
          </nav>
          <div className="flex items-center gap-4 text-muted-foreground">
            <a href={socials.github} aria-label="GitHub" target="_blank" rel="noreferrer" className="hover:text-foreground"><FaGithub className="size-4" /></a>
            <a href={socials.linkedin} aria-label="LinkedIn" target="_blank" rel="noreferrer" className="hover:text-foreground"><FaLinkedin className="size-4" /></a>
            <a href={"mailto:" + socials.email} aria-label="Email" className="hover:text-foreground"><Mail className="size-4" /></a>
            <a href="#top" aria-label="Back to top" className="hover:text-foreground"><ArrowUp className="size-4" /></a>
          </div>
        </div>

        <p className="border-t border-border pt-5 text-sm text-muted-foreground">
          Need a website or digital product for your business?{" "}
          <a href={BUSINESS_SITE_URL} className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-current">
            Visit Bhargav Tech Solutions →
          </a>
        </p>
      </div>
    </footer>
  );
}
