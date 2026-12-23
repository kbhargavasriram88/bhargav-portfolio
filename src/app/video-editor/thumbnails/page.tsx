import type { Metadata } from "next";
import { getCreativeThumbnails } from "@/lib/creative/repository";
import { CreativeThumbnailGallery } from "@/components/creative/CreativeThumbnailGallery";

export const metadata: Metadata = {
  title: "Thumbnail Gallery | Bhargava Sri Ram — Video Editor",
  description:
    "YouTube thumbnails, Shorts covers, and educational visual concepts designed by Bhargava Sri Ram.",
  alternates: {
    canonical: "/video-editor/thumbnails",
  },
};

export default async function CreativeThumbnailsPage() {
  const items = await getCreativeThumbnails();
  return <CreativeThumbnailGallery items={items} />;
}
