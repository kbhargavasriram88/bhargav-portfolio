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
import { ExternalLink, BookOpen, FolderGit2 } from "lucide-react";
import { FaGithub } from "react-icons/fa";
import Link from "next/link";

interface ProjectsSectionProps {
  projects: any[];
}

const DEFAULT_PROJECTS = [
  {
    title: "Roof Top Restaurant",
    category: "Web Development",
    description: "Restaurant Website",
    technologies: ["HTML", "CSS", "JS"],
  },
  {
    title: "Smart Attendance Management System",
    category: "Full Stack",
    description:
      "Full-stack college management platform with role-based portals for teachers and students, automated attendance tracking, assignment management, downloadable reports, and AI-powered face verification.",
    technologies: [
      "HTML5",
      "CSS3",
      "JavaScript (ES6+)",
      "Python",
      "Flask",
      "SQLite",
      "OpenCV",
      "face_recognition",
      "NumPy",
      "Pillow",
      "Chart.js",
      "jsPDF",
      "REST API",
      "Werkzeug Security",
      "Vercel",
      "Git",
    ],
  },
  {
    title: "Kala Tutorial",
    category: "Web Development",
    description: "Educational website for Kala Tutorial tuition.",
    technologies: ["HTML", "CSS", "JS"],
  },
  {
    title: "Sun Nexus Solutions Website",
    category: "Full Stack",
    description:
      "Startup website empowering students with real-world tech skills, projects, and mentorship at Sandip University, Nashik, Maharashtra.",
    technologies: [
      "React.js",
      "Tailwind.css",
      "Node.js",
      "Neon Database",
      "Cloudinary",
      "Vercel",
      "Capacitor.js",
      "Kotlin",
    ],
  },
  {
    title: "Shubhostav",
    category: "Web Development",
    description: "Website for Event Management.",
    technologies: ["React.js", "Tailwind.css"],
  },
  {
    title: "Vivekananda EM High School",
    category: "Full Stack",
    description: "Website for Vivekananda English Medium High School.",
    technologies: [
      "React",
      "Tailwind",
      "Node.js",
      "Express.js",
      "JWT (JSON Web Tokens)",
      "MongoDB (Atlas)",
      "Cloudinary",
      "Vercel",
      "Render",
      "GoDaddy",
    ],
  },
  {
    title: "Nexus Speak AI",
    category: "AI / ML",
    description:
      "Web technology for progress communication skill activity in Sun Nexus Solutions.",
    technologies: ["React.js", "CSS3", "Fast API", "Neon Database", "Vercel", "Render"],
  },
];

export function ProjectsSection({ projects = [] }: ProjectsSectionProps) {
  const activeProjects = projects && projects.length > 0 ? projects : DEFAULT_PROJECTS;
  const [filter, setFilter] = React.useState("All");
  const [selectedProject, setSelectedProject] = React.useState<any | null>(null);

  const categories = ["All", ...Array.from(new Set(activeProjects.map((p) => p.category)))];

  const filteredProjects = activeProjects.filter(
    (p) => filter === "All" || p.category === filter
  );

  const getTechList = (project: any): string[] =>
    Array.from(
      new Set(
        (project.technologies || []).flatMap((t: any) =>
          String(t)
            .split(",")
            .map((s: string) => s.trim())
            .filter(Boolean)
        )
      )
    );

  return (
    <section id="projects" className="py-20 md:py-24 border-b border-border bg-muted/30">
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-mono text-primary">03 // PROJECTS</p>
            <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground">
              Featured Projects
            </h2>
            <p className="text-muted-foreground text-base leading-relaxed">
              Selected engineering work and production applications.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <Button
                key={cat}
                type="button"
                variant={filter === cat ? "default" : "outline"}
                size="sm"
                onClick={() => setFilter(cat)}
                className="rounded-lg h-8 px-3 text-xs font-medium cursor-pointer"
              >
                {cat}
              </Button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project, index) => {
            const techList = getTechList(project);
            return (
              <motion.div
                key={project.title}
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
                  <div className="relative w-full aspect-video bg-muted overflow-hidden border-b border-border flex items-center justify-center">
                    {project.imageUrl ? (
                      <img
                        src={project.imageUrl}
                        alt={project.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground p-6 text-center">
                        <FolderGit2 className="w-7 h-7 text-primary/70" strokeWidth={1.5} />
                        <span className="text-xs font-mono">{project.category}</span>
                      </div>
                    )}
                    {(project.githubUrl || project.liveUrl) && (
                      <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex items-center justify-center gap-3">
                        {project.githubUrl && (
                          <Link
                            href={project.githubUrl}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`${project.title} GitHub`}
                            className={cn(
                              buttonVariants({ size: "icon", variant: "secondary" }),
                              "rounded-lg h-9 w-9"
                            )}
                          >
                            <FaGithub className="w-4 h-4" />
                          </Link>
                        )}
                        {project.liveUrl && (
                          <Link
                            href={project.liveUrl}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`${project.title} Live Demo`}
                            className={cn(
                              buttonVariants({ size: "icon", variant: "default" }),
                              "rounded-lg h-9 w-9"
                            )}
                          >
                            <ExternalLink className="w-4 h-4" strokeWidth={1.5} />
                          </Link>
                        )}
                      </div>
                    )}
                  </div>

                  <CardContent className="p-6 flex-1 flex flex-col">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <h3 className="text-lg font-semibold text-foreground line-clamp-1">
                        {project.title}
                      </h3>
                    </div>
                    <p className="text-muted-foreground text-sm leading-relaxed mb-4 flex-1 line-clamp-3">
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
                        Case Study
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
                {selectedProject.imageUrl && (
                  <div className="overflow-hidden rounded-xl border border-border bg-muted aspect-video">
                    <img
                      src={selectedProject.imageUrl}
                      alt={selectedProject.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                    Tech Stack
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {getTechList(selectedProject).map((tech) => (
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
