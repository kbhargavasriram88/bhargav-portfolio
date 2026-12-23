import { getCreativeCmsDataAdmin } from "@/actions/bhargav-workspace";
import { CreativeCmsManager } from "@/components/admin/creative/CreativeCmsManager";

export const dynamic = "force-dynamic";

export default async function AdminCreativeContentPage() {
  const data = await getCreativeCmsDataAdmin();
  return <CreativeCmsManager data={data} />;
}
