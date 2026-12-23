import { getCreativeClientsAndInvitesAdmin } from "@/actions/bhargav-workspace";
import { CreativeClientsManager } from "@/components/admin/creative/CreativeClientsManager";

export const dynamic = "force-dynamic";

export default async function AdminCreativeClientsPage() {
  const data = await getCreativeClientsAndInvitesAdmin();
  return <CreativeClientsManager clients={data.clients} invitations={data.invitations} />;
}
