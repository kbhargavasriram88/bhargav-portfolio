"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Clock, ExternalLink } from "lucide-react";
import type { CreativeProject } from "@/lib/creative/types";
import { useCreativeLanguage } from "./CreativeLanguageProvider";
import { CreativeCard, CreativeContainer } from "./CreativeUI";
import { CreativeVideoPlayer } from "./CreativeVideoPlayer";
import { CreativeProjectCard } from "./CreativeProjectCard";

export function CreativeProjectDetail({
  project,
  relatedProjects,
}: {
  project: CreativeProject;
  relatedProjects: CreativeProject[];
}) {
  const { lang, t } = useCreativeLanguage();
  const tr = lang === "te" ? project.translations?.te : undefined;

  const title = tr?.title || project.title;
  const overview = tr?.overview || project.overview;
  const objective = tr?.objective || project.objective;
  const targetAudience = tr?.targetAudience || project.targetAudience;
  const editingRequirements = tr?.editingRequirements || project.editingRequirements;
  const creativeApproach = tr?.creativeApproach || project.creativeApproach;
  const editingProcess = tr?.editingProcess || project.editingProcess;
  const motionGraphicsNotes = tr?.motionGraphicsNotes || project.motionGraphicsNotes;
  const captionStyling = tr?.captionStyling || project.captionStyling;
  const audioEnhancement = tr?.audioEnhancement || project.audioEnhancement;
  const visualImprovements = tr?.visualImprovements || project.visualImprovements;
  const challenges = tr?.challenges || project.challenges;
  const solutions = tr?.solutions || project.solutions;
  const finalOutcome = tr?.finalOutcome || project.finalOutcome;

  const detailBlocks = [
    { label: t.projectDetail.overview, value: overview },
    { label: t.projectDetail.objective, value: objective },
    { label: t.projectDetail.editingRequirements, value: editingRequirements },
    { label: t.projectDetail.creativeApproach, value: creativeApproach },
    { label: t.projectDetail.editingProcess, value: editingProcess },
    { label: t.projectDetail.motionGraphics, value: motionGraphicsNotes },
    { label: t.projectDetail.captionStyling, value: captionStyling },
    { label: t.projectDetail.audioEnhancement, value: audioEnhancement },
    { label: t.projectDetail.visualImprovements, value: visualImprovements },
    { label: t.projectDetail.challenges, value: challenges },
    { label: t.projectDetail.solutions, value: solutions },
    { label: t.projectDetail.finalOutcome, value: finalOutcome },
  ].filter((block) => block.value && block.value.trim().length > 0);

  return (
    <article className="py-10 sm:py-14">
      <CreativeContainer className="space-y-10">
        <div className="space-y-4">
          <Link
            href="/video-editor/work"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--cm-accent-cyan)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cm-focus-ring)] rounded"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t.projectDetail.backToWork}</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="rounded-full border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] px-3 py-1 text-[var(--cm-accent-cyan)]">
              {t.work.categories[project.category]}
            </span>
            <span className="rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3 py-1 text-[var(--cm-accent-cyan)]">
              {t.work.projectTypes[project.projectType]}
            </span>
            {project.duration && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3 py-1 text-[var(--cm-text-secondary)]">
                <Clock className="h-3.5 w-3.5 text-[var(--cm-accent-cyan)]" aria-hidden="true" />
                {project.duration}
              </span>
            )}
          </div>

          <h1 className="cm-heading text-3xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-[var(--cm-text)]">
            {title}
          </h1>

          {project.publishedUrl && (
            <Link
              href={project.publishedUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[var(--cm-accent-cyan)] px-5 py-2 text-sm font-bold text-[var(--cm-accent-cyan-foreground)]"
            >
              <span>{t.projectDetail.watchPublished}</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </div>

        {/* Video Player or Cover Thumbnail */}
        {project.videoSource !== "none" && project.videoUrl ? (
          <CreativeVideoPlayer
            source={project.videoSource}
            url={project.videoUrl}
            title={title}
            posterUrl={project.thumbnail}
            aspectRatio={project.aspectRatio}
            captionsUrl={project.captionsUrl}
          />
        ) : (
          project.thumbnail && (
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-[var(--cm-border)] bg-[#050B19]">
              <Image
                src={project.thumbnail}
                alt={project.thumbnailAlt || title}
                fill
                className="object-cover"
              />
            </div>
          )
        )}

        {/* Metadata Strip */}
        {(project.platform || targetAudience || project.technologies.length > 0 || project.editingTechniques.length > 0) && (
          <CreativeCard className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-5">
            {project.platform && (
              <div>
                <p className="text-xs font-bold uppercase text-[var(--cm-text-secondary)]">
                  {t.projectDetail.platform}
                </p>
                <p className="text-sm font-semibold text-[var(--cm-text)] mt-1">{project.platform}</p>
              </div>
            )}
            {targetAudience && (
              <div>
                <p className="text-xs font-bold uppercase text-[var(--cm-text-secondary)]">
                  {t.projectDetail.targetAudience}
                </p>
                <p className="text-sm font-semibold text-[var(--cm-text)] mt-1">{targetAudience}</p>
              </div>
            )}
            {project.technologies.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase text-[var(--cm-text-secondary)]">
                  {t.projectDetail.toolsUsed}
                </p>
                <p className="text-sm font-semibold text-[var(--cm-text)] mt-1">
                  {project.technologies.join(", ")}
                </p>
              </div>
            )}
            {project.editingTechniques.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase text-[var(--cm-text-secondary)]">
                  {t.projectDetail.techniques}
                </p>
                <p className="text-sm font-semibold text-[var(--cm-text)] mt-1">
                  {project.editingTechniques.join(", ")}
                </p>
              </div>
            )}
          </CreativeCard>
        )}

        {/* Detail Blocks */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {detailBlocks.map((block) => (
            <CreativeCard key={block.label} className="space-y-2">
              <h2 className="cm-heading text-base font-bold text-[var(--cm-accent-cyan)]">
                {block.label}
              </h2>
              <p className="text-sm text-[var(--cm-text-secondary)] leading-relaxed">
                {block.value}
              </p>
            </CreativeCard>
          ))}
        </div>

        {/* Project Gallery */}
        {project.gallery && project.gallery.length > 0 && (
          <div className="space-y-4">
            <h2 className="cm-heading text-2xl font-bold text-[var(--cm-text)]">
              {t.projectDetail.gallery}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {project.gallery.map((asset) => (
                <figure
                  key={asset.url}
                  className="overflow-hidden rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-surface)]"
                >
                  <div className="relative aspect-video w-full">
                    <Image src={asset.url} alt={asset.alt} fill loading="lazy" className="object-cover" />
                  </div>
                  {asset.caption && (
                    <figcaption className="p-3 text-xs text-[var(--cm-text-secondary)]">
                      {asset.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </div>
        )}

        {/* Related Projects */}
        {relatedProjects.length > 0 && (
          <div className="space-y-6 pt-4 border-t border-[var(--cm-border)]">
            <h2 className="cm-heading text-2xl font-bold text-[var(--cm-text)]">
              {t.projectDetail.relatedProjects}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedProjects.map((rel) => (
                <CreativeProjectCard key={rel.id} project={rel} />
              ))}
            </div>
          </div>
        )}
      </CreativeContainer>
    </article>
  );
}
