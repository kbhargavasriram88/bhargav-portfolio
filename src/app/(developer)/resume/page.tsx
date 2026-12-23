import type { Metadata } from "next";
import Link from "next/link";
import { PrintResumeButton } from "@/components/PrintResumeButton";
import { PORTFOLIO_NAME, resumeDocumentUrl } from "@/lib/portfolio-content";
import { getPortfolioContent, getPortfolioSettings } from "@/lib/portfolio-data";

export const metadata: Metadata = {
  title: "Resume | " + PORTFOLIO_NAME,
  description: "Engineering experience, education, and selected work by " + PORTFOLIO_NAME + ".",
  alternates: { canonical: "/resume" },
};

export const dynamic = "force-dynamic";

export default async function ResumePage() {
  const [settings, content] = await Promise.all([getPortfolioSettings(), getPortfolioContent()]);
  const { hero, about, socialLinks } = settings;
  const documentUrl = resumeDocumentUrl(hero.resumeUrl);

  return (
    <article className="mx-auto w-full max-w-4xl space-y-8 px-4 py-12 text-foreground sm:px-8 print:space-y-4 print:p-0 print:text-black">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4 print:hidden">
        <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">← Portfolio</Link>
        <div className="flex flex-wrap items-center gap-4">
          {documentUrl && <a href={documentUrl} className="text-sm underline underline-offset-4">Resume document</a>}
          <PrintResumeButton />
        </div>
      </div>

      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl print:text-2xl">{hero.heading}</h1>
        <p className="font-medium">{hero.subheading}</p>
        <p className="flex flex-wrap gap-x-4 gap-y-1 break-all text-sm">
          <a className="underline underline-offset-4" href={"mailto:" + socialLinks.email}>{socialLinks.email}</a>
          <a className="underline underline-offset-4" href={socialLinks.github}>GitHub</a>
          <a className="underline underline-offset-4" href={socialLinks.linkedin}>LinkedIn</a>
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="border-b border-border pb-2 text-xl font-semibold print:text-base">Experience &amp; Leadership</h2>
        {content.experience.map((entry) => (
          <div key={entry._id ?? entry.title + entry.organization} className="break-inside-avoid text-sm">
            <div className="flex flex-wrap justify-between gap-x-3">
              <h3 className="font-semibold">{entry.title} — {entry.organization}</h3>
              <p>{entry.duration}</p>
            </div>
            <p>{entry.description}</p>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="border-b border-border pb-2 text-xl font-semibold print:text-base">Education</h2>
        <ul className="space-y-1 text-sm">
          {about.education.map((entry) => (
            <li key={entry.title}><strong>{entry.title}</strong> — {entry.status}</li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="border-b border-border pb-2 text-xl font-semibold print:text-base">Selected Projects</h2>
        {content.projects.slice(0, 4).map((project) => (
          <div key={project.title} className="break-inside-avoid text-sm">
            <h3 className="font-semibold">{project.title}</h3>
            <p>{project.description}</p>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="border-b border-border pb-2 text-xl font-semibold print:text-base">Technical Skills</h2>
        <ul className="space-y-1 text-sm">
          {content.skills.map((group) => (
            <li key={group.label}><strong>{group.label}</strong> — {group.skills.join(", ")}</li>
          ))}
        </ul>
      </section>
    </article>
  );
}
