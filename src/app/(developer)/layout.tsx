import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { getPortfolioSettings } from "@/lib/portfolio-data";

export default async function DeveloperLayout({ children }: { children: React.ReactNode }) {
  const settings = await getPortfolioSettings();

  return (
    <>
      <Navbar certificatesEnabled={settings.certificates.enabled} />
      <main className="flex-1 pt-16 print:pt-0">{children}</main>
      <Footer socials={settings.socialLinks} />
    </>
  );
}
