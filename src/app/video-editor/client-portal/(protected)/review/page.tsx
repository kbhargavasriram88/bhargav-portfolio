import type { Metadata } from "next";
import { getClientReviewOverview } from "@/actions/creative-review";
import { PortalReviewOverviewView } from "@/components/creative/portal/ReviewOverviewAndRevisions";

export const metadata: Metadata = {
  title: "Review Studio | Creative Client Portal",
  robots: { index: false, follow: false },
};

export default async function CreativePortalReviewPage() {
  const items = await getClientReviewOverview();
  return <PortalReviewOverviewView items={items} />;
}
