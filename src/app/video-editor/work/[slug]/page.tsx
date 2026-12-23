import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getCreativeProjectBySlug,
  getPublishedCreativeProjects,
} from "@/lib/creative/repository";
import { CreativeProjectDetail } from "@/components/creative/CreativeProjectDetail";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getCreativeProjectBySlug(slug);

  if (!project) {
    return {
      title: "Project Not Found | Bhargava Sri Ram — Video Editor",
    };
  }

  return {
    title: `${project.title} | Bhargava Sri Ram — Video Editor`,
    description: project.description,
    alternates: {
      canonical: `/video-editor/work/${project.slug}`,
    },
  };
}

export default async function CreativeProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await getCreativeProjectBySlug(slug);

  if (!project) {
    notFound();
  }

  const allProjects = await getPublishedCreativeProjects();
  const related = allProjects
    .filter((p) => p.slug !== project.slug && p.category === project.category)
    .slice(0, 3);

  return <CreativeProjectDetail project={project} relatedProjects={related} />;
}
