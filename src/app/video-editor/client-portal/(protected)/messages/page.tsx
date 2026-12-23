import type { Metadata } from "next";
import { getCreativeMessagesOverview } from "@/actions/creative-portal";
import { PortalMessagesView } from "@/components/creative/portal/PortalSecondaryViews";

export const metadata: Metadata = {
  title: "Messages | Creative Client Portal",
  robots: { index: false, follow: false },
};

export default async function CreativePortalMessagesPage() {
  const threads = await getCreativeMessagesOverview();
  return <PortalMessagesView threads={threads} />;
}
