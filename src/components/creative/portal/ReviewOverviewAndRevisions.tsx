"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Download, Film, RotateCcw } from "lucide-react";
import { useCreativeLanguage } from "@/components/creative/CreativeLanguageProvider";
import { CreativeCard } from "@/components/creative/CreativeUI";
import { CREATIVE_PORTAL_I18N } from "@/lib/i18n/creative/portal";
import { getAuthorizedDeliverableDownloadUrl } from "@/actions/creative-review";

export function PortalReviewOverviewView({
  items,
}: {
  items: Array<{
    projectId: string;
    projectRef: string;
    title: string;
    status: string;
    draftsCount: number;
    awaitingReviewCount: number;
  }>;
}) {
  const { lang } = useCreativeLanguage();
  const dict = CREATIVE_PORTAL_I18N[lang] ?? CREATIVE_PORTAL_I18N.en;

  return (
    <div className="space-y-6">
      <h1 className="cm-heading text-2xl sm:text-3xl font-medium">{dict.review.studioTitle}</h1>
      {items.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => (
            <CreativeCard key={item.projectId} className="p-5 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-mono text-[var(--cm-accent-cyan)]">{item.projectRef}</p>
                <p className="font-bold text-base">{item.title}</p>
                <p className="text-xs text-[var(--cm-text-secondary)]">
                  Drafts: {item.draftsCount} • Awaiting Review: {item.awaitingReviewCount}
                </p>
              </div>
              <Link
                href={`/video-editor/client-portal/review/${item.projectId}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cm-accent-cyan)] px-4 py-2 text-xs font-bold text-[#050B19]"
              >
                <span>Open</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CreativeCard>
          ))}
        </div>
      ) : (
        <CreativeCard className="p-8 text-center space-y-2">
          <Film className="h-8 w-8 mx-auto text-[var(--cm-accent-cyan)]" />
          <p className="text-sm text-[var(--cm-text-secondary)]">{dict.review.noDraftsDesc}</p>
        </CreativeCard>
      )}
    </div>
  );
}

export function PortalRevisionsView({
  revisions,
}: {
  revisions: Array<{
    id: string;
    projectId: string;
    projectTitle: string;
    projectRef: string;
    summary: string;
    status: string;
    adminResponse: string;
  }>;
}) {
  const { lang } = useCreativeLanguage();
  const dict = CREATIVE_PORTAL_I18N[lang] ?? CREATIVE_PORTAL_I18N.en;

  return (
    <div className="space-y-6">
      <h1 className="cm-heading text-2xl sm:text-3xl font-medium">{dict.review.revisionsTitle}</h1>
      {revisions.length > 0 ? (
        <div className="space-y-3">
          {revisions.map((r) => (
            <CreativeCard key={r.id} className="p-5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <Link
                  href={`/video-editor/client-portal/review/${r.projectId}`}
                  className="font-mono text-[var(--cm-accent-cyan)] hover:underline"
                >
                  {r.projectRef} — {r.projectTitle}
                </Link>
                <span className="font-mono text-[var(--cm-accent-cyan)]">{r.status}</span>
              </div>
              <p className="text-sm">{r.summary}</p>
              {r.adminResponse && (
                <p className="text-xs text-[var(--cm-text-secondary)]">Response: {r.adminResponse}</p>
              )}
            </CreativeCard>
          ))}
        </div>
      ) : (
        <CreativeCard className="p-8 text-center space-y-2">
          <RotateCcw className="h-8 w-8 mx-auto text-[var(--cm-accent-cyan)]" />
          <p className="text-sm text-[var(--cm-text-secondary)]">{dict.review.noRevisions}</p>
        </CreativeCard>
      )}
    </div>
  );
}

export function PortalDeliverablesDownloadsView({
  data,
}: {
  data: {
    storageConfigured: boolean;
    storageReason?: string;
    deliverables: Array<{
      id: string;
      projectId: string;
      projectTitle: string;
      projectRef: string;
      title: string;
      deliverableType: string;
      outputFormat: string;
      fileSize: number;
    }>;
  };
}) {
  const { lang } = useCreativeLanguage();
  const dict = CREATIVE_PORTAL_I18N[lang] ?? CREATIVE_PORTAL_I18N.en;
  const [dlError, setDlError] = useState<string | null>(null);

  const handleDownload = async (id: string) => {
    setDlError(null);
    const res = await getAuthorizedDeliverableDownloadUrl(id);
    if (res.success && res.downloadUrl) {
      window.open(res.downloadUrl, "_blank", "noopener,noreferrer");
    } else {
      setDlError(res.error || "Unable to authorize download.");
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="cm-heading text-2xl sm:text-3xl font-medium">
        {dict.review.releasedDeliverablesTitle}
      </h1>
      {dlError && (
        <p role="alert" className="text-xs text-rose-500">
          {dlError}
        </p>
      )}
      {data.deliverables.length > 0 ? (
        <div className="space-y-3">
          {data.deliverables.map((d) => (
            <CreativeCard key={d.id} className="p-5 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-mono text-[var(--cm-accent-cyan)]">
                  {d.projectRef} — {d.projectTitle}
                </p>
                <p className="font-bold text-base">{d.title}</p>
                <p className="text-xs text-[var(--cm-text-secondary)]">
                  {d.deliverableType} • {d.outputFormat} • {(d.fileSize / 1024).toFixed(1)} KB
                </p>
              </div>
              <button
                type="button"
                disabled={!data.storageConfigured}
                onClick={() => handleDownload(d.id)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cm-accent-cyan)] px-4 py-2 text-xs font-bold text-[#050B19] disabled:opacity-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{dict.review.downloadButton}</span>
              </button>
            </CreativeCard>
          ))}
        </div>
      ) : (
        <CreativeCard className="p-8 text-center space-y-2">
          <Download className="h-8 w-8 mx-auto text-[var(--cm-accent-cyan)]" />
          <p className="text-sm text-[var(--cm-text-secondary)]">
            {dict.review.noReleasedDeliverables}
          </p>
        </CreativeCard>
      )}
    </div>
  );
}
