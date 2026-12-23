import type { Metadata } from "next";
import { PortalResetPasswordView } from "@/components/creative/portal/PortalAuthViews";

export const metadata: Metadata = {
  title: "Reset Password | Creative Client Portal",
  robots: { index: false, follow: false },
};

export default async function CreativeResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const resolved = await searchParams;
  const token = typeof resolved?.token === "string" ? resolved.token : "";
  return <PortalResetPasswordView token={token} />;
}
