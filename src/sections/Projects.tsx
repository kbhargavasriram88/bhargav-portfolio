"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { ExternalLink, BookOpen } from "lucide-react";
import { FaGithub } from "react-icons/fa";
import Link from "next/link";
import Image from "next/image";
import type { getPortfolioProjects } from "@/lib/portfolio-content";

type PortfolioProject = ReturnType<typeof getPortfolioProjects>[number];

export function ProjectsSection({ projects }: { projects: PortfolioProject[] }) {
  const [filter, setFilter] = React.useState("All");
  const [selectedProject, setSelectedProject] = React.useState<PortfolioProject | null>(null);

  const categories = ["All", ...Array.from(new Set(projects.map((p) => p.category)))];

  const filteredProjects = projects.filter(
    (p) => filter === "All" || p.category === filter
  );

  return (
    <section id="projects" className="scroll-mt-16 py-20 md:py-24 border-b border-border bg-muted/30">
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl space-y-3">
            <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground">
              Featured Engineering Projects
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <Button
                key={cat}
                type="button"
                variant={filter === cat ? "default" : "outline"}
                size="sm"
                onClick={() => setFilter(cat)}
                aria-pressed={filter === cat}
                className="rounded-lg h-8 px-3 text-xs font-medium cursor-pointer"
              >
                {cat}
              </Button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredProjects.map((project, index) => {
            const techList = project.technologies;
            return (
              <motion.div
                key={project._id ?? project.title}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{
                  duration: 0.35,
                  delay: Math.min(index, 5) * 0.05,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <Card className="overflow-hidden h-full flex flex-col border-border bg-card hover:border-primary/40 transition-colors duration-150 group shadow-sm dark:shadow-none">
                  {project.imageUrl && (
                    <div className="relative aspect-[3/1] overflow-hidden border-b border-border bg-muted">
                      <Image src={project.imageUrl} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
                    </div>
                  )}

                  <CardContent className="p-6 flex-1 flex flex-col">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <h3 className="text-lg font-semibold text-foreground">
                        {project.title}
                      </h3>
                    </div>
                    <p className="text-muted-foreground text-sm leading-relaxed mb-4 flex-1">
                      {project.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {techList.slice(0, 6).map((t) => (
                        <Badge
                          key={t}
                          variant="secondary"
                          className="rounded-md font-mono font-normal text-[11px]"
                        >
                          {t}
                        </Badge>
                      ))}
                      {techList.length > 6 && (
                        <Badge
                          variant="outline"
                          className="rounded-md font-mono font-normal text-[11px]"
                        >
                          +{techList.length - 6}
                        </Badge>
                      )}
                    </div>

                    <div className="pt-3 border-t border-border flex items-center justify-between gap-2 mt-auto">
                      <span className="text-xs font-mono text-muted-foreground">
                        {project.category}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedProject(project)}
                        className="rounded-lg h-8 px-3 text-xs font-medium gap-1.5 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" strokeWidth={1.5} />
                        Project Details
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Project Case Study Modal */}
      <Dialog
        open={Boolean(selectedProject)}
        onOpenChange={(open) => {
          if (!open) setSelectedProject(null);
        }}
      >
        <DialogContent className="sm:max-w-xl bg-card border border-border p-6 max-h-[85vh] overflow-y-auto">
          {selectedProject && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2 text-xs font-mono text-primary mb-1">
                  <span>{selectedProject.category}</span>
                </div>
                <DialogTitle className="text-xl font-semibold text-foreground">
                  {selectedProject.title}
                </DialogTitle>
                <DialogDescription className="text-sm text-muted-foreground leading-relaxed pt-1">
                  {selectedProject.description}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 pt-2">
                {selectedProject.details && selectedProject.details !== selectedProject.description && (
                  <p className="text-sm leading-relaxed text-muted-foreground">{selectedProject.details}</p>
                )}
                {selectedProject.imageUrl && (
                  <div className="relative overflow-hidden rounded-xl border border-border bg-muted aspect-video">
                    <Image
                      src={selectedProject.imageUrl}
                      alt=""
                      fill
                      sizes="(min-width: 640px) 528px, 90vw"
                      className="object-cover"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                    Tech Stack
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedProject.technologies.map((tech) => (
                      <Badge
                        key={tech}
                        variant="secondary"
                        className="rounded-md font-mono font-normal text-xs"
                      >
                        {tech}
                      </Badge>
                    ))}
                  </div>
                </div>

                {(selectedProject.githubUrl || selectedProject.liveUrl) && (
                  <div className="pt-3 border-t border-border flex flex-wrap items-center justify-end gap-2">
                    {selectedProject.githubUrl && (
                      <Link
                        href={selectedProject.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" }),
                          "rounded-lg gap-1.5"
                        )}
                      >
                        <FaGithub className="w-3.5 h-3.5" />
                        Source Code
                      </Link>
                    )}
                    {selectedProject.liveUrl && (
                      <Link
                        href={selectedProject.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={cn(
                          buttonVariants({ variant: "default", size: "sm" }),
                          "rounded-lg gap-1.5"
                        )}
                      >
                        <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                        Live Preview
                      </Link>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
