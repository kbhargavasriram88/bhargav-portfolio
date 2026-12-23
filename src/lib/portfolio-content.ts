import type { IExperience } from "@/models/Experience";
import type { IProject } from "@/models/Project";
import type { ISkill } from "@/models/Skill";

export const BUSINESS_SITE_URL = "https://bhargav-tech-solutions.netlify.app";
export const PORTFOLIO_NAME = "Kadali Bhargava Sri Ram";
export const PORTFOLIO_ROLE = "Full-Stack Developer & AI/ML Enthusiast";

export const DEFAULT_SETTINGS = {
  hero: {
    heading: PORTFOLIO_NAME,
    subheading: PORTFOLIO_ROLE,
    description: "I’m a B.Tech CSE student specializing in AI & ML. I build full-stack web applications and bring computer vision and AI into practical workflows.",
    resumeUrl: "",
    profileImageUrl: "/placeholder-profile.svg",
    availableForHire: true,
  },
  about: {
    journey: "I study Computer Science and Engineering with a specialization in Artificial Intelligence and Machine Learning. I build web applications across the stack, from responsive interfaces to APIs and databases.",
    careerGoals: "I’m interested in software engineering roles where I can build reliable products and apply AI to concrete problems.",
    education: [
      { title: "B.Tech in Computer Science & Engineering (AI & ML)", status: "In progress" },
      { title: "Intermediate (Higher Secondary)", status: "Completed" },
      { title: "SSC (Secondary School Certificate)", status: "Completed" },
    ],
  },
  socialLinks: {
    github: "https://github.com/kbhargavasriram88",
    linkedin: "https://www.linkedin.com/in/bhargava-sri-ram-kadali/",
    email: "k.bhargavasriram88@gmail.com",
    whatsapp: "https://wa.me/918332924488",
  },
  certificates: {
    enabled: true,
    title: "Certifications",
    description: "Professional credentials and technical coursework.",
  },
};

export type PortfolioSettings = typeof DEFAULT_SETTINGS;

export function externalUrl(value?: string) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export function resumeDocumentUrl(value: string) {
  const url = value.trim();
  if (url === "/resume") return undefined;
  if (url.startsWith("/") && !url.startsWith("//") && !url.includes("\\")) return url;
  return externalUrl(url);
}

type PortfolioProject = Pick<IProject, "title" | "category" | "description" | "technologies" | "githubUrl" | "liveUrl"> & {
  _id?: string;
  imageUrl?: string;
  details?: string;
};

const FEATURED_PROJECTS: PortfolioProject[] = [
  {
    title: "Smart Attendance Management System",
    category: "Full Stack",
    description: "College attendance platform with AI face verification, separate teacher and student portals, assignment management, and downloadable reports.",
    technologies: ["Python", "Flask", "OpenCV", "face_recognition", "SQLite", "JavaScript"],
  },
  {
    title: "Nexus Speak AI",
    category: "AI/ML",
    description: "A communication-skills practice web app for Sun Nexus Solutions, built with React, FastAPI, and a Neon database.",
    technologies: ["React", "FastAPI", "Neon", "Vercel", "Render"],
  },
  {
    title: "Vivekananda EM High School",
    category: "Full Stack",
    description: "A full-stack website for Vivekananda English Medium High School with a React frontend, an Express API, and Cloudinary media storage.",
    technologies: ["React", "Tailwind CSS", "Node.js", "Express", "MongoDB", "Cloudinary"],
  },
  {
    title: "Sun Nexus Solutions Website",
    category: "Full Stack",
    description: "A web platform for Sun Nexus Solutions at Sandip University that connects students with technical projects, skills development, and mentorship.",
    technologies: ["React", "Tailwind CSS", "Node.js", "Neon", "Cloudinary", "Vercel"],
  },
];

function normalizeName(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function getPortfolioProjects(projects: PortfolioProject[]) {
  const saved = new Map(projects.map((project) => [normalizeName(project.title), project]));
  const featured = FEATURED_PROJECTS.map((project) => {
    const key = normalizeName(project.title);
    const entry = saved.get(key);
    saved.delete(key);
    return {
      ...entry,
      ...project,
      details: entry?.description?.trim(),
      technologies: [...project.technologies, ...(entry?.technologies ?? [])],
    };
  });

  return [...featured, ...saved.values()].map((project) => ({
    ...project,
    technologies: [...new Set((project.technologies ?? []).flatMap((item) => item.split(",").map((tech) => tech.trim()).filter(Boolean)))],
    githubUrl: externalUrl(project.githubUrl),
    liveUrl: externalUrl(project.liveUrl),
    imageUrl: project.imageUrl === "/placeholder-project.svg" ? undefined : project.imageUrl,
  }));
}

type Skill = Pick<ISkill, "name" | "category">;

const SKILL_GROUPS = [
  { label: "AI/ML", categories: ["AI/ML"], defaults: ["Python", "OpenCV", "face_recognition", "NumPy"] },
  { label: "Frontend", categories: ["Frontend"], defaults: ["HTML", "CSS", "JavaScript", "TypeScript", "React", "Next.js", "Tailwind CSS"] },
  { label: "Backend / Database", categories: ["Backend", "Database"], defaults: ["Node.js", "Express", "Flask", "FastAPI", "SQL", "SQLite", "MongoDB", "Neon (PostgreSQL)"] },
  { label: "Deployment", categories: ["Deployment", "Hosting"], defaults: ["Vercel", "Netlify", "Render"] },
  { label: "Version Control", categories: ["Version Control"], defaults: ["Git", "GitHub"] },
];

export function getSkillGroups(skills: Skill[]) {
  return SKILL_GROUPS.map(({ label, categories, defaults }) => {
    const names = new Map(defaults.map((name) => [normalizeName(name), name]));
    for (const skill of skills) {
      if (categories.includes(skill.category) && skill.name.trim()) {
        const key = normalizeName(skill.name).replace(/^(react|express)js$/, "$1");
        if (!names.has(key)) names.set(key, skill.name.trim());
      }
    }
    return { label, skills: [...names.values()] };
  });
}

type Experience = Pick<IExperience, "title" | "organization" | "description" | "type" | "current"> & {
  _id?: string;
  startDate?: string;
  endDate?: string;
};

const DEFAULT_EXPERIENCE: Experience[] = [
  { title: "Founder & CEO", organization: "Bhargav Tech Solutions", type: "Leadership", current: true, description: "Lead development of web and digital products at Bhargav Tech Solutions." },
  { title: "Frontend Developer Intern", organization: "Agneyra Technologies", type: "Internship", current: false, description: "Worked on frontend development during an internship at Agneyra Technologies." },
  { title: "Full Stack Developer", organization: "Sun Nexus Solutions", type: "Work", current: true, description: "Contribute to frontend and backend development for Sun Nexus Solutions web applications." },
];

export function normalizeExperience<T extends Pick<Experience, "title" | "organization" | "type">>(entry: T) {
  if (normalizeName(entry.organization) === "bhargavtechsolutions" && /\bfounder\b/i.test(entry.title)) {
    return { ...entry, type: "Leadership" as const };
  }
  return entry;
}

const experienceDate = new Intl.DateTimeFormat("en", { month: "short", year: "numeric", timeZone: "UTC" });

export function getPortfolioExperience(entries: Experience[]) {
  const normalized = entries.map(normalizeExperience);
  const missing = DEFAULT_EXPERIENCE.filter((fallback) => !normalized.some((entry) =>
    normalizeName(entry.organization) === normalizeName(fallback.organization) &&
    (normalizeName(entry.title) === normalizeName(fallback.title) ||
      (fallback.type === "Leadership" && /\bfounder\b/i.test(entry.title)))
  ));

  return [...normalized, ...missing].map((entry) => ({
    ...entry,
    duration: [
      entry.startDate && experienceDate.format(new Date(entry.startDate)),
      entry.current ? "Present" : entry.endDate && experienceDate.format(new Date(entry.endDate)),
    ].filter(Boolean).join(" – "),
  }));
}
