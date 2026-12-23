"use client";

import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Briefcase, Trophy } from "lucide-react";

interface ExperienceSectionProps {
  experience: any[];
}

const DEFAULT_EXPERIENCE = [
  {
    type: "Leadership",
    title: "Founder & CEO",
    organization: "Bhargav Tech Solutions",
    duration: "Present",
    description:
      "Building innovative platforms that help students learn, build, and become industry-ready.",
  },
  {
    type: "Internship",
    title: "Frontend Developer Intern",
    organization: "Agneyra Technologies",
    duration: "Internship",
    description: "Frontend developer internship at Agneyra Technologies.",
  },
  {
    type: "Experience",
    title: "Full Stack Developer",
    organization: "Sun Nexus Solutions",
    duration: "Present",
    description: "Working as a Full Stack Developer in Sun Nexus Solutions.",
  },
];

export function ExperienceSection({ experience = [] }: ExperienceSectionProps) {
  const activeExperience = experience && experience.length > 0 ? experience : DEFAULT_EXPERIENCE;

  return (
    <section id="experience" className="py-20 md:py-24 border-b border-border bg-muted/30">
      <div className="container mx-auto px-4 md:px-6">
        <div className="max-w-2xl mb-12 space-y-3">
          <p className="text-xs font-mono text-primary">05 // EXPERIENCE</p>
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground">
            Experience &amp; Leadership
          </h2>
          <p className="text-muted-foreground text-base leading-relaxed">
            Professional roles, internships, and technical leadership.
          </p>
        </div>

        <div className="max-w-4xl">
          <div className="border-l border-border pl-6 space-y-6">
            {activeExperience.map((exp: any, index: number) => (
              <motion.div
                key={exp.title}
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
                        {exp.type}
                      </span>
                      <span className="text-xs font-mono text-muted-foreground tabular-nums">{exp.duration}</span>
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
