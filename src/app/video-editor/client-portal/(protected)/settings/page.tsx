import type { Metadata } from "next";
import { requireCreativeClientSession } from "@/lib/creative/portal-auth";
import { PortalProfileSettingsView } from "@/components/creative/portal/PortalSecondaryViews";

export const metadata: Metadata = {
  title: "Account Settings | Creative Client Portal",
  robots: { index: false, follow: false },
};

export default async function CreativePortalSettingsPage() {
  const client = await requireCreativeClientSession();
  return <PortalProfileSettingsView client={client} mode="settings" />;
}
