import type { Metadata } from "next";
import { PortalForgotPasswordView } from "@/components/creative/portal/PortalAuthViews";

export const metadata: Metadata = {
  title: "Password Recovery | Creative Client Portal",
  robots: { index: false, follow: false },
};

export default function CreativeForgotPasswordPage() {
  return <PortalForgotPasswordView />;
}
