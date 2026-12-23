import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const SECTIONS = [
  { name: "Projects", href: "/admin/projects", description: "Manage project descriptions, technologies, and live links." },
  { name: "Skills", href: "/admin/skills", description: "Manage technologies shown in the Technical Arsenal." },
  { name: "Experience", href: "/admin/experience", description: "Update work, internship, and leadership entries." },
  { name: "Certificates", href: "/admin/certificates", description: "Manage credentials and certificate visibility." },
  { name: "Messages", href: "/admin/messages", description: "Read messages submitted through the contact form." },
  { name: "Settings", href: "/admin/settings", description: "Update the profile, education, resume, and social links." },
];

export default function AdminPage() {
  return (
    <div className="max-w-5xl space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Portfolio Admin</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {SECTIONS.map(({ name, href, description }) => (
          <Link key={href} href={href} className="rounded-xl focus-visible:outline-2 focus-visible:outline-ring">
            <Card className="h-full transition-colors hover:border-primary/50">
              <CardHeader><CardTitle>{name}</CardTitle></CardHeader>
              <CardContent className="text-sm text-muted-foreground">{description}</CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
