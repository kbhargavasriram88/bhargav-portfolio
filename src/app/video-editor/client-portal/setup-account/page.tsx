import type { Metadata } from "next";
import { inspectCreativeInvitation } from "@/actions/creative-provisioning";
import { PortalSetupView } from "@/components/creative/portal/PortalAuthViews";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Account Setup | Creative Client Portal",
  robots: { index: false, follow: false },
};

export default async function CreativeSetupAccountPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const resolved = await searchParams;
  const token = typeof resolved?.token === "string" ? resolved.token : "";
  const inspection = token
    ? await inspectCreativeInvitation(token)
    : ({ valid: false, reason: "INVALID" } as const);

  return (
    <PortalSetupView
      token={token}
      valid={inspection.valid}
      email={inspection.valid ? inspection.email : undefined}
      existingUser={inspection.valid ? inspection.existingUser : undefined}
    />
  );
}
