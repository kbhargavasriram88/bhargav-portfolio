import type { Metadata } from "next";
import { getCreativePortfolioData } from "@/lib/creative/repository";
import { CreativeServices } from "@/components/creative/CreativeServices";
import { CreativePricing } from "@/components/creative/CreativePricing";
import { CreativeContact } from "@/components/creative/CreativeContact";

export const metadata: Metadata = {
  title: "Creative Services | Bhargava Sri Ram — Video Editor",
  description:
    "Short-form & long-form video editing, motion graphics, thumbnail design, graphic design, audio enhancement, and captions.",
  alternates: {
    canonical: "/video-editor/services",
  },
};

export default async function CreativeServicesPage() {
  const data = await getCreativePortfolioData();

  return (
    <div className="flex flex-col w-full">
      <CreativeServices services={data.services} showPageLink={false} />
      <CreativePricing packages={data.packages} />
      <CreativeContact contact={data.contact} />
    </div>
  );
}
