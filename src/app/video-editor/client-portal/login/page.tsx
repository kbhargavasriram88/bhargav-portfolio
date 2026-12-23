import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  getActiveCreativeClientSession,
  validateSafePortalReturnUrl,
} from "@/lib/creative/portal-auth";
import { PortalLoginView } from "@/components/creative/portal/PortalAuthViews";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Client Login | Bhargava Sri Ram — Video Editor",
  robots: { index: false, follow: false },
};

export default async function CreativeClientLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const resolved = await searchParams;
  const callbackUrl = validateSafePortalReturnUrl(resolved?.callbackUrl);
  const existing = await getActiveCreativeClientSession();
  if (existing) {
    redirect(callbackUrl);
  }
  return <PortalLoginView callbackUrl={callbackUrl} />;
}
