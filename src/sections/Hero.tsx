"use client";

import { motion } from "framer-motion";
import { ArrowRight, FileText, Code2 } from "lucide-react";
import { FaGithub, FaLinkedin } from "react-icons/fa";
import Image from "next/image";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import type { PortfolioSettings } from "@/lib/portfolio-content";
import { cn } from "@/lib/utils";

export function HeroSection({ settings }: { settings: PortfolioSettings }) {
  const { hero, socialLinks } = settings;
  const hasPortrait = hero.profileImageUrl && hero.profileImageUrl !== "/placeholder-profile.svg";

  return (
    <section id="home" className="relative scroll-mt-16 border-b border-border bg-background py-16 md:py-24">
      <div className="container mx-auto grid grid-cols-1 items-center gap-10 px-4 md:px-6 lg:grid-cols-12 lg:gap-16">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-6 lg:col-span-7"
        >
          {hero.availableForHire && (
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 font-mono text-xs text-muted-foreground">
              <span className="size-2 animate-pulse rounded-full bg-primary" aria-hidden="true" />
              Open to engineering opportunities
            </p>
          )}

          <div className="space-y-3">
            <h1 className="text-4xl font-bold leading-[1.06] tracking-[-0.04em] sm:text-5xl lg:text-6xl">{hero.heading}</h1>
            <p className="font-mono text-sm font-medium text-primary sm:text-base">{hero.subheading}</p>
          </div>
          <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">{hero.description}</p>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link href="#projects" className={cn(buttonVariants({ size: "lg" }), "h-11 gap-2 rounded-lg px-5")}>
              View Projects <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link href="/resume" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-11 gap-2 rounded-lg px-5")}>
              <FileText className="size-4" aria-hidden="true" /> Resume
            </Link>
          </div>

          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
            <a href={socialLinks.github} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:text-foreground">
              <FaGithub className="size-4" aria-hidden="true" /> GitHub
            </a>
            <a href={socialLinks.linkedin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:text-foreground">
              <FaLinkedin className="size-4" aria-hidden="true" /> LinkedIn
            </a>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="flex lg:col-span-5 lg:justify-end"
        >
          <div className="w-full max-w-[380px] rounded-2xl border border-border bg-card p-3 shadow-sm dark:shadow-none">
            {hasPortrait ? (
              <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-muted">
                <Image src={hero.profileImageUrl} alt={hero.heading} fill sizes="(max-width: 412px) calc(100vw - 56px), 354px" className="object-cover" preload />
              </div>
            ) : (
              <div className="flex min-h-40 flex-col items-start justify-end gap-3 rounded-xl border border-border bg-muted p-6 lg:aspect-[4/5]">
                <Code2 className="mb-auto size-8 text-primary" aria-hidden="true" />
                <p className="font-mono text-xs text-muted-foreground">Computer Science &amp; Engineering</p>
                <p className="max-w-64 text-xl font-semibold tracking-tight">Artificial Intelligence &amp; Machine Learning</p>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
