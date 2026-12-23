"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AlertCircle, CheckCircle2, Download, FileCheck2 } from "lucide-react";

interface DocVersionView {
  id: string;
  documentCode: string;
  versionNumber: number;
  templateKey: string;
  language: string;
  state: string;
  contentHash: string;
  pdfSha256?: string | null;
  isCurrent: boolean;
  downloadUrl: string;
  renderedBlocks: Array<{ key: string; title: string; body: string }>;
}

export function ClientDocumentReview({ documentId }: { documentId: string }) {
  const [versions, setVersions] = useState<DocVersionView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [consentChecked, setConsentChecked] = useState(false);
  const [typedName, setTypedName] = useState("");
  const [typedRole, setTypedRole] = useState("Authorized Representative");
  const [revisionNote, setRevisionNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadDoc = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/onboarding/documents/${documentId}`).then((r) =>
        r.json()
      );
      if (res.success) {
        setVersions(res.data.versions || []);
      } else {
        setError(res.error?.message || "Unable to load document.");
      }
    } catch {
      setError("Network error while loading document.");
    } finally {
      setLoading(false);
    }
  }, [documentId]);

  useEffect(() => {
    loadDoc();
  }, [loadDoc]);

  const currentVersion = versions.find((v) => v.isCurrent) || versions[0];

  const handleApprove = async () => {
    if (!currentVersion || !consentChecked || typedName.trim().length < 2) {
      setError("Please review the PDF, check the consent box, and enter your full name.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(
        `/api/onboarding/documents/versions/${currentVersion.id}/approve`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": `approve-${currentVersion.id}-${currentVersion.contentHash.slice(0, 12)}`,
          },
          body: JSON.stringify({
            consentChecked: true,
            typedName: typedName.trim(),
            typedRole: typedRole.trim(),
            expectedContentHash: currentVersion.contentHash,
          }),
        }
      ).then((r) => r.json());
      if (res.success) {
        setNotice("Document approval recorded for this exact version.");
        await loadDoc();
      } else {
        setError(res.error?.message || "Unable to record approval.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestRevision = async () => {
    if (!currentVersion || revisionNote.trim().length < 5 || typedName.trim().length < 2) {
      setError("Enter your name and a revision note (minimum 5 characters).");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(
        `/api/onboarding/documents/versions/${currentVersion.id}/request-revision`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            typedName: typedName.trim(),
            note: revisionNote.trim(),
          }),
        }
      ).then((r) => r.json());
      if (res.success) {
        setNotice("Revision request submitted to the administrator.");
        setRevisionNote("");
        await loadDoc();
      } else {
        setError(res.error?.message || "Unable to submit revision request.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading document...</p>;
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto py-8 px-4">
      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {currentVersion && (
        <Card>
          <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3">
            <div>
              <CardTitle>
                {currentVersion.documentCode} (v{currentVersion.versionNumber})
              </CardTitle>
              <CardDescription className="font-mono text-xs">
                Content Hash: {currentVersion.contentHash}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={currentVersion.state === "APPROVED" ? "default" : "secondary"}>
                {currentVersion.state}
              </Badge>
              <a
                href={currentVersion.downloadUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-muted transition-colors"
              >
                <Download className="w-4 h-4 mr-1.5" /> Download PDF
              </a>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            {currentVersion.renderedBlocks.map((b) => (
              <div key={b.key} className="rounded-lg border p-4 space-y-1">
                <h3 className="font-semibold text-sm">{b.title}</h3>
                <p className="text-sm text-muted-foreground whitespace-pre-line">{b.body}</p>
              </div>
            ))}

            {currentVersion.state === "PUBLISHED" && (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-5 space-y-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-emerald-600" />
                  Approve Exact Version or Request Revision
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="typedName">Typed Full Name *</Label>
                    <Input
                      id="typedName"
                      value={typedName}
                      onChange={(e) => setTypedName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="typedRole">Role / Title *</Label>
                    <Input
                      id="typedRole"
                      value={typedRole}
                      onChange={(e) => setTypedRole(e.target.value)}
                    />
                  </div>
                </div>
                <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentChecked}
                    onChange={(e) => setConsentChecked(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    I have reviewed document version {currentVersion.versionNumber} and explicitly approve its exact scope and commercial summary. This in-app approval is electronic approval evidence and not a claim of formal legal sufficiency.
                  </span>
                </label>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    disabled={submitting || !consentChecked}
                    onClick={handleApprove}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    Approve Version v{currentVersion.versionNumber}
                  </Button>
                </div>

                <div className="pt-3 border-t space-y-2">
                  <Label htmlFor="revisionNote">Or Request Corrections</Label>
                  <Textarea
                    id="revisionNote"
                    rows={2}
                    placeholder="Describe the requested correction..."
                    value={revisionNote}
                    onChange={(e) => setRevisionNote(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={submitting}
                    onClick={handleRequestRevision}
                  >
                    Request Revision
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
