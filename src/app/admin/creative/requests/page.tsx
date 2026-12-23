import { listCreativeRequestsAdmin } from "@/actions/creative-requests";
import { getCreativeClientsAndInvitesAdmin } from "@/actions/bhargav-workspace";
import { CreativeRequestsManager } from "@/components/admin/creative/CreativeRequestsManager";

export const dynamic = "force-dynamic";

export default async function AdminCreativeRequestsPage() {
  const [reqData, clientsData] = await Promise.all([
    listCreativeRequestsAdmin({ limit: 50 }),
    getCreativeClientsAndInvitesAdmin(),
  ]);

  return (
    <CreativeRequestsManager
      initialItems={reqData.items}
      clients={clientsData.clients}
    />
  );
}
