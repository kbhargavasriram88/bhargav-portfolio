import type { Metadata } from "next";
import { getCreativeNotifications } from "@/actions/creative-portal";
import { PortalNotificationsView } from "@/components/creative/portal/PortalSecondaryViews";

export const metadata: Metadata = {
  title: "Notifications | Creative Client Portal",
  robots: { index: false, follow: false },
};

export default async function CreativePortalNotificationsPage() {
  const items = await getCreativeNotifications();
  return <PortalNotificationsView initialItems={items} />;
}
