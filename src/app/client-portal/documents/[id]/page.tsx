import { ClientDocumentReview } from "@/components/onboarding/ClientDocumentReview";

export const dynamic = "force-dynamic";

export default async function ClientDocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ClientDocumentReview documentId={id} />;
}
