import type { Metadata } from "next";
import { getCreativeFilesOverview } from "@/actions/creative-portal";
import { PortalFilesView } from "@/components/creative/portal/PortalFilesView";

export const metadata: Metadata = {
  title: "Upload Assets | Creative Client Portal",
  robots: { index: false, follow: false },
};

export default async function CreativePortalUploadsPage() {
  const data = await getCreativeFilesOverview();
  return <PortalFilesView mode="uploads" data={data} />;
}
