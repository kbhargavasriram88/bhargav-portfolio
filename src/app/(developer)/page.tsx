import type { Metadata } from "next";
import { HeroSection } from "@/sections/Hero";
import { AboutSection } from "@/sections/About";
import { SkillsSection } from "@/sections/Skills";
import { ProjectsSection } from "@/sections/Projects";
import { ExperienceSection } from "@/sections/Experience";
import { CertificationsSection } from "@/sections/Certifications";
import { ContactSection } from "@/sections/Contact";
import { getPortfolioCertificates, getPortfolioContent, getPortfolioSettings } from "@/lib/portfolio-data";

export const metadata: Metadata = { alternates: { canonical: "/" } };
export const dynamic = "force-dynamic";

export default async function PortfolioPage() {
  const settings = await getPortfolioSettings();
  const [content, certificates] = await Promise.all([
    getPortfolioContent(),
    settings.certificates.enabled ? getPortfolioCertificates() : [],
  ]);

  return (
    <div className="flex w-full flex-col">
      <HeroSection settings={settings} />
      <AboutSection settings={settings} />
      <SkillsSection groups={content.skills} />
      <ProjectsSection projects={content.projects} />
      <ExperienceSection experience={content.experience} />
      {certificates.length > 0 && <CertificationsSection certificates={certificates} />}
      <ContactSection settings={settings} />
    </div>
  );
}
