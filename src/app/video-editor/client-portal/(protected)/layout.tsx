import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getActiveCreativeClientSession } from "@/lib/creative/portal-auth";
import { PortalShell } from "@/components/creative/portal/PortalShell";

export const metadata: Metadata = {
  title: "Creative Client Portal | Bhargava Sri Ram",
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = "force-dynamic";

export default async function ProtectedCreativePortalLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const client = await getActiveCreativeClientSession();
  if (!client) {
    redirect("/video-editor/client-portal/login");
  }

  return <PortalShell client={client}>{children}</PortalShell>;
}
