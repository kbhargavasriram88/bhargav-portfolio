"use server";

import { revalidatePath } from "next/cache";
import dbConnect from "@/lib/mongodb";
import { requireAdmin } from "@/lib/require-admin";
import { DEFAULT_SETTINGS, externalUrl, PORTFOLIO_NAME, resumeDocumentUrl, type PortfolioSettings } from "@/lib/portfolio-content";
import Settings from "@/models/Settings";

export async function getSettings() {
  try {
    const saved = process.env.MONGODB_URI ? await dbConnect().then(() => Settings.findOne().lean()) : null;
    const hero = { ...DEFAULT_SETTINGS.hero, ...saved?.hero };
    const about = { ...DEFAULT_SETTINGS.about, ...saved?.about };
    const socialLinks = { ...DEFAULT_SETTINGS.socialLinks, ...saved?.socialLinks };
    const education = about.education?.filter((entry) => entry.title?.trim()) ?? [];

    if (!hero.heading?.trim() || /^(kadali )?bhargava sri ram$/i.test(hero.heading.trim())) {
      hero.heading = PORTFOLIO_NAME;
    }
    hero.subheading = hero.subheading?.trim() || DEFAULT_SETTINGS.hero.subheading;
    hero.profileImageUrl = resumeDocumentUrl(hero.profileImageUrl || "") || DEFAULT_SETTINGS.hero.profileImageUrl;
    if (!hero.description?.trim() || hero.description === "Building scalable web applications and intelligent digital experiences.") {
      hero.description = DEFAULT_SETTINGS.hero.description;
    }

    const github = externalUrl(socialLinks.github);
    const linkedin = externalUrl(socialLinks.linkedin);
    return {
      success: true as const,
      data: {
        hero,
        about: {
          ...about,
          education: education.length ? education.map(({ title, status }) => ({
            title: /^B\.Tech CSE AI\s*&\s*ML$/i.test(title.trim()) ? DEFAULT_SETTINGS.about.education[0].title : title,
            status,
          })) : DEFAULT_SETTINGS.about.education,
        },
        socialLinks: {
          github: github && new URL(github).pathname !== "/" ? github : DEFAULT_SETTINGS.socialLinks.github,
          linkedin: linkedin && new URL(linkedin).pathname !== "/" ? linkedin : DEFAULT_SETTINGS.socialLinks.linkedin,
          email: socialLinks.email?.replace(/^mailto:/i, "").trim() || DEFAULT_SETTINGS.socialLinks.email,
          whatsapp: externalUrl(socialLinks.whatsapp) || DEFAULT_SETTINGS.socialLinks.whatsapp,
        },
        certificates: { ...DEFAULT_SETTINGS.certificates, ...saved?.certificates },
      },
    };
  } catch (error) {
    console.error("Failed to fetch portfolio settings:", error instanceof Error ? error.name : "Unknown error");
    return { success: false as const, error: "Failed to fetch settings" };
  }
}

export async function updateSettings({ hero, about, socialLinks, certificates }: PortfolioSettings) {
  await requireAdmin();
  try {
    await dbConnect();
    await Settings.findOneAndUpdate({}, { $set: {
      hero, about, socialLinks,
      "certificates.enabled": certificates.enabled,
      "certificates.title": certificates.title,
      "certificates.description": certificates.description,
    } }, { upsert: true, runValidators: true });
    revalidatePath("/", "layout");
    return { success: true };
  } catch (error) {
    console.error("Failed to update portfolio settings:", error instanceof Error ? error.name : "Unknown error");
    return { success: false, error: "Failed to update settings" };
  }
}

export async function toggleCertificatesVisibility(enabled: boolean) {
  await requireAdmin();
  try {
    await dbConnect();
    await Settings.findOneAndUpdate({}, { $set: { "certificates.enabled": enabled } }, { upsert: true });
    revalidatePath("/", "layout");
    return { success: true, enabled };
  } catch (error) {
    console.error("Failed to update certificate visibility:", error instanceof Error ? error.name : "Unknown error");
    return { success: false, error: "Failed to update certificate visibility" };
  }
}
