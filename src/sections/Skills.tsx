"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface SkillsSectionProps {
  skills: any[];
}

const DEFAULT_SKILLS = [
  { name: "Python", category: "AI/ML", progress: 60, level: "Intermediate" },
  { name: "SQL", category: "Database", progress: 70, level: "Intermediate" },
  { name: "MongoDB", category: "Database", progress: 60, level: "Intermediate" },
  { name: "NeonDB", category: "Database", progress: 60, level: "Intermediate" },
  { name: "Vercel", category: "Deployment", progress: 85, level: "Proficient" },
  { name: "Netlify", category: "Deployment", progress: 85, level: "Proficient" },
  { name: "HTML", category: "Frontend", progress: 80, level: "Proficient" },
  { name: "CSS", category: "Frontend", progress: 70, level: "Intermediate" },
  { name: "JavaScript", category: "Frontend", progress: 65, level: "Intermediate" },
  { name: "React.js", category: "Frontend", progress: 60, level: "Intermediate" },
  { name: "GitHub", category: "Version Control", progress: 85, level: "Proficient" },
  { name: "Git", category: "Version Control", progress: 75, level: "Intermediate" },
];

const CATEGORY_ORDER = ["All", "AI/ML", "Database", "Deployment", "Frontend", "Version Control"];

export function SkillsSection({ skills = [] }: SkillsSectionProps) {
  const activeSkills = skills && skills.length > 0 ? skills : DEFAULT_SKILLS;
  const [selectedCategory, setSelectedCategory] = React.useState("All");
  const [viewMode, setViewMode] = React.useState<"tiers" | "metrics">("metrics");

  const dynamicCategories = Array.from(new Set(activeSkills.map((s) => s.category)));
  const filterCategories = [
    "All",
    ...CATEGORY_ORDER.slice(1).filter((c) => dynamicCategories.includes(c)),
    ...dynamicCategories.filter((c) => !CATEGORY_ORDER.includes(c)),
  ];

  const visibleCategories =
    selectedCategory === "All"
      ? filterCategories.slice(1)
      : filterCategories.slice(1).filter((c) => c === selectedCategory);

  return (
    <section id="skills" className="py-20 md:py-24 border-b border-border bg-background">
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-mono text-primary">02 // SKILLS</p>
            <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground">
              Technical Arsenal
            </h2>
            <p className="text-muted-foreground text-base leading-relaxed">
              Tools and frameworks used to build and ship production applications.
            </p>
          </div>

          {/* View Toggle: Clean Tiers vs Metrics View */}
          <div
            role="group"
            aria-label="Skills view mode"
            className="inline-flex items-center rounded-lg border border-border bg-card p-1 self-start lg:self-auto"
          >
            <button
              type="button"
              onClick={() => setViewMode("tiers")}
              aria-pressed={viewMode === "tiers"}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                viewMode === "tiers"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Clean Tiers
            </button>
            <button
              type="button"
              onClick={() => setViewMode("metrics")}
              aria-pressed={viewMode === "metrics"}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                viewMode === "metrics"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Metrics View
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-2 mb-10">
          {filterCategories.map((cat) => (
            <Button
              key={cat}
              type="button"
              variant={selectedCategory === cat ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(cat)}
              className="rounded-lg h-8 px-3 text-xs font-medium cursor-pointer"
            >
              {cat}
            </Button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {visibleCategories.map((category, catIndex) => (
            <motion.div
              key={category}
              initial={{ opacity: 0, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: catIndex * 0.04, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-4"
            >
              <h3 className="text-base font-semibold text-foreground flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-md bg-muted border border-border flex items-center justify-center text-xs font-mono text-primary">
                  {String(catIndex + 1).padStart(2, "0")}
                </span>
                {category}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeSkills
                  .filter((s: any) => s.category === category)
                  .map((skill: any) => (
                    <Card key={skill.name} className="border-border bg-card shadow-none">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-baseline gap-2">
                          <span className="text-sm font-medium text-foreground truncate">
                            {skill.name}
                          </span>
                          {viewMode === "metrics" ? (
                            <span className="text-xs font-mono tabular-nums text-primary shrink-0">
                              {skill.progress}%
                            </span>
                          ) : (
                            <span className="text-xs font-mono text-muted-foreground shrink-0">
                              {skill.level || "Intermediate"}
                            </span>
                          )}
                        </div>
                        {viewMode === "metrics" && (
                          <div className="w-full bg-muted h-1.5 rounded-full overflow-hidden mt-2.5">
                            <div
                              className="bg-primary h-full rounded-full"
                              style={{ width: `${skill.progress}%` }}
                            />
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
