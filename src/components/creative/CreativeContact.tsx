"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeftRight, ExternalLink, Film, Mail } from "lucide-react";
import { FaYoutube } from "react-icons/fa";
import type { CreativeContactConfig } from "@/lib/creative/types";
import { useCreativeLanguage } from "./CreativeLanguageProvider";
import { CreativeCard, CreativeContainer, CreativeSectionHeading } from "./CreativeUI";

export function CreativeContact({ contact }: { contact: CreativeContactConfig }) {
  const { t } = useCreativeLanguage();

  return (
    <section id="contact" className="py-12 sm:py-16">
      <CreativeContainer>
        <CreativeCard className="p-6 sm:p-10 space-y-6">
          <CreativeSectionHeading
            badge={t.contact.badge}
            title={t.contact.title}
            subtitle={t.contact.subtitle}
          />

          <p className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] px-4 py-3 text-xs sm:text-sm text-[var(--cm-text-secondary)] max-w-3xl">
            {t.contact.requestFormNotice}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/video-editor/request-editing"
              className="inline-flex items-center gap-2 rounded-full bg-[var(--cm-accent-cyan)] px-5 py-2.5 text-sm font-bold text-[var(--cm-accent-cyan-foreground)]"
            >
              <Film className="h-4 w-4" aria-hidden="true" />
              <span>{t.contact.requestQuoteCta}</span>
            </Link>

            {contact.email && (
              <Link
                href={`mailto:${contact.email}`}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--cm-text)] hover:border-[var(--cm-accent-cyan)]"
              >
                <Mail className="h-4 w-4 text-[var(--cm-accent-cyan)]" aria-hidden="true" />
                <span>{t.contact.emailLabel}</span>
              </Link>
            )}

            {contact.youtubeUrl && (
              <Link
                href={contact.youtubeUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--cm-text)] hover:border-[var(--cm-accent-cyan)]"
              >
                <FaYoutube className="h-4 w-4 text-[var(--cm-accent-cyan)]" aria-hidden="true" />
                <span>{t.contact.youtubeLabel}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}

            {contact.socialLinks.map((social) => (
              <Link
                key={social.href}
                href={social.href}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--cm-text)] hover:border-[var(--cm-accent-cyan)]"
              >
                <span>{social.label}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ))}

            <Link
              href="/video-editor/work"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--cm-text)] hover:border-[var(--cm-accent-cyan)]"
            >
              <Film className="h-4 w-4 text-[var(--cm-accent-cyan)]" aria-hidden="true" />
              <span>{t.nav.work}</span>
            </Link>

            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] px-4 py-2.5 text-sm font-semibold text-[var(--cm-text-secondary)] hover:text-[var(--cm-text)]"
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
              <span>{t.contact.backToAll}</span>
            </Link>
          </div>
        </CreativeCard>
      </CreativeContainer>
    </section>
  );
}
