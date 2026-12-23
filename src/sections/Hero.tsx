"use client";

import { motion } from "framer-motion";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ArrowRight, Mail, User } from "lucide-react";
import { FaGithub, FaLinkedin } from "react-icons/fa";
import Link from "next/link";
import Image from "next/image";

interface HeroSectionProps {
  settings: any;
}

export function HeroSection({ settings }: HeroSectionProps) {
  const hero = settings?.hero || {
    heading: "KADALI BHARGAVA SRI RAM",
    subheading: "Full-Stack Developer & AI/ML Enthusiast",
    description: "Building scalable web applications and intelligent digital experiences.",
    resumeUrl: "",
    profileImageUrl: "/placeholder-profile.svg",
    availableForHire: true,
  };

  const socials = settings?.socialLinks || {
    github: "https://github.com",
    linkedin: "https://linkedin.com",
    email: "mailto:k.bhargavasriram88@gmail.com",
  };

  return (
    <section id="home" className="relative py-20 md:py-28 border-b border-border bg-background">
      <div className="container mx-auto px-4 md:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left Column */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7 space-y-6 order-2 lg:order-1"
          >
            {hero.availableForHire !== false && (
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-card text-xs font-mono text-muted-foreground w-fit">
                <span className="h-2 w-2 rounded-full bg-primary animate-pulse" aria-hidden="true" />
                <span>Available for opportunities</span>
              </div>
            )}

            <div className="space-y-3">
              <p className="text-sm font-mono text-primary">
                Full-Stack Developer &amp; AI/ML Enthusiast
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.03em] leading-[1.06] text-foreground">
                KADALI BHARGAVA SRI RAM
              </h1>
            </div>

            <p className="max-w-xl text-base sm:text-lg text-muted-foreground leading-relaxed">
              Building scalable web applications and intelligent digital experiences.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="#contact"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "rounded-lg h-11 px-6 text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 gap-2 transition-colors"
                )}
              >
                <User className="w-4 h-4" strokeWidth={1.5} />
                <span>Hire Me</span>
              </Link>
              <Link
                href="#projects"
                className={cn(
                  buttonVariants({ size: "lg", variant: "outline" }),
                  "rounded-lg h-11 px-6 text-sm font-medium border-border bg-card hover:bg-muted gap-2 transition-colors"
                )}
              >
                <span>View Projects</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </Link>
            </div>

            {/* Metrics Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-border">
              <div className="space-y-1">
                <p className="text-2xl font-mono font-semibold tabular-nums text-foreground">20+</p>
                <p className="text-xs text-muted-foreground">Repositories</p>
              </div>
              <div className="space-y-1">
                <p className="text-2xl font-mono font-semibold tabular-nums text-foreground">10+</p>
                <p className="text-xs text-muted-foreground">Contributions</p>
              </div>
              <div className="space-y-1">
                <p className="text-2xl font-mono font-semibold tabular-nums text-foreground">500+</p>
                <p className="text-xs text-muted-foreground">Connections</p>
              </div>
              <div className="space-y-1">
                <p className="text-2xl font-mono font-semibold tabular-nums text-foreground">15+</p>
                <p className="text-xs text-muted-foreground">Recommendations</p>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <span className="text-xs font-mono text-muted-foreground">Connect</span>
              {[
                { icon: FaGithub, href: socials.github || "https://github.com", label: "GitHub" },
                { icon: FaLinkedin, href: socials.linkedin || "https://linkedin.com", label: "LinkedIn" },
                {
                  icon: Mail,
                  href: socials.email
                    ? socials.email.startsWith("mailto:")
                      ? socials.email
                      : `mailto:${socials.email}`
                    : "mailto:k.bhargavasriram88@gmail.com",
                  label: "Email",
                },
              ].map((social, i) => (
                <Link
                  key={i}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={social.label}
                  className="p-2 rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                >
                  <social.icon className="w-4 h-4" />
                </Link>
              ))}
            </div>
          </motion.div>

          {/* Right Column — Framed Portrait */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5 order-1 lg:order-2 flex justify-center lg:justify-end"
          >
            <div className="w-full max-w-[380px] rounded-2xl border border-border bg-card p-3 shadow-sm dark:shadow-none">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl border border-border bg-muted">
                <Image
                  src={hero.profileImageUrl || "/placeholder-profile.svg"}
                  alt="Kadali Bhargava Sri Ram"
                  fill
                  sizes="(max-width: 1024px) 380px, 380px"
                  className="object-cover"
                  priority
                />
              </div>
              <div className="mt-3 px-1 text-xs font-mono text-muted-foreground">
                <span>Kadali Bhargava Sri Ram</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
