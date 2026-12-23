"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertCircle, CheckCircle2, MessageSquare, Plus, RefreshCw, Send, ShieldCheck } from "lucide-react";

interface ActivationCandidate {
  requestId: string;
  requestCode: string;
  clientCode: string;
  clientName: string;
  businessName: string;
  projectTitle: string;
  workflowState: string;
  quoteCode: string | null;
  quoteState: string | null;
  advanceMet: boolean;
  documentCode: string | null;
  documentState: string | null;
  eligible: boolean;
  blockers: Array<{ code: string; message: string }>;
}

const PROJECT_STATUSES = ["ACTIVE", "IN_REVIEW", "ON_HOLD", "COMPLETED", "CANCELLED"] as const;
const MILESTONE_STATUSES = ["PENDING", "IN_PROGRESS", "CLIENT_REVIEW", "COMPLETED", "BLOCKED"] as const;

export function ProjectsAdminPanel() {
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const [candidates, setCandidates] = useState<ActivationCandidate[]>([]);
  const [clients, setClients] = useState<Array<Record<string, unknown>>>([]);
  const [projects, setProjects] = useState<Array<Record<string, unknown>>>([]);
  const [milestones, setMilestones] = useState<Array<Record<string, unknown>>>([]);
  const [changeRequests, setChangeRequests] = useState<Array<Record<string, unknown>>>([]);
  const [notifications, setNotifications] = useState<Array<Record<string, unknown>>>([]);
  const [activity, setActivity] = useState<Array<Record<string, unknown>>>([]);

  // Milestone form
  const [mProjectId, setMProjectId] = useState("");
  const [mSeq, setMSeq] = useState("5");
  const [mTitle, setMTitle] = useState("");
  const [mStatus, setMStatus] = useState("PENDING");
  const [mProgress, setMProgress] = useState("0");

  // Client message form
  const [msgClientId, setMsgClientId] = useState("");
  const [msgText, setMsgText] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/onboarding/projects").then((r) => r.json());
      if (!res.success) {
        setError(res.error?.message || "Failed to load project workspace.");
        return;
      }
      setCandidates(res.data.activationCandidates || []);
      setClients(res.data.clients || []);
      setProjects(res.data.projects || []);
      setMilestones(res.data.milestones || []);
      setChangeRequests(res.data.changeRequests || []);
      setNotifications(res.data.notifications || []);
      setActivity(res.data.activity || []);
    } catch {
      setError("Network error while loading projects and audit history.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleActivate = async (requestId: string, requestCode: string) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/onboarding/projects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": `admin-activate-${requestId}`,
        },
        body: JSON.stringify({ action: "activate", requestId }),
      }).then((r) => r.json());
      if (res.success) {
        setNotice(`Project activated for ${requestCode} (${res.data.project?.projectCode || "OK"}).`);
        await loadAll();
      } else {
        setError(res.error?.message || "Activation blocked by unmet prerequisites.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleProjectStatus = async (projectId: string, status: string) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/onboarding/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_project_status", projectId, status }),
      }).then((r) => r.json());
      if (res.success) {
        setNotice(`Project status updated to ${status}.`);
        await loadAll();
      } else {
        setError(res.error?.message || "Status update failed.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleAddMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mProjectId || !mTitle.trim()) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/onboarding/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upsert_milestone",
          projectId: mProjectId,
          sequence: Number(mSeq) || 1,
          title: mTitle.trim(),
          status: mStatus,
          progressPercent: Number(mProgress) || 0,
        }),
      }).then((r) => r.json());
      if (res.success) {
        setNotice("Milestone saved.");
        setMTitle("");
        await loadAll();
      } else {
        setError(res.error?.message || "Milestone save failed.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDecideCR = async (changeRequestId: string, state: "UNDER_REVIEW" | "APPROVED" | "REJECTED") => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/onboarding/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "decide_change_request", changeRequestId, state }),
      }).then((r) => r.json());
      if (res.success) {
        setNotice(`Change request marked ${state}.`);
        await loadAll();
      } else {
        setError(res.error?.message || "Failed to update change request.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgClientId || !msgText.trim()) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/onboarding/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send_client_message", clientId: msgClientId, message: msgText.trim() }),
      }).then((r) => r.json());
      if (res.success) {
        setNotice("Message sent to client portal.");
        setMsgText("");
        await loadAll();
      } else {
        setError(res.error?.message || "Failed to send message.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDispatchOutbox = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/onboarding/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "dispatch_outbox" }),
      }).then((r) => r.json());
      if (res.success) {
        setNotice(`Outbox processed: ${res.data.sent} sent, ${res.data.failed} failed.`);
        await loadAll();
      } else {
        setError(res.error?.message || "Outbox dispatch failed.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2 text-sm text-destructive flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Activation Readiness Picker (Zero Raw ObjectIds) */}
      <Card>
        <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Project Activation Readiness &amp; Manual Recovery
            </CardTitle>
            <CardDescription>
              Eligible verified document approval activates projects automatically. Use this checklist for readiness visibility or authorized idempotent manual recovery.
            </CardDescription>
          </div>
          <Button size="sm" variant="outline" onClick={loadAll} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-1 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {candidates.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No pending unactivated dynamic requests. Submitted requests appear here with their live activation gate checklist.
            </p>
          ) : (
            candidates.map((c) => (
              <div key={c.requestId} className="rounded-lg border p-3 space-y-2 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold">
                      <span className="font-mono text-emerald-700 dark:text-emerald-400">{c.requestCode}</span> — {c.businessName || c.projectTitle}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {c.clientCode} ({c.clientName}) • Quote: {c.quoteCode || "None"} ({c.quoteState || "—"}) • Advance: {c.advanceMet ? "Verified ✓" : "Pending"} • Doc: {c.documentCode || "None"} ({c.documentState || "—"})
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={c.eligible ? "default" : "secondary"}>
                      {c.eligible ? "READY TO ACTIVATE" : `${c.blockers.length} Blocker(s)`}
                    </Badge>
                    <Button
                      size="sm"
                      disabled={busy || !c.eligible}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white"
                      onClick={() => handleActivate(c.requestId, c.requestCode)}
                    >
                      Activate Project
                    </Button>
                  </div>
                </div>
                {!c.eligible && c.blockers.length > 0 && (
                  <ul className="text-xs text-muted-foreground list-disc pl-5 space-y-0.5">
                    {c.blockers.map((b, i) => (
                      <li key={i}>{b.message}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Active Projects & Milestones */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Active Projects &amp; Status ({projects.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {projects.length === 0 ? (
              <p className="text-muted-foreground">No activated development projects yet.</p>
            ) : (
              projects.map((p) => {
                const pMilestones = milestones.filter((m) => String(m.projectId) === String(p._id));
                return (
                  <div key={String(p._id)} className="rounded-lg border p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <strong className="font-mono">{String(p.projectCode)}</strong> — {String(p.title)}
                      </span>
                      <select
                        aria-label={`Status for ${String(p.projectCode)}`}
                        className="h-7 rounded border bg-background px-2 text-xs"
                        value={String(p.status)}
                        onChange={(e) => handleProjectStatus(String(p._id), e.target.value)}
                      >
                        {PROJECT_STATUSES.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </div>
                    {pMilestones.length > 0 && (
                      <div className="space-y-1 pl-2 border-l">
                        {pMilestones.map((m) => (
                          <div key={String(m._id)} className="flex justify-between">
                            <span>{String(m.sequence)}. {String(m.title)}</span>
                            <Badge variant="outline" className="text-[10px]">
                              {String(m.status)} ({String(m.progressPercent)}%)
                            </Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {projects.length > 0 && (
              <form onSubmit={handleAddMilestone} className="rounded border p-3 space-y-2 bg-muted/20">
                <p className="font-semibold flex items-center gap-1"><Plus className="w-3.5 h-3.5" /> Add Milestone</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <select className="h-8 rounded border bg-background px-2 text-xs" value={mProjectId} onChange={(e) => setMProjectId(e.target.value)} required>
                    <option value="">-- Project --</option>
                    {projects.map((p) => (
                      <option key={String(p._id)} value={String(p._id)}>{String(p.projectCode)} — {String(p.title)}</option>
                    ))}
                  </select>
                  <Input className="h-8 text-xs" placeholder="Milestone title" value={mTitle} onChange={(e) => setMTitle(e.target.value)} required />
                  <Input className="h-8 text-xs" type="number" placeholder="Sequence" value={mSeq} onChange={(e) => setMSeq(e.target.value)} />
                  <div className="flex gap-1.5">
                    <select className="h-8 flex-1 rounded border bg-background px-2 text-xs" value={mStatus} onChange={(e) => setMStatus(e.target.value)}>
                      {MILESTONE_STATUSES.map((ms) => <option key={ms} value={ms}>{ms}</option>)}
                    </select>
                    <Input className="h-8 w-16 text-xs" type="number" min={0} max={100} value={mProgress} onChange={(e) => setMProgress(e.target.value)} />
                  </div>
                </div>
                <Button type="submit" size="sm" className="h-7 text-xs" disabled={busy}>Save Milestone</Button>
              </form>
            )}
          </CardContent>
        </Card>

        {/* Verified Clients & Messaging */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Verified Clients ({clients.length}) &amp; Messaging</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {clients.length === 0 ? (
              <p className="text-muted-foreground">No development clients registered yet.</p>
            ) : (
              <>
                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {clients.map((c) => (
                    <div key={String(c._id)} className="flex justify-between rounded border p-2">
                      <span>
                        <strong className="font-mono">{String(c.clientCode)}</strong> — {String(c.fullName)} ({String(c.email)})
                      </span>
                      <Badge variant="outline">{String(c.accountStatus)}</Badge>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleSendMessage} className="rounded border p-3 space-y-2 bg-muted/20">
                  <Label className="text-xs flex items-center gap-1"><MessageSquare className="w-3.5 h-3.5" /> Send Message to Client</Label>
                  <select className="w-full h-8 rounded border bg-background px-2 text-xs" value={msgClientId} onChange={(e) => setMsgClientId(e.target.value)} required>
                    <option value="">-- Select Verified Client --</option>
                    {clients.map((c) => (
                      <option key={String(c._id)} value={String(c._id)}>{String(c.clientCode)} — {String(c.fullName)}</option>
                    ))}
                  </select>
                  <div className="flex gap-2">
                    <Input className="h-8 text-xs" placeholder="Message..." value={msgText} onChange={(e) => setMsgText(e.target.value)} required />
                    <Button type="submit" size="sm" className="h-8 text-xs" disabled={busy}>Send</Button>
                  </div>
                </form>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Change Requests, Outbox, Audit */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Notification Outbox ({notifications.length})</CardTitle>
            <Button size="sm" variant="outline" onClick={handleDispatchOutbox} disabled={busy}>
              <Send className="w-3.5 h-3.5 mr-1" /> Dispatch Pending
            </Button>
          </CardHeader>
          <CardContent className="space-y-2 text-xs max-h-60 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="text-muted-foreground">No queued notifications yet.</p>
            ) : (
              notifications.map((n) => (
                <div key={String(n._id)} className="flex justify-between rounded border p-2">
                  <span>[{String(n.channel)}] {String(n.subject)}</span>
                  <Badge variant="outline">{String(n.status)}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Change Requests ({changeRequests.length}) &amp; Audit History ({activity.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs max-h-60 overflow-y-auto">
            {changeRequests.map((cr) => (
              <div key={String(cr._id)} className="rounded border p-2 space-y-1.5">
                <div className="flex justify-between">
                  <strong>{String(cr.title)}</strong>
                  <Badge variant="outline">{String(cr.state)}</Badge>
                </div>
                {cr.state === "SUBMITTED" && (
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="outline" className="h-6 px-2 text-[11px]" onClick={() => handleDecideCR(String(cr._id), "APPROVED")}>Approve</Button>
                    <Button size="sm" variant="ghost" className="h-6 px-2 text-[11px]" onClick={() => handleDecideCR(String(cr._id), "REJECTED")}>Reject</Button>
                  </div>
                )}
              </div>
            ))}
            {activity.slice(0, 15).map((ev) => (
              <div key={String(ev._id)} className="flex justify-between rounded border p-2">
                <span>
                  <strong>{String(ev.action)}</strong> ({String(ev.entityType)})
                </span>
                <span className="font-mono text-muted-foreground">{String(ev.actorRole)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
