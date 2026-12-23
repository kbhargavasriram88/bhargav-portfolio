import type { Metadata } from "next";
import { getCreativeDashboardData } from "@/actions/creative-portal";
import { PortalDashboardView } from "@/components/creative/portal/PortalDashboardView";

export const metadata: Metadata = {
  title: "Dashboard | Creative Client Portal",
  robots: { index: false, follow: false },
};

export default async function CreativePortalDashboardPage() {
  const data = await getCreativeDashboardData();
  return <PortalDashboardView data={data} />;
}
