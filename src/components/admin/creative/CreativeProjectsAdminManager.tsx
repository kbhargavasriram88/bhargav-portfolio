"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CLIENT_PROJECT_STATUSES,
  MILESTONE_STATUSES,
  COMMENT_STATUSES,
  REVISION_STATUSES,
  type ClientProjectStatus,
  type MilestoneStatus,
  type CommentStatus,
  type RevisionStatus,
} from "@/lib/creative/constants";
import {
  updateCreativeMilestoneAdmin,
  updateCreativeProjectStatusAdmin,
} from "@/actions/creative-provisioning";
import {
  createCreativeDraftAdmin,
  updateCommentStatusAdmin,
  updateRevisionStatusAdmin,
} from "@/actions/creative-review";
import { sendAdminProjectMessage } from "@/actions/bhargav-workspace";

interface ProjectSummary {
  _id: string;
  projectRef: string;
  title: string;
  status: ClientProjectStatus;
  progress: number;
}

interface ProjectWorkspaceDetail {
  project: ProjectSummary & {
    milestones: Array<{ _id: string; title: string; status: MilestoneStatus; order: number }>;
  };
  drafts: Array<{ _id: string; title: string; currentReviewStatus: string }>;
  versions: Array<{ _id: string; versionNumber: number; versionTitle: string; reviewState: string }>;
  comments: Array<{ _id: string; authorName: string; content: string; status: CommentStatus; timestampMs: number | null }>;
  revisions: Array<{ _id: string; summary: string; status: RevisionStatus }>;
  messages: Array<{ _id: string; senderName: string; senderRole: string; content: string }>;
  storage: { configured: boolean; reason?: string };
}

export function CreativeProjectsAdminManager({
  projects,
  selectedDetail,
}: {
  projects: ProjectSummary[];
  selectedDetail: ProjectWorkspaceDetail | null;
}) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [replyText, setReplyText] = useState("");

  const handleSelectProject = (id: string) => {
    router.push(`/admin/creative/projects?project=${id}`);
  };

  const handleCreateDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDetail || !draftTitle.trim()) return;
    const res = await createCreativeDraftAdmin({
      projectId: selectedDetail.project._id,
      title: draftTitle,
    });
    if (res.success) {
      setDraftTitle("");
      setMsg("Draft created.");
      router.refresh();
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDetail || !replyText.trim()) return;
    const res = await sendAdminProjectMessage(selectedDetail.project._id, replyText);
    if (res.success) {
      setReplyText("");
      setMsg("Message sent to client.");
      router.refresh();
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black">Creative Client Projects &amp; Review</h1>
          <p className="text-xs text-muted-foreground">
            Manage project statuses, milestones, drafts, timestamp comments, revisions, and messaging.
          </p>
        </div>

        <select
          aria-label="Select creative project"
          value={selectedDetail?.project._id || ""}
          onChange={(e) => handleSelectProject(e.target.value)}
          className="rounded-md border bg-background px-3 py-2 text-xs font-semibold"
        >
          <option value="">Select a project...</option>
          {projects.map((p) => (
            <option key={p._id} value={p._id}>
              {p.projectRef} — {p.title} ({p.status})
            </option>
          ))}
        </select>
      </div>

      {msg && (
        <div className="rounded-xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 p-3 text-xs font-semibold">
          {msg}
        </div>
      )}

      {!selectedDetail ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            {projects.length === 0
              ? "No active creative client projects yet. Convert an approved request first."
              : "Select a project above to manage milestones, drafts, feedback, and messages."}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Status & Milestones */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {selectedDetail.project.projectRef} — Status &amp; Milestones ({selectedDetail.project.progress}%)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold">Project Status:</span>
                <select
                  value={selectedDetail.project.status}
                  onChange={async (e) => {
                    await updateCreativeProjectStatusAdmin(
                      selectedDetail.project._id,
                      e.target.value as ClientProjectStatus
                    );
                    router.refresh();
                  }}
                  className="rounded-md border bg-background px-2 py-1"
                >
                  {CLIENT_PROJECT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                {selectedDetail.project.milestones.map((m) => (
                  <div key={m._id} className="flex items-center justify-between gap-2 border-b pb-2">
                    <span>{m.order}. {m.title}</span>
                    <select
                      value={m.status}
                      onChange={async (e) => {
                        await updateCreativeMilestoneAdmin({
                          projectId: selectedDetail.project._id,
                          milestoneId: m._id,
                          status: e.target.value as MilestoneStatus,
                        });
                        router.refresh();
                      }}
                      className="rounded-md border bg-background px-2 py-1"
                    >
                      {MILESTONE_STATUSES.map((ms) => (
                        <option key={ms} value={ms}>
                          {ms}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Drafts & Storage Status */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Drafts &amp; Versions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              {!selectedDetail.storage.configured && (
                <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-amber-600 dark:text-amber-300">
                  {selectedDetail.storage.reason}
                </p>
              )}

              <form onSubmit={handleCreateDraft} className="flex gap-2">
                <Input
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder="New deliverable draft title..."
                />
                <Button type="submit" size="sm">Create Draft</Button>
              </form>

              <div className="space-y-2">
                {selectedDetail.drafts.map((d) => (
                  <div key={d._id} className="rounded-lg border p-2.5 flex justify-between">
                    <strong>{d.title}</strong>
                    <span className="font-mono">{d.currentReviewStatus}</span>
                  </div>
                ))}
                {selectedDetail.versions.map((v) => (
                  <div key={v._id} className="rounded-lg border p-2.5 flex justify-between text-muted-foreground">
                    <span>v{v.versionNumber} — {v.versionTitle}</span>
                    <span className="font-mono">{v.reviewState}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Timestamp Comments & Revisions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Feedback ({selectedDetail.comments.length}) &amp; Revisions ({selectedDetail.revisions.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              {selectedDetail.comments.map((c) => (
                <div key={c._id} className="border-b pb-2 space-y-1">
                  <div className="flex justify-between">
                    <strong>{c.authorName}</strong>
                    <select
                      value={c.status}
                      onChange={async (e) => {
                        await updateCommentStatusAdmin(c._id, e.target.value as CommentStatus);
                        router.refresh();
                      }}
                      className="rounded border bg-background px-1.5 py-0.5"
                    >
                      {COMMENT_STATUSES.map((cs) => (
                        <option key={cs} value={cs}>
                          {cs}
                        </option>
                      ))}
                    </select>
                  </div>
                  <p>{c.content}</p>
                </div>
              ))}

              {selectedDetail.revisions.map((r) => (
                <div key={r._id} className="rounded-lg border p-2.5 space-y-1">
                  <div className="flex justify-between">
                    <strong>Revision</strong>
                    <select
                      value={r.status}
                      onChange={async (e) => {
                        await updateRevisionStatusAdmin(r._id, e.target.value as RevisionStatus);
                        router.refresh();
                      }}
                      className="rounded border bg-background px-1.5 py-0.5"
                    >
                      {REVISION_STATUSES.map((rs) => (
                        <option key={rs} value={rs}>
                          {rs}
                        </option>
                      ))}
                    </select>
                  </div>
                  <p>{r.summary}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Admin-Client Messaging */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Project Messages</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {selectedDetail.messages.map((m) => (
                  <div key={m._id} className="rounded-lg border p-2.5">
                    <p className="font-bold">{m.senderName} ({m.senderRole})</p>
                    <p className="mt-0.5">{m.content}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <Input
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Reply to client..."
                />
                <Button type="submit" size="sm">Send</Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
