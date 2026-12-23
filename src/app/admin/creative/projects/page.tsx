import {
  getCreativeProjectsListAdmin,
  getCreativeProjectWorkspaceAdmin,
} from "@/actions/bhargav-workspace";
import { CreativeProjectsAdminManager } from "@/components/admin/creative/CreativeProjectsAdminManager";

export const dynamic = "force-dynamic";

export default async function AdminCreativeProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>;
}) {
  const resolved = await searchParams;
  const projects = await getCreativeProjectsListAdmin();
  const targetId =
    (typeof resolved?.project === "string" && resolved.project) ||
    projects[0]?._id ||
    "";
  const selectedDetail = targetId
    ? await getCreativeProjectWorkspaceAdmin(targetId)
    : null;

  return (
    <CreativeProjectsAdminManager
      projects={projects}
      selectedDetail={selectedDetail}
    />
  );
}
