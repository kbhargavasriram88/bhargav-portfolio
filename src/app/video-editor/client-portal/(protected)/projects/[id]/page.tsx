import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAuthorizedCreativeProjectDetail } from "@/actions/creative-portal";
import { PortalProjectDetailView } from "@/components/creative/portal/PortalProjectDetailView";

export const metadata: Metadata = {
  title: "Project Details | Creative Client Portal",
  robots: { index: false, follow: false },
};

export default async function CreativePortalProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let detail = null;
  try {
    detail = await getAuthorizedCreativeProjectDetail(id);
  } catch {
    detail = null;
  }
  if (!detail) notFound();
  return <PortalProjectDetailView detail={detail} />;
}
