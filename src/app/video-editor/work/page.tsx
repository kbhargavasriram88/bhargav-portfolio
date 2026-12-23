import type { Metadata } from "next";
import { getPublishedCreativeProjects } from "@/lib/creative/repository";
import { CreativeWorkGallery } from "@/components/creative/CreativeWorkGallery";

export const metadata: Metadata = {
  title: "Creative Work Gallery | Bhargava Sri Ram — Video Editor",
  description:
    "Browse short-form videos, long-form edits, educational technology videos, motion graphics, and before-and-after showcases.",
  alternates: {
    canonical: "/video-editor/work",
  },
};

export default async function CreativeWorkPage() {
  const projects = await getPublishedCreativeProjects();
  return <CreativeWorkGallery projects={projects} />;
}
