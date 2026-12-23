import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CertificationsSection } from "@/sections/Certifications";
import { PORTFOLIO_NAME } from "@/lib/portfolio-content";
import { getPortfolioCertificates, getPortfolioSettings } from "@/lib/portfolio-data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { certificates } = await getPortfolioSettings();
  return {
    title: certificates.title + " | " + PORTFOLIO_NAME,
    description: certificates.description,
    alternates: { canonical: "/certificates" },
  };
}

export default async function CertificatesPage() {
  const settings = await getPortfolioSettings();
  if (!settings.certificates.enabled) redirect("/");

  const certificates = await getPortfolioCertificates();
  if (certificates.length) return <CertificationsSection certificates={certificates} />;

  return (
    <section className="container mx-auto space-y-4 px-4 py-20 md:px-6">
      <h1 className="text-3xl font-semibold">{settings.certificates.title}</h1>
      <p className="text-muted-foreground">No certificates are published yet.</p>
      <Link href="/#projects" className="text-primary underline underline-offset-4">View engineering projects</Link>
    </section>
  );
}
