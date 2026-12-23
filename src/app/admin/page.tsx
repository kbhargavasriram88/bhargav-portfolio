import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Code,
  FileText,
  Film,
  FolderGit2,
  FolderKanban,
  HardDrive,
  MessageSquare,
  RotateCcw,
  Users,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getWorkspaceOverviewData } from "@/actions/bhargav-workspace";

export const dynamic = "force-dynamic";

export default async function BhargavWorkspaceOverviewPage() {
  const data = await getWorkspaceOverviewData();

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Bhargav Workspace</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Unified Management Console — Real-time overview across Development and Creative Studio.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/development"
            className="inline-flex items-center gap-2 rounded-full bg-[#10B981] px-4 py-2 text-xs font-bold text-white"
          >
            <Code className="h-3.5 w-3.5" />
            <span>Development Workspace</span>
          </Link>
          <Link
            href="/admin/creative"
            className="inline-flex items-center gap-2 rounded-full bg-[#8B5CF6] px-4 py-2 text-xs font-bold text-white"
          >
            <Film className="h-3.5 w-3.5" />
            <span>Creative Studio</span>
          </Link>
        </div>
      </div>

      {/* Development Summary */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[#10B981]">
          Development — Developer Portfolio
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">Dev Projects</CardTitle>
              <FolderGit2 className="h-4 w-4 text-[#10B981]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.development.projectsCount}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">Website Requests</CardTitle>
              <FileText className="h-4 w-4 text-[#10B981]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.development.requestsCount}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">Unread Contact Messages</CardTitle>
              <MessageSquare className="h-4 w-4 text-[#10B981]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.development.unreadMessages}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">7-Day Page Views</CardTitle>
              <Activity className="h-4 w-4 text-[#10B981]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.development.pageViews7d}</div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Creative Studio Summary */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[#8B5CF6]">
          Creative Studio — Bhargava Sri Ram — Video Editor
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">Creative Clients</CardTitle>
              <Users className="h-4 w-4 text-[#8B5CF6]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.creative.clientsCount}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">Active Projects</CardTitle>
              <FolderKanban className="h-4 w-4 text-[#8B5CF6]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.creative.activeProjects}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">Pending Requests</CardTitle>
              <FileText className="h-4 w-4 text-[#8B5CF6]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.creative.pendingRequests}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">Open Revisions</CardTitle>
              <RotateCcw className="h-4 w-4 text-[#8B5CF6]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.creative.openRevisions}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">Unread Client Msgs</CardTitle>
              <MessageSquare className="h-4 w-4 text-[#8B5CF6]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.creative.unreadMessages}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">Media Storage</CardTitle>
              <HardDrive className="h-4 w-4 text-[#8B5CF6]" />
            </CardHeader>
            <CardContent>
              <div className="text-sm font-bold">
                {data.storage.configured ? "Cloudinary Ready" : "Not Configured"}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Recent Activity & Quick Access */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Creative Audit Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {data.recentActivity.length > 0 ? (
              data.recentActivity.map((act) => (
                <div
                  key={act.id}
                  className="flex items-center justify-between border-b border-border/50 pb-2 last:border-0"
                >
                  <div>
                    <span className="font-bold">{act.action}</span>
                    <span className="text-muted-foreground"> • {act.targetType}</span>
                  </div>
                  <span className="text-muted-foreground font-mono">
                    {act.createdAt.slice(0, 10)}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-muted-foreground">No creative activity recorded yet.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Workspace Quick Links</CardTitle>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 gap-3 text-sm">
            <Link
              href="/admin/creative/requests"
              className="flex items-center justify-between rounded-xl border p-3 hover:border-[#8B5CF6]"
            >
              <span>Editing Requests</span>
              <ArrowRight className="h-4 w-4 text-[#8B5CF6]" />
            </Link>
            <Link
              href="/admin/creative/projects"
              className="flex items-center justify-between rounded-xl border p-3 hover:border-[#8B5CF6]"
            >
              <span>Creative Projects</span>
              <ArrowRight className="h-4 w-4 text-[#8B5CF6]" />
            </Link>
            <Link
              href="/admin/creative/content"
              className="flex items-center justify-between rounded-xl border p-3 hover:border-[#8B5CF6]"
            >
              <span>Creative Portfolio CMS</span>
              <ArrowRight className="h-4 w-4 text-[#8B5CF6]" />
            </Link>
            <Link
              href="/admin/freelance"
              className="flex items-center justify-between rounded-xl border p-3 hover:border-[#10B981]"
            >
              <span>Dev Freelance Hub</span>
              <ArrowRight className="h-4 w-4 text-[#10B981]" />
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
