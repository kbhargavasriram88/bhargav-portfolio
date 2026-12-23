import type { Metadata } from "next";
import { getAuthorizedCreativeProjects } from "@/actions/creative-portal";
import { PortalProjectsView } from "@/components/creative/portal/PortalProjectsView";

export const metadata: Metadata = {
  title: "My Projects | Creative Client Portal",
  robots: { index: false, follow: false },
};

export default async function CreativePortalProjectsPage() {
  const projects = await getAuthorizedCreativeProjects();
  return <PortalProjectsView projects={projects} />;
}
