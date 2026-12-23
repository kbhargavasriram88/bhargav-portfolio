import type { Metadata } from "next";
import { getCreativePortfolioData } from "@/lib/creative/repository";
import { CreativeHero } from "@/components/creative/CreativeHero";
import { CreativeShowreel } from "@/components/creative/CreativeShowreel";
import { CreativeAbout } from "@/components/creative/CreativeAbout";
import { CreativeStats } from "@/components/creative/CreativeStats";
import { CreativeFeaturedWork } from "@/components/creative/CreativeFeaturedWork";
import { CreativeBeforeAfter } from "@/components/creative/CreativeBeforeAfter";
import { CreativeSkills } from "@/components/creative/CreativeSkills";
import { CreativeServices } from "@/components/creative/CreativeServices";
import { CreativePricing } from "@/components/creative/CreativePricing";
import { CreativeWorkflow } from "@/components/creative/CreativeWorkflow";
import { CreativeTestimonials } from "@/components/creative/CreativeTestimonials";
import { CreativeFAQ } from "@/components/creative/CreativeFAQ";
import { CreativeContact } from "@/components/creative/CreativeContact";

export const metadata: Metadata = {
  title: "Bhargava Sri Ram — Video Editor & Creative Content Creator",
  description:
    "Turning raw footage into powerful visual stories. Explore video editing, motion graphics, thumbnails, creative services, and workflow by Bhargava Sri Ram.",
  alternates: {
    canonical: "/video-editor",
  },
};

export default async function VideoEditorHomePage() {
  const data = await getCreativePortfolioData();

  return (
    <div className="flex flex-col w-full">
      <CreativeHero
        showreel={data.showreel}
        tools={data.tools}
        contact={data.contact}
      />
      <CreativeShowreel showreel={data.showreel} />
      <CreativeAbout />
      <CreativeStats stats={data.stats} />
      <CreativeFeaturedWork projects={data.projects} />
      <CreativeBeforeAfter items={data.beforeAfterItems} />
      <CreativeSkills tools={data.tools} />
      <CreativeServices services={data.services} />
      <CreativePricing packages={data.packages} />
      <CreativeWorkflow />
      <CreativeTestimonials testimonials={data.testimonials} />
      <CreativeFAQ />
      <CreativeContact contact={data.contact} />
    </div>
  );
}
