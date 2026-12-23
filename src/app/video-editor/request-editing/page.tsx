import type { Metadata } from "next";
import { CreativeRequestForm } from "@/components/creative/request/CreativeRequestForm";
import { isValidCreativeServiceId } from "@/lib/creative/request-validation";

export const metadata: Metadata = {
  title: "Request Video Editing | Bhargava Sri Ram — Video Editor",
  description:
    "Submit your video editing, motion graphics, thumbnail design, or creator package requirements for review and custom quotation.",
  alternates: {
    canonical: "/video-editor/request-editing",
  },
};

export default async function RequestEditingPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>;
}) {
  const resolved = await searchParams;
  const rawService = typeof resolved?.service === "string" ? resolved.service : undefined;
  const initialService = isValidCreativeServiceId(rawService) ? rawService : undefined;

  return <CreativeRequestForm initialService={initialService} />;
}
