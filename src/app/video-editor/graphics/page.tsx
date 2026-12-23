import type { Metadata } from "next";
import { getCreativeGraphics } from "@/lib/creative/repository";
import { CreativeGraphicsGallery } from "@/components/creative/CreativeGraphicsGallery";

export const metadata: Metadata = {
  title: "Graphic Design Gallery | Bhargava Sri Ram — Video Editor",
  description:
    "Social media posts, posters, multi-slide carousels, and channel banners designed by Bhargava Sri Ram.",
  alternates: {
    canonical: "/video-editor/graphics",
  },
};

export default async function CreativeGraphicsPage() {
  const items = await getCreativeGraphics();
  return <CreativeGraphicsGallery items={items} />;
}
