import Link from "next/link";
import { ArrowRight, Award, Briefcase, Code, FileText, FolderGit2, MessageSquare, Settings } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const DEV_MODULES = [
  { title: "Client Onboarding Console", desc: "Manage taxonomy, questionnaires, feature catalog, pricing rules, coupons, and disclosures.", href: "/admin/development/onboarding", icon: FileText },
  { title: "Freelance Hub", desc: "Manage website requests, dev services, and request form settings.", href: "/admin/freelance", icon: Briefcase },
  { title: "Website Requests", desc: "Review incoming client website requirement forms.", href: "/admin/requests", icon: FileText },
  { title: "Developer Projects", desc: "Create, edit, and order developer portfolio projects.", href: "/admin/projects", icon: FolderGit2 },
  { title: "Skills", desc: "Manage technical skills and categories.", href: "/admin/skills", icon: Code },
  { title: "Services & Pricing", desc: "Manage existing developer service packages.", href: "/admin/services", icon: Briefcase },
  { title: "Experience", desc: "Manage work and leadership timeline.", href: "/admin/experience", icon: Briefcase },
  { title: "Certificates", desc: "Manage certifications and visibility toggle.", href: "/admin/certificates", icon: Award },
  { title: "Testimonials", desc: "Manage developer client testimonials.", href: "/admin/testimonials", icon: MessageSquare },
  { title: "Contact Messages", desc: "Read and manage portfolio contact inquiries.", href: "/admin/messages", icon: MessageSquare },
  { title: "Portfolio Settings", desc: "Configure hero, about, social links, and offer banner.", href: "/admin/settings", icon: Settings },
];

export default function DevelopmentWorkspacePage() {
  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <span className="inline-block rounded-full bg-[#10B981]/15 px-3 py-1 text-xs font-bold text-[#10B981]">
          Developer Portfolio
        </span>
        <h1 className="text-3xl font-black tracking-tight mt-2">Development Workspace</h1>
        <p className="text-sm text-muted-foreground mt-1">
          All existing developer portfolio and website freelance management tools.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {DEV_MODULES.map((mod) => {
          const Icon = mod.icon;
          return (
            <Link key={mod.href} href={mod.href}>
              <Card className="h-full hover:border-[#10B981]/60 transition-colors">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-base font-bold">{mod.title}</CardTitle>
                  <Icon className="h-4 w-4 text-[#10B981]" />
                </CardHeader>
                <CardContent className="flex items-end justify-between gap-2">
                  <p className="text-xs text-muted-foreground">{mod.desc}</p>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#10B981]" />
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
