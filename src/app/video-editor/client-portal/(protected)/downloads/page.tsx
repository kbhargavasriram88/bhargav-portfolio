import type { Metadata } from "next";
import { getClientReleasedDeliverables } from "@/actions/creative-review";
import { getCreativeFilesOverview } from "@/actions/creative-portal";
import { PortalDeliverablesDownloadsView } from "@/components/creative/portal/ReviewOverviewAndRevisions";
import { PortalFilesView } from "@/components/creative/portal/PortalFilesView";

export const metadata: Metadata = {
  title: "Downloads | Creative Client Portal",
  robots: { index: false, follow: false },
};

export default async function CreativePortalDownloadsPage() {
  const [deliverablesData, filesData] = await Promise.all([
    getClientReleasedDeliverables(),
    getCreativeFilesOverview(),
  ]);
  return (
    <div className="space-y-8">
      <PortalDeliverablesDownloadsView data={deliverablesData} />
      <PortalFilesView mode="downloads" data={filesData} />
    </div>
  );
}
