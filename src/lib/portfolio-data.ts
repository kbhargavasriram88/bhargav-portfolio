import { cache } from "react";
import { getSettings } from "@/actions/settings";
import { getProjects } from "@/actions/projects";
import { getSkills } from "@/actions/skills";
import { getExperience } from "@/actions/experience";
import { getCertificates } from "@/actions/certificates";
import { DEFAULT_SETTINGS, getPortfolioProjects, getPortfolioExperience, getSkillGroups } from "@/lib/portfolio-content";

export const getPortfolioSettings = cache(async () => {
  const result = await getSettings();
  return result.success ? result.data : DEFAULT_SETTINGS;
});

async function readPortfolioList<T>(read: () => Promise<T[]>): Promise<T[]> {
  if (!process.env.MONGODB_URI) return [];

  try {
    return await read();
  } catch (error) {
    console.error("Failed to load portfolio content:", error instanceof Error ? error.name : "Unknown error");
    return [];
  }
}

export const getPortfolioCertificates = () => readPortfolioList(getCertificates);

export async function getPortfolioContent() {
  const [projects, skills, experience] = await Promise.all([
    readPortfolioList(getProjects),
    readPortfolioList(getSkills),
    readPortfolioList(getExperience),
  ]);

  return {
    projects: getPortfolioProjects(projects),
    skills: getSkillGroups(skills),
    experience: getPortfolioExperience(experience),
  };
}
