import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProjectReviewWorkspace } from "@/actions/creative-review";
import { ReviewStudioView } from "@/components/creative/portal/ReviewStudioView";

export const metadata: Metadata = {
  title: "Video Review Studio | Creative Client Portal",
  robots: { index: false, follow: false },
};

export default async function CreativePortalProjectReviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ version?: string }>;
}) {
  const { id } = await params;
  const resolvedSearch = await searchParams;
  const versionId = typeof resolvedSearch?.version === "string" ? resolvedSearch.version : undefined;

  let workspace = null;
  try {
    workspace = await getProjectReviewWorkspace(id, versionId);
  } catch {
    workspace = null;
  }

  if (!workspace) {
    notFound();
  }

  return <ReviewStudioView key={workspace.selectedVersionId || "none"} workspace={workspace} />;
}
