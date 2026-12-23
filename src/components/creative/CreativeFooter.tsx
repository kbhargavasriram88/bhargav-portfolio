"use client";

import React from "react";
import Link from "next/link";
import { Film } from "lucide-react";
import { useCreativeLanguage } from "./CreativeLanguageProvider";
import { CreativeContainer } from "./CreativeUI";

export function CreativeFooter() {
  const { t } = useCreativeLanguage();

  return (
    <footer className="relative z-10 border-t border-[var(--cm-border)] bg-[var(--cm-bg-secondary)]">
      <CreativeContainer className="py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <Link
              href="/video-editor"
              className="inline-flex items-center gap-2 font-bold text-[var(--cm-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cm-focus-ring)] rounded-lg"
            >
              <Film className="h-5 w-5 text-[var(--cm-accent-cyan)]" aria-hidden="true" />
              <span>{t.brand.name}</span>
            </Link>
            <p className="text-sm text-[var(--cm-text-secondary)] max-w-sm leading-relaxed">
              {t.footer.description}
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--cm-text)]">
              {t.footer.navigationHeading}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/video-editor" className="text-[var(--cm-text-secondary)] hover:text-[var(--cm-accent-cyan)] transition-colors">
                  {t.nav.home}
                </Link>
              </li>
              <li>
                <Link href="/video-editor#about" className="text-[var(--cm-text-secondary)] hover:text-[var(--cm-accent-cyan)] transition-colors">
                  {t.nav.about}
                </Link>
              </li>
              <li>
                <Link href="/video-editor/services" className="text-[var(--cm-text-secondary)] hover:text-[var(--cm-accent-cyan)] transition-colors">
                  {t.nav.services}
                </Link>
              </li>
              <li>
                <Link href="/video-editor/pricing" className="text-[var(--cm-text-secondary)] hover:text-[var(--cm-accent-cyan)] transition-colors">
                  {t.nav.pricing}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--cm-text)]">
              {t.footer.galleriesHeading}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/video-editor/work" className="text-[var(--cm-text-secondary)] hover:text-[var(--cm-accent-cyan)] transition-colors">
                  {t.nav.work}
                </Link>
              </li>
              <li>
                <Link href="/video-editor/thumbnails" className="text-[var(--cm-text-secondary)] hover:text-[var(--cm-accent-cyan)] transition-colors">
                  {t.nav.thumbnails}
                </Link>
              </li>
              <li>
                <Link href="/video-editor/graphics" className="text-[var(--cm-text-secondary)] hover:text-[var(--cm-accent-cyan)] transition-colors">
                  {t.nav.graphics}
                </Link>
              </li>
              <li>
                <Link href="/video-editor/client-portal/login" className="text-[var(--cm-text-secondary)] hover:text-[var(--cm-accent-cyan)] transition-colors">
                  {t.nav.clientLogin}
                </Link>
              </li>
              <li>
                <Link href="/video-editor/request-editing" className="text-[var(--cm-text-secondary)] hover:text-[var(--cm-accent-cyan)] transition-colors">
                  {t.nav.requestEditing}
                </Link>
              </li>
              <li>
                <Link href="/video-editor#contact" className="text-[var(--cm-text-secondary)] hover:text-[var(--cm-accent-cyan)] transition-colors">
                  {t.nav.contact}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--cm-text)]">
              {t.footer.portfoliosHeading}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/portfolio" className="text-[var(--cm-text-secondary)] hover:text-[var(--cm-accent-cyan)] transition-colors">
                  {t.footer.developerPortfolio}
                </Link>
              </li>
              <li>
                <Link href="/" className="text-[var(--cm-text-secondary)] hover:text-[var(--cm-accent-cyan)] transition-colors">
                  {t.footer.allPortfolios}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-[var(--cm-border)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--cm-text-secondary)]">
          <p>© {new Date().getFullYear()} {t.footer.copyright}</p>
          <p className="font-semibold tracking-wider uppercase">{t.brand.philosophy}</p>
        </div>
      </CreativeContainer>
    </footer>
  );
}
