import type { Metadata } from "next";
import { PortfolioSelectionView } from "@/components/selection/PortfolioSelectionView";

export const metadata: Metadata = {
  title: "Bhargava Sri Ram — Developer & Video Editor | Portfolio Selection",
  description:
    "Two Passions. One Vision. Choose between Developer Portfolio (Full-Stack Developer & AI/ML) and Bhargava Sri Ram — Video Editor.",
  alternates: {
    canonical: "/",
  },
};

export default function PortfolioSelectionPage() {
  return <PortfolioSelectionView />;
}
