import type { Metadata } from "next";
import { getCreativePortfolioData } from "@/lib/creative/repository";
import { CreativePricing } from "@/components/creative/CreativePricing";
import { CreativeFAQ } from "@/components/creative/CreativeFAQ";
import { CreativeContact } from "@/components/creative/CreativeContact";

export const metadata: Metadata = {
  title: "Pricing & Packages | Bhargava Sri Ram — Video Editor",
  description:
    "Custom video editing and creative design packages scoped to your project requirements.",
  alternates: {
    canonical: "/video-editor/pricing",
  },
};

export default async function CreativePricingPage() {
  const data = await getCreativePortfolioData();

  return (
    <div className="flex flex-col w-full">
      <CreativePricing packages={data.packages} />
      <CreativeFAQ />
      <CreativeContact contact={data.contact} />
    </div>
  );
}
