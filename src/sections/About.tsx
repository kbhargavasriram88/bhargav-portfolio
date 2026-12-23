"use client";

import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { GraduationCap, Target, Route } from "lucide-react";

interface AboutSectionProps {
  settings: any;
}

export function AboutSection({ settings }: AboutSectionProps) {
  const about = settings?.about || {
    journey: "Started coding out of curiosity, evolved into a passion. I specialize in full-stack development with a strong focus on modern JavaScript frameworks and scalable backend architectures. Always eager to explore AI/ML integrations.",
    careerGoals: "My objective is to build impactful products that solve real-world problems. I am looking forward to collaborating with innovative teams, acquiring new skills, and contributing to open-source communities.",
    education: [
      { title: "B.Tech CSE AI & ML", status: "Present" },
      { title: "Intermediate", status: "Completed" },
      { title: "SSC", status: "Completed" }
    ]
  };

  return (
    <section id="about" className="py-20 md:py-24 border-b border-border bg-muted/30">
      <div className="container mx-auto px-4 md:px-6">
        <div className="max-w-2xl mb-12 space-y-3">
          <p className="text-xs font-mono text-primary">01 // ABOUT</p>
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground">About Me</h2>
          <p className="text-muted-foreground text-base leading-relaxed">
            A developer focused on building reliable, scalable, and user-centric software.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <Card className="h-full border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none">
              <CardContent className="p-6 space-y-4">
                <div className="w-10 h-10 bg-muted border border-border rounded-lg flex items-center justify-center text-muted-foreground">
                  <Route className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <h3 className="text-lg font-medium text-foreground">My Journey</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {about.journey}
                </p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.35, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          >
            <Card className="h-full border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none">
              <CardContent className="p-6 space-y-4">
                <div className="w-10 h-10 bg-muted border border-border rounded-lg flex items-center justify-center text-muted-foreground">
                  <Target className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <h3 className="text-lg font-medium text-foreground">Career Goals</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {about.careerGoals}
                </p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.35, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          >
            <Card className="h-full border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none">
              <CardContent className="p-6 space-y-5">
                <div className="w-10 h-10 bg-primary/10 border border-primary/20 rounded-lg flex items-center justify-center text-primary">
                  <GraduationCap className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <h3 className="text-lg font-medium text-foreground">Education</h3>

                <div className="space-y-4 border-l border-border pl-4">
                  {about.education.map((edu: any, index: number) => (
                    <div key={index} className="relative">
                      <span className="absolute -left-[21px] top-1.5 w-2 h-2 rounded-full bg-primary" />
                      <h4 className="text-sm font-medium text-foreground">{edu.title}</h4>
                      <p className="text-xs font-mono text-muted-foreground mt-0.5">{edu.status}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
