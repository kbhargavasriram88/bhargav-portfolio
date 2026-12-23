"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Film,
  MessageSquare,
  Play,
  RotateCcw,
  Send,
} from "lucide-react";
import { useCreativeLanguage } from "@/components/creative/CreativeLanguageProvider";
import { CreativeCard } from "@/components/creative/CreativeUI";
import { CREATIVE_PORTAL_I18N } from "@/lib/i18n/creative/portal";
import { formatTimestampMs } from "@/lib/creative/review-validation";
import {
  addReviewComment,
  getAuthorizedDraftPlaybackUrl,
  reopenReviewComment,
  submitDraftApproval,
  submitFinalApproval,
  submitRevisionRequest,
} from "@/actions/creative-review";

interface ReviewWorkspaceProps {
  workspace: {
    storageConfigured: boolean;
    storageReason?: string;
    project: { id: string; projectRef: string; title: string; status: string };
    drafts: Array<{
      id: string;
      title: string;
      description: string;
      deliverableType: string;
      currentReviewStatus: string;
    }>;
    versions: Array<{
      id: string;
      draftId: string;
      versionNumber: number;
      versionTitle: string;
      versionNotes: string;
      durationMs: number | null;
      aspectRatio: string;
      reviewState: string;
      publishedForReviewAt: string;
    }>;
    selectedVersionId: string | null;
    comments: Array<{
      id: string;
      draftVersionId: string;
      authorRole: string;
      authorName: string;
      timestampMs: number | null;
      content: string;
      status: string;
      parentCommentId: string | null;
      createdAt: string;
    }>;
    revisions: Array<{
      id: string;
      sourceVersionId: string;
      summary: string;
      status: string;
      adminResponse: string;
    }>;
    approvals: Array<{
      id: string;
      draftVersionId: string | null;
      approvalType: string;
      decision: string;
      createdAt: string;
    }>;
  };
}

export function ReviewStudioView({ workspace }: ReviewWorkspaceProps) {
  const { lang } = useCreativeLanguage();
  const dict = CREATIVE_PORTAL_I18N[lang] ?? CREATIVE_PORTAL_I18N.en;
  const router = useRouter();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const selectedVersion = workspace.versions.find(
    (v) => v.id === workspace.selectedVersionId
  );

  const [playbackUrl, setPlaybackUrl] = useState<string | null>(null);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [loadingPlayback, setLoadingPlayback] = useState(false);
  const [currentTimeMs, setCurrentTimeMs] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);

  const [comments, setComments] = useState(workspace.comments);
  const [selectedCommentId, setSelectedCommentId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortOrder, setSortOrder] = useState<"timestamp" | "newest">("timestamp");
  const [isGeneralComment, setIsGeneralComment] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  const [showRevisionForm, setShowRevisionForm] = useState(false);
  const [revisionSummary, setRevisionSummary] = useState("");
  const [approvalModal, setApprovalModal] = useState<"DRAFT" | "FINAL" | null>(null);
  const [approvalFeedback, setApprovalFeedback] = useState("");
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [compareVersionId, setCompareVersionId] = useState<string>("");

  const loadPlayback = async () => {
    if (!selectedVersion) return;
    setLoadingPlayback(true);
    setPlaybackError(null);
    try {
      const res = await getAuthorizedDraftPlaybackUrl(workspace.project.id, selectedVersion.id);
      if (res.success && res.playbackUrl) {
        setPlaybackUrl(res.playbackUrl);
      } else {
        setPlaybackError(res.error || "Unable to load private playback.");
      }
    } catch {
      setPlaybackError("Unable to load private playback.");
    } finally {
      setLoadingPlayback(false);
    }
  };

  const seekToMs = (ms: number) => {
    setCurrentTimeMs(ms);
    if (videoRef.current) {
      videoRef.current.currentTime = ms / 1000;
      videoRef.current.pause();
    }
  };

  const topLevelComments = useMemo(() => {
    const filtered = comments.filter((c) => {
      if (c.parentCommentId) return false;
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      return true;
    });
    return [...filtered].sort((a, b) => {
      if (sortOrder === "newest") {
        return b.createdAt.localeCompare(a.createdAt);
      }
      return (a.timestampMs ?? Number.MAX_SAFE_INTEGER) - (b.timestampMs ?? Number.MAX_SAFE_INTEGER);
    });
  }, [comments, statusFilter, sortOrder]);

  const unresolvedCount = useMemo(
    () => comments.filter((c) => !c.parentCommentId && c.status !== "RESOLVED").length,
    [comments]
  );

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVersion || !commentText.trim()) return;
    setActionError(null);
    const res = await addReviewComment({
      projectId: workspace.project.id,
      draftId: selectedVersion.draftId,
      draftVersionId: selectedVersion.id,
      timestampMs: isGeneralComment ? null : Math.floor(currentTimeMs),
      content: commentText.trim(),
    });
    if (!res.success || !res.comment) {
      setActionError(res.error || "Unable to post comment.");
      return;
    }
    setComments((prev) => [...prev, res.comment!]);
    setCommentText("");
  };

  const handleReply = async (parentId: string) => {
    if (!selectedVersion || !replyText.trim()) return;
    setActionError(null);
    const res = await addReviewComment({
      projectId: workspace.project.id,
      draftId: selectedVersion.draftId,
      draftVersionId: selectedVersion.id,
      timestampMs: null,
      content: replyText.trim(),
      parentCommentId: parentId,
    });
    if (!res.success || !res.comment) {
      setActionError(res.error || "Unable to post reply.");
      return;
    }
    setComments((prev) => [...prev, res.comment!]);
    setReplyText("");
    setReplyTargetId(null);
  };

  const handleReopen = async (commentId: string) => {
    const res = await reopenReviewComment(workspace.project.id, commentId);
    if (res.success) {
      setComments((prev) =>
        prev.map((c) => (c.id === commentId ? { ...c, status: "REOPENED" } : c))
      );
    }
  };

  const handleRevisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVersion || !revisionSummary.trim()) return;
    setActionError(null);
    const res = await submitRevisionRequest({
      projectId: workspace.project.id,
      draftId: selectedVersion.draftId,
      sourceVersionId: selectedVersion.id,
      summary: revisionSummary.trim(),
      associatedCommentIds: comments.filter((c) => c.status !== "RESOLVED").map((c) => c.id),
    });
    if (!res.success) {
      setActionError(res.error || "Unable to submit revision request.");
      return;
    }
    setActionMsg("Revision request submitted.");
    setRevisionSummary("");
    setShowRevisionForm(false);
    router.refresh();
  };

  const handleConfirmApproval = async () => {
    if (!approvalModal) return;
    setActionError(null);
    if (approvalModal === "DRAFT" && selectedVersion) {
      const res = await submitDraftApproval({
        projectId: workspace.project.id,
        draftId: selectedVersion.draftId,
        draftVersionId: selectedVersion.id,
        decision: "APPROVED",
        feedback: approvalFeedback,
      });
      if (!res.success) {
        setActionError(res.error || "Unable to record draft approval.");
        return;
      }
      setActionMsg("Draft version approved.");
    } else if (approvalModal === "FINAL") {
      const res = await submitFinalApproval({
        projectId: workspace.project.id,
        feedback: approvalFeedback,
      });
      if (!res.success) {
        setActionError(res.error || "Unable to record final approval.");
        return;
      }
      setActionMsg("Final project approval recorded.");
    }
    setApprovalModal(null);
    setApprovalFeedback("");
    router.refresh();
  };

  const durationMs = selectedVersion?.durationMs || 0;
  const compareVersion = workspace.versions.find((v) => v.id === compareVersionId);

  return (
    <div className="space-y-6">
      {/* Top Studio Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[var(--cm-border)] pb-4">
        <div className="space-y-1">
          <Link
            href={`/video-editor/client-portal/projects/${workspace.project.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--cm-accent-cyan)] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{workspace.project.projectRef} — {workspace.project.title}</span>
          </Link>
          <h1 className="cm-heading text-2xl font-medium">{dict.review.studioTitle}</h1>
        </div>

        {workspace.versions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label={dict.review.selectVersion}
              value={selectedVersion?.id || ""}
              onChange={(e) =>
                router.push(
                  `/video-editor/client-portal/review/${workspace.project.id}?version=${e.target.value}`
                )
              }
              className="rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3.5 py-1.5 text-xs font-semibold"
            >
              {workspace.versions.map((v) => (
                <option key={v.id} value={v.id}>
                  v{v.versionNumber} — {v.versionTitle} ({v.reviewState})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowRevisionForm((p) => !p)}
              className="rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3.5 py-1.5 text-xs font-semibold hover:border-[var(--cm-accent-cyan)] cursor-pointer"
            >
              {dict.review.requestRevisionButton}
            </button>

            <button
              type="button"
              onClick={() => setApprovalModal("DRAFT")}
              className="rounded-full bg-[var(--cm-accent-cyan)] px-4 py-1.5 text-xs font-bold text-[#050B19] cursor-pointer"
            >
              {dict.review.approveDraftButton}
            </button>

            <button
              type="button"
              onClick={() => setApprovalModal("FINAL")}
              className="rounded-full bg-[var(--cm-accent-cyan)] px-4 py-1.5 text-xs font-bold text-[var(--cm-accent-cyan-foreground)] cursor-pointer"
            >
              {dict.review.finalApprovalButton}
            </button>
          </div>
        )}
      </div>

      {actionMsg && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
          {actionMsg}
        </div>
      )}
      {actionError && (
        <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs font-semibold text-rose-500">
          {actionError}
        </div>
      )}

      {!selectedVersion ? (
        <CreativeCard className="p-8 text-center space-y-2">
          <Film className="h-10 w-10 mx-auto text-[var(--cm-accent-cyan)]" />
          <h2 className="cm-heading text-lg font-bold">{dict.review.noDraftsTitle}</h2>
          <p className="text-sm text-[var(--cm-text-secondary)] max-w-md mx-auto">
            {dict.review.noDraftsDesc}
          </p>
        </CreativeCard>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Video & Timeline Area */}
          <div className="lg:col-span-7 space-y-4">
            <CreativeCard className="p-4 space-y-4">
              {!workspace.storageConfigured ? (
                <div className="aspect-video w-full rounded-xl border border-[var(--cm-border)] bg-[#050B19] flex flex-col items-center justify-center p-6 text-center space-y-2 text-[#F8FAFC]">
                  <AlertCircle className="h-8 w-8 text-amber-400" />
                  <p className="text-sm font-bold">Private Video Playback Requires Storage Configuration</p>
                  <p className="text-xs text-[#94A3B8] max-w-md">{workspace.storageReason}</p>
                </div>
              ) : !playbackUrl ? (
                <div className="aspect-video w-full rounded-xl border border-[var(--cm-border)] bg-[#050B19] flex flex-col items-center justify-center p-6 text-center space-y-3 text-[#F8FAFC]">
                  <button
                    type="button"
                    onClick={loadPlayback}
                    disabled={loadingPlayback}
                    className="inline-flex items-center gap-2 rounded-full bg-[#22D3EE] px-5 py-2.5 text-sm font-bold text-[#050B19] cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>{loadingPlayback ? "Authorizing..." : "Load Authorized Draft Video"}</span>
                  </button>
                  {playbackError && <p className="text-xs text-rose-400">{playbackError}</p>}
                </div>
              ) : (
                <video
                  ref={videoRef}
                  controls
                  playsInline
                  preload="metadata"
                  onTimeUpdate={(e) => setCurrentTimeMs(Math.floor(e.currentTarget.currentTime * 1000))}
                  className={`w-full rounded-xl bg-black ${
                    selectedVersion.aspectRatio === "9:16"
                      ? "aspect-[9/16] max-h-[520px] mx-auto"
                      : "aspect-video"
                  }`}
                >
                  <source src={playbackUrl} />
                </video>
              )}

              {/* Playback Speed & Timeline Markers */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-[var(--cm-text-secondary)]">
                  <span>
                    {formatTimestampMs(currentTimeMs)} / {formatTimestampMs(durationMs)}
                  </span>
                  <div className="flex items-center gap-1">
                    {[0.5, 1, 1.25, 1.5, 2].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => {
                          setPlaybackRate(rate);
                          if (videoRef.current) videoRef.current.playbackRate = rate;
                        }}
                        className={`rounded px-2 py-0.5 cursor-pointer ${
                          playbackRate === rate
                            ? "bg-[var(--cm-accent-cyan)] text-[#050B19] font-bold"
                            : "border border-[var(--cm-border)]"
                        }`}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>
                </div>

                {/* Interactive Timeline with Comment Markers */}
                <div className="relative h-8 rounded-full border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] px-2 flex items-center">
                  <input
                    type="range"
                    min={0}
                    max={Math.max(1000, durationMs)}
                    value={currentTimeMs}
                    onChange={(e) => seekToMs(Number(e.target.value))}
                    aria-label="Video review timeline"
                    className="w-full accent-[#22D3EE] cursor-pointer"
                  />
                  {durationMs > 0 &&
                    comments
                      .filter((c) => typeof c.timestampMs === "number")
                      .map((c) => {
                        const pct = Math.min(100, Math.max(0, ((c.timestampMs || 0) / durationMs) * 100));
                        const isResolved = c.status === "RESOLVED";
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              seekToMs(c.timestampMs || 0);
                              setSelectedCommentId(c.id);
                            }}
                            title={`${formatTimestampMs(c.timestampMs)} — ${c.content}`}
                            aria-label={`Jump to ${formatTimestampMs(c.timestampMs)}: ${c.status}`}
                            style={{ left: `${pct}%` }}
                            className={`absolute -top-1.5 -translate-x-1/2 h-3.5 w-3.5 rounded-full border-2 border-[#050B19] cursor-pointer ${
                              isResolved ? "bg-emerald-400" : "bg-[#A855F7]"
                            }`}
                          />
                        );
                      })}
                </div>
              </div>
            </CreativeCard>

            {/* Revision Request Drawer */}
            {showRevisionForm && (
              <CreativeCard className="p-5 space-y-3">
                <h2 className="cm-heading text-base font-bold">{dict.review.requestRevisionButton}</h2>
                <form onSubmit={handleRevisionSubmit} className="space-y-3">
                  <textarea
                    rows={3}
                    required
                    value={revisionSummary}
                    onChange={(e) => setRevisionSummary(e.target.value)}
                    placeholder={dict.review.revisionSummaryPlaceholder}
                    className="w-full rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] p-3 text-sm"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-[var(--cm-accent-cyan)] px-5 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    {dict.review.submitRevisionButton}
                  </button>
                </form>
              </CreativeCard>
            )}

            {/* Version History & Comparison */}
            <CreativeCard className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="cm-heading text-base font-bold">{dict.review.versionHistory}</h2>
                {workspace.versions.length > 1 && (
                  <select
                    aria-label={dict.review.compareVersions}
                    value={compareVersionId}
                    onChange={(e) => setCompareVersionId(e.target.value)}
                    className="rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3 py-1 text-xs"
                  >
                    <option value="">{dict.review.compareVersions}...</option>
                    {workspace.versions
                      .filter((v) => v.id !== selectedVersion.id)
                      .map((v) => (
                        <option key={v.id} value={v.id}>
                          v{v.versionNumber} — {v.versionTitle}
                        </option>
                      ))}
                  </select>
                )}
              </div>

              {compareVersion && (
                <div className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] p-3 text-xs space-y-1">
                  <p className="font-bold text-[var(--cm-accent-cyan)]">
                    v{selectedVersion.versionNumber} ({formatTimestampMs(selectedVersion.durationMs)}) vs v
                    {compareVersion.versionNumber} ({formatTimestampMs(compareVersion.durationMs)})
                  </p>
                  <p className="text-[var(--cm-text-secondary)]">{dict.review.compareNote}</p>
                </div>
              )}

              <div className="space-y-2">
                {workspace.versions.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold">v{v.versionNumber} — {v.versionTitle}</p>
                      {v.versionNotes && <p className="text-[var(--cm-text-secondary)]">{v.versionNotes}</p>}
                    </div>
                    <span className="font-mono text-[var(--cm-accent-cyan)]">{v.reviewState}</span>
                  </div>
                ))}
              </div>
            </CreativeCard>
          </div>

          {/* Feedback Panel */}
          <div className="lg:col-span-5 space-y-4">
            <CreativeCard className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="cm-heading text-base font-bold flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-[var(--cm-accent-cyan)]" />
                  <span>Feedback ({topLevelComments.length})</span>
                </h2>
                <div className="flex items-center gap-2 text-xs">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    aria-label="Filter comments"
                    className="rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] px-2.5 py-1"
                  >
                    <option value="ALL">All</option>
                    <option value="OPEN">Open</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="REOPENED">Reopened</option>
                  </select>
                  <select
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value as "timestamp" | "newest")}
                    aria-label="Sort comments"
                    className="rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] px-2.5 py-1"
                  >
                    <option value="timestamp">Timestamp</option>
                    <option value="newest">Newest</option>
                  </select>
                </div>
              </div>

              {/* Add Comment Form */}
              <form onSubmit={handleAddComment} className="space-y-2.5 pb-3 border-b border-[var(--cm-border)]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-[var(--cm-accent-cyan)]">
                    {isGeneralComment
                      ? dict.review.generalComment
                      : `${dict.review.addCommentAt} ${formatTimestampMs(currentTimeMs)}`}
                  </span>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isGeneralComment}
                      onChange={(e) => setIsGeneralComment(e.target.checked)}
                    />
                    <span>General</span>
                  </label>
                </div>
                <textarea
                  rows={2}
                  required
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={dict.review.commentPlaceholder}
                  className="w-full rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] p-2.5 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cm-accent-cyan)] px-4 py-1.5 text-xs font-bold text-[var(--cm-accent-cyan-foreground)] cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{dict.review.submitComment}</span>
                </button>
              </form>

              {/* Comments List */}
              <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                {topLevelComments.map((c) => {
                  const replies = comments.filter((r) => r.parentCommentId === c.id);
                  const highlighted = selectedCommentId === c.id;
                  return (
                    <div
                      key={c.id}
                      className={`rounded-xl border p-3 text-xs space-y-2 ${
                        highlighted
                          ? "border-[var(--cm-accent-cyan)] bg-[var(--cm-hover-bg)]"
                          : "border-[var(--cm-border)] bg-[var(--cm-bg-secondary)]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {typeof c.timestampMs === "number" && (
                            <button
                              type="button"
                              onClick={() => {
                                seekToMs(c.timestampMs!);
                                setSelectedCommentId(c.id);
                              }}
                              className="rounded-full bg-[var(--cm-accent-cyan)]/20 px-2 py-0.5 font-mono font-bold text-[var(--cm-accent-cyan)] cursor-pointer"
                            >
                              {formatTimestampMs(c.timestampMs)}
                            </button>
                          )}
                          <span className="font-bold">{c.authorName}</span>
                        </div>
                        <span className="font-mono text-[10px] text-[var(--cm-accent-cyan)]">
                          {c.status}
                        </span>
                      </div>

                      <p className="text-sm text-[var(--cm-text)] whitespace-pre-wrap">{c.content}</p>

                      <div className="flex items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => setReplyTargetId(replyTargetId === c.id ? null : c.id)}
                          className="text-[var(--cm-accent-cyan)] hover:underline cursor-pointer"
                        >
                          {dict.review.replyButton}
                        </button>
                        {c.status === "RESOLVED" && (
                          <button
                            type="button"
                            onClick={() => handleReopen(c.id)}
                            className="inline-flex items-center gap-1 text-[var(--cm-accent-cyan)] hover:underline cursor-pointer"
                          >
                            <RotateCcw className="h-3 w-3" />
                            {dict.review.reopenButton}
                          </button>
                        )}
                      </div>

                      {replies.length > 0 && (
                        <div className="pl-3 border-l-2 border-[var(--cm-border)] space-y-2 pt-1">
                          {replies.map((r) => (
                            <div key={r.id} className="space-y-0.5">
                              <p className="font-bold text-[var(--cm-accent-cyan)]">{r.authorName}</p>
                              <p className="text-[var(--cm-text)]">{r.content}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {replyTargetId === c.id && (
                        <div className="flex gap-2 pt-1">
                          <input
                            type="text"
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder={dict.review.replyPlaceholder}
                            className="flex-1 rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleReply(c.id)}
                            className="rounded-full bg-[var(--cm-accent-cyan)] px-3 py-1 text-xs font-bold text-[#050B19] cursor-pointer"
                          >
                            {dict.review.replyButton}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </CreativeCard>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {approvalModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050B19]/80 p-4 backdrop-blur-sm"
        >
          <CreativeCard className="max-w-md w-full p-6 space-y-4">
            <h3 className="cm-heading text-lg font-bold flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-[var(--cm-accent-cyan)]" />
              <span>{dict.review.confirmApprovalTitle}</span>
            </h3>
            {unresolvedCount > 0 && (
              <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-500">
                {dict.review.unresolvedWarning} ({unresolvedCount})
              </p>
            )}
            <textarea
              rows={2}
              value={approvalFeedback}
              onChange={(e) => setApprovalFeedback(e.target.value)}
              placeholder="Optional approval note..."
              className="w-full rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] p-2.5 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setApprovalModal(null)}
                className="rounded-full border border-[var(--cm-border)] px-4 py-1.5 text-xs font-semibold cursor-pointer"
              >
                {dict.review.cancelButton}
              </button>
              <button
                type="button"
                onClick={handleConfirmApproval}
                className="rounded-full bg-[var(--cm-accent-cyan)] px-4 py-1.5 text-xs font-bold text-[#050B19] cursor-pointer"
              >
                {dict.review.confirmButton}
              </button>
            </div>
          </CreativeCard>
        </div>
      )}
    </div>
  );
}
