import { redirect } from "next/navigation";
import { getActiveCreativeClientSession } from "@/lib/creative/portal-auth";

export const dynamic = "force-dynamic";

export default async function CreativeClientPortalIndexPage() {
  const session = await getActiveCreativeClientSession();
  if (session) {
    redirect("/video-editor/client-portal/dashboard");
  }
  redirect("/video-editor/client-portal/login");
}
