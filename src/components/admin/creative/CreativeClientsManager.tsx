"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  revokeCreativeInvitationAdmin,
  updateCreativeClientStatusAdmin,
} from "@/actions/creative-provisioning";

interface ClientRow {
  _id: string;
  userId: string;
  clientId: string;
  fullName: string;
  email: string;
  accountStatus: "INVITED" | "ACTIVE" | "SUSPENDED" | "DISABLED";
}

interface InviteRow {
  _id: string;
  email: string;
  expiresAt: string;
  consumedAt?: string | null;
  revokedAt?: string | null;
}

export function CreativeClientsManager({
  clients,
  invitations,
}: {
  clients: ClientRow[];
  invitations: InviteRow[];
}) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);

  const handleStatus = async (
    userId: string,
    status: "ACTIVE" | "SUSPENDED" | "DISABLED"
  ) => {
    const res = await updateCreativeClientStatusAdmin(userId, status);
    if (res.success) {
      setMsg(`Client status updated to ${status}.`);
      router.refresh();
    }
  };

  const handleRevoke = async (id: string) => {
    const res = await revokeCreativeInvitationAdmin(id);
    if (res.success) {
      setMsg("Invitation revoked.");
      router.refresh();
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-black">Creative Clients &amp; Invitations</h1>
        <p className="text-xs text-muted-foreground">
          Manage Creative Client IDs (VE-XXXXXXXX), account statuses, and invitation tokens.
        </p>
      </div>

      {msg && (
        <div className="rounded-xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 p-3 text-xs font-semibold">
          {msg}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Activated Creative Clients ({clients.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          {clients.length > 0 ? (
            clients.map((c) => (
              <div
                key={c._id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3 last:border-0"
              >
                <div>
                  <span className="font-mono font-bold text-[#8B5CF6]">{c.clientId}</span>{" "}
                  — <strong>{c.fullName}</strong> ({c.email})
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono">{c.accountStatus}</span>
                  <select
                    aria-label={`Change status for ${c.fullName}`}
                    value={c.accountStatus}
                    onChange={(e) =>
                      handleStatus(
                        c.userId,
                        e.target.value as "ACTIVE" | "SUSPENDED" | "DISABLED"
                      )
                    }
                    className="rounded-md border bg-background px-2 py-1"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                    <option value="DISABLED">DISABLED</option>
                  </select>
                </div>
              </div>
            ))
          ) : (
            <p className="text-muted-foreground">No creative clients provisioned yet.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Invitations ({invitations.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          {invitations.length > 0 ? (
            invitations.map((inv) => {
              const state = inv.revokedAt
                ? "REVOKED"
                : inv.consumedAt
                ? "CONSUMED"
                : "PENDING";
              return (
                <div
                  key={inv._id}
                  className="flex items-center justify-between gap-2 border-b pb-2 last:border-0"
                >
                  <div>
                    <strong>{inv.email}</strong> •{" "}
                    <span className="font-mono">{state}</span>
                  </div>
                  {state === "PENDING" && (
                    <Button size="sm" variant="destructive" onClick={() => handleRevoke(inv._id)}>
                      Revoke
                    </Button>
                  )}
                </div>
              );
            })
          ) : (
            <p className="text-muted-foreground">No invitations issued yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
