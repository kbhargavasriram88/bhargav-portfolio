import Link from "next/link";
import { ArrowRight, FileText, FolderKanban, Palette, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const CREATIVE_MODULES = [
  {
    title: "Editing Requests",
    desc: "Review incoming creative requests, update workflow statuses, issue invitations, and convert to projects.",
    href: "/admin/creative/requests",
    icon: FileText,
  },
  {
    title: "Creative Clients & Invitations",
    desc: "Manage Creative Client IDs (VE-XXXXXXXX), account statuses, and pending invitations.",
    href: "/admin/creative/clients",
    icon: Users,
  },
  {
    title: "Client Projects, Drafts & Review",
    desc: "Manage milestones, publish draft video versions, respond to timestamp comments, revisions, deliverables, and messages.",
    href: "/admin/creative/projects",
    icon: FolderKanban,
  },
  {
    title: "Creative Portfolio CMS",
    desc: "Manage public creative settings, showreel, portfolio projects (Draft/Published/Archived), and confirmed tools.",
    href: "/admin/creative/content",
    icon: Palette,
  },
];

export default function CreativeStudioAdminPage() {
  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <span className="inline-block rounded-full bg-[#8B5CF6]/15 px-3 py-1 text-xs font-bold text-[#8B5CF6]">
          Bhargava Sri Ram — Video Editor
        </span>
        <h1 className="text-3xl font-black tracking-tight mt-2">Creative Studio Workspace</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Centralized management for creative requests, client portal projects, video review, and public portfolio content.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {CREATIVE_MODULES.map((mod) => {
          const Icon = mod.icon;
          return (
            <Link key={mod.href} href={mod.href}>
              <Card className="h-full hover:border-[#8B5CF6]/60 transition-colors">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-base font-bold">{mod.title}</CardTitle>
                  <Icon className="h-4 w-4 text-[#8B5CF6]" />
                </CardHeader>
                <CardContent className="flex items-end justify-between gap-2">
                  <p className="text-xs text-muted-foreground">{mod.desc}</p>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#8B5CF6]" />
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
