"use client";

import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Briefcase, Trophy } from "lucide-react";

import type { getPortfolioExperience } from "@/lib/portfolio-content";

export function ExperienceSection({ experience }: { experience: ReturnType<typeof getPortfolioExperience> }) {
  return (
    <section id="experience" className="scroll-mt-16 py-20 md:py-24 border-b border-border bg-muted/30">
      <div className="container mx-auto px-4 md:px-6">
        <div className="max-w-2xl mb-12 space-y-3">
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground">
            Experience &amp; Leadership
          </h2>
        </div>

        <div className="max-w-4xl">
          <div className="border-l border-border pl-6 space-y-6">
            {experience.map((exp, index) => (
              <motion.div
                key={exp._id ?? exp.title + exp.organization}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: Math.min(index, 5) * 0.05, ease: [0.22, 1, 0.36, 1] }}
                className="relative"
              >
                <span className="absolute -left-[29px] top-6 w-2.5 h-2.5 rounded-full bg-primary ring-4 ring-background" />
                <Card className="border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none">
                  <CardContent className="p-6 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-mono text-primary">
                        {exp.type === "Leadership" ? (
                          <Trophy className="w-3.5 h-3.5" strokeWidth={1.5} />
                        ) : (
                          <Briefcase className="w-3.5 h-3.5" strokeWidth={1.5} />
                        )}
                        {exp.type === "Work" ? "Experience" : exp.type}
                      </span>
                      {exp.duration && <span className="text-xs font-mono text-muted-foreground tabular-nums">{exp.duration}</span>}
                    </div>
                    <h3 className="text-lg font-medium text-foreground">{exp.title}</h3>
                    <p className="text-sm text-muted-foreground font-medium">{exp.organization}</p>
                    <p className="text-sm text-muted-foreground leading-relaxed pt-1">{exp.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
