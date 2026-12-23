import type { Metadata } from "next";
import { getClientRevisionsOverview } from "@/actions/creative-review";
import { PortalRevisionsView } from "@/components/creative/portal/ReviewOverviewAndRevisions";

export const metadata: Metadata = {
  title: "Revisions | Creative Client Portal",
  robots: { index: false, follow: false },
};

export default async function CreativePortalRevisionsPage() {
  const revisions = await getClientRevisionsOverview();
  return <PortalRevisionsView revisions={revisions} />;
}
