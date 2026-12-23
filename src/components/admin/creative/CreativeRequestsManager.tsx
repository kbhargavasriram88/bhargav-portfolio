"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { FolderPlus, Mail, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateCreativeRequestStatusAdmin } from "@/actions/creative-requests";
import {
  convertRequestToCreativeProjectAdmin,
  createCreativeInvitationAdmin,
} from "@/actions/creative-provisioning";
import type { CreativeRequestStatus } from "@/models/creative/CreativeRequest";

interface RequestItem {
  _id: string;
  referenceId: string;
  client: { fullName: string; email: string };
  project: { primaryService: string; projectTitle: string };
  workflow: { status: CreativeRequestStatus };
  commercial?: { priority?: string };
  createdAt: string;
}

interface ClientOption {
  userId: string;
  clientId: string;
  fullName: string;
  email: string;
}

export function CreativeRequestsManager({
  initialItems,
  clients,
}: {
  initialItems: RequestItem[];
  clients: ClientOption[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [selectedClientByReq, setSelectedClientByReq] = useState<Record<string, string>>({});

  const filtered = initialItems.filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      item.referenceId.toLowerCase().includes(q) ||
      item.client.fullName.toLowerCase().includes(q) ||
      item.project.projectTitle.toLowerCase().includes(q)
    );
  });

  const handleStatusChange = async (id: string, status: CreativeRequestStatus) => {
    setStatusMsg(null);
    const res = await updateCreativeRequestStatusAdmin(id, status);
    if (res.success) {
      setStatusMsg(`Request status updated to ${status}.`);
      router.refresh();
    }
  };

  const handleInvite = async (item: RequestItem) => {
    setStatusMsg(null);
    const res = await createCreativeInvitationAdmin({
      email: item.client.email,
      requestId: item._id,
    });
    if (res.success) {
      setStatusMsg(
        res.emailSent
          ? `Invitation created and emailed to ${item.client.email}.`
          : `Invitation created (email not sent — Resend is not configured).`
      );
      router.refresh();
    } else {
      setStatusMsg(res.error || "Failed to create invitation.");
    }
  };

  const handleConvert = async (item: RequestItem) => {
    const matching =
      selectedClientByReq[item._id] ||
      clients.find((c) => c.email.toLowerCase() === item.client.email.toLowerCase())?.userId;
    if (!matching) {
      setStatusMsg("Select an activated Creative Client before converting to a project.");
      return;
    }
    const res = await convertRequestToCreativeProjectAdmin({
      requestId: item._id,
      clientUserId: matching,
    });
    if (res.success) {
      setStatusMsg(`Converted to project ${res.projectRef}.`);
      router.refresh();
    } else {
      setStatusMsg(res.error || "Unable to convert request.");
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black">Creative Editing Requests</h1>
          <p className="text-xs text-muted-foreground">
            Review requests, issue client portal invitations, and convert approved requests to active projects.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference, client, title..."
            className="pl-9"
          />
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 p-3 text-xs font-semibold">
          {statusMsg}
        </div>
      )}

      <div className="space-y-4">
        {filtered.length > 0 ? (
          filtered.map((item) => (
            <Card key={item._id}>
              <CardHeader className="pb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-mono font-bold text-[#8B5CF6]">
                    {item.referenceId}
                  </span>
                  <CardTitle className="text-base mt-0.5">{item.project.projectTitle}</CardTitle>
                </div>
                <span className="text-xs font-mono rounded-full border px-2.5 py-0.5 self-start">
                  {item.workflow.status}
                </span>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <p className="text-muted-foreground">
                  Client: <strong>{item.client.fullName}</strong> ({item.client.email}) • Service:{" "}
                  <strong>{item.project.primaryService}</strong>
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Update request status"
                    value={item.workflow.status}
                    onChange={(e) =>
                      handleStatusChange(item._id, e.target.value as CreativeRequestStatus)
                    }
                    className="rounded-md border bg-background px-2.5 py-1.5 text-xs"
                  >
                    {[
                      "SUBMITTED",
                      "UNDER_REVIEW",
                      "ADDITIONAL_INFORMATION_REQUIRED",
                      "QUOTATION_PREPARED",
                      "AWAITING_CLIENT_APPROVAL",
                      "APPROVED",
                      "REJECTED",
                      "CANCELLED",
                      "CONVERTED_TO_PROJECT",
                    ].map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>

                  <Button size="sm" variant="outline" onClick={() => handleInvite(item)}>
                    <Mail className="h-3.5 w-3.5 mr-1.5" />
                    Send Portal Invite
                  </Button>

                  <select
                    aria-label="Select client for project conversion"
                    value={selectedClientByReq[item._id] || ""}
                    onChange={(e) =>
                      setSelectedClientByReq((prev) => ({ ...prev, [item._id]: e.target.value }))
                    }
                    className="rounded-md border bg-background px-2.5 py-1.5 text-xs"
                  >
                    <option value="">Match client by email...</option>
                    {clients.map((c) => (
                      <option key={c.userId} value={c.userId}>
                        {c.clientId} — {c.fullName}
                      </option>
                    ))}
                  </select>

                  <Button size="sm" onClick={() => handleConvert(item)}>
                    <FolderPlus className="h-3.5 w-3.5 mr-1.5" />
                    Convert to Project
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              No editing requests found.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
