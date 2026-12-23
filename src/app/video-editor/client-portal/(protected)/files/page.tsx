import type { Metadata } from "next";
import { getCreativeFilesOverview } from "@/actions/creative-portal";
import { PortalFilesView } from "@/components/creative/portal/PortalFilesView";

export const metadata: Metadata = {
  title: "Project Files | Creative Client Portal",
  robots: { index: false, follow: false },
};

export default async function CreativePortalFilesPage() {
  const data = await getCreativeFilesOverview();
  return <PortalFilesView mode="all" data={data} />;
}
