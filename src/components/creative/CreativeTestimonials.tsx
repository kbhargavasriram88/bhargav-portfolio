"use client";

import React from "react";
import { Star } from "lucide-react";
import type { CreativeTestimonialItem } from "@/lib/creative/types";
import { useCreativeLanguage } from "./CreativeLanguageProvider";
import { CreativeCard, CreativeContainer, CreativeSectionHeading } from "./CreativeUI";

export function CreativeTestimonials({
  testimonials,
}: {
  testimonials: CreativeTestimonialItem[];
}) {
  const { t } = useCreativeLanguage();
  const authorized = testimonials.filter((item) => item.authorized);

  if (authorized.length === 0) {
    return null;
  }

  return (
    <section id="testimonials" className="py-12 sm:py-16">
      <CreativeContainer className="space-y-8">
        <CreativeSectionHeading
          badge={t.testimonials.badge}
          title={t.testimonials.title}
          subtitle={t.testimonials.subtitle}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {authorized.map((item) => (
            <CreativeCard key={item.id} className="flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                {item.rating && (
                  <div className="flex items-center gap-1 text-[var(--cm-accent-cyan)]">
                    {Array.from({ length: Math.min(5, Math.max(1, item.rating)) }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" aria-hidden="true" />
                    ))}
                  </div>
                )}
                <p className="text-sm text-[var(--cm-text)] leading-relaxed">
                  &ldquo;{item.feedback}&rdquo;
                </p>
              </div>
              <div className="pt-3 border-t border-[var(--cm-border)]">
                <p className="text-sm font-bold text-[var(--cm-text)]">{item.name}</p>
                <p className="text-xs text-[var(--cm-text-secondary)]">
                  {item.designation} • {item.relationship}
                </p>
              </div>
            </CreativeCard>
          ))}
        </div>
      </CreativeContainer>
    </section>
  );
}
