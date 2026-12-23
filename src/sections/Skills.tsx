"use client";

import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { getSkillGroups } from "@/lib/portfolio-content";

export function SkillsSection({ groups }: { groups: ReturnType<typeof getSkillGroups> }) {
  return (
    <section id="skills" className="scroll-mt-16 border-b border-border bg-background py-20 md:py-24">
      <div className="container mx-auto px-4 md:px-6">
        <h2 className="mb-8 text-3xl font-semibold tracking-tight md:text-4xl">Technical Arsenal</h2>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map(({ label, skills }, index) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
            >
              <Card className="h-full border-border bg-card shadow-sm dark:shadow-none">
                <CardContent className="space-y-4 p-6">
                  <h3 className="font-semibold">{label}</h3>
                  <ul className="flex flex-wrap gap-2">
                    {skills.map((skill) => (
                      <li key={skill}><Badge variant="secondary" className="rounded-md font-mono font-normal">{skill}</Badge></li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
