"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Clock, Play, Send } from "lucide-react";
import { useCreativeLanguage } from "@/components/creative/CreativeLanguageProvider";
import { CreativeCard } from "@/components/creative/CreativeUI";
import { CREATIVE_PORTAL_I18N } from "@/lib/i18n/creative/portal";
import { sendCreativeProjectMessage } from "@/actions/creative-portal";

interface ProjectDetailProps {
  detail: {
    project: {
      id: string;
      projectRef: string;
      title: string;
      description: string;
      clientVisibleRequirements: string;
      serviceCategory: string;
      status: string;
      progress: number;
      startDate: string;
      expectedDeliveryDate: string;
      milestones: Array<{
        id: string;
        title: string;
        description: string;
        status: string;
        order: number;
        targetDate: string;
        clientUpdate: string;
      }>;
      updates: Array<{ title: string; body: string; createdAt: string }>;
    };
    files: Array<{
      id: string;
      originalFilename: string;
      category: string;
      fileSize: number;
      uploadStatus: string;
    }>;
    messages: Array<{
      id: string;
      senderRole: string;
      senderName: string;
      content: string;
      createdAt: string;
    }>;
  };
}

export function PortalProjectDetailView({ detail }: ProjectDetailProps) {
  const { lang } = useCreativeLanguage();
  const dict = CREATIVE_PORTAL_I18N[lang] ?? CREATIVE_PORTAL_I18N.en;
  const { project } = detail;

  const [messages, setMessages] = useState(detail.messages);
  const [msgText, setMsgText] = useState("");
  const [sending, setSending] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgText.trim() || sending) return;
    setSending(true);
    try {
      const res = await sendCreativeProjectMessage({
        projectId: project.id,
        content: msgText,
      });
      if (res.success && res.message) {
        setMessages((prev) => [...prev, res.message!]);
        setMsgText("");
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link
        href="/video-editor/client-portal/projects"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--cm-accent-cyan)] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{dict.nav.projects}</span>
      </Link>

      <CreativeCard className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="text-xs font-mono text-[var(--cm-accent-cyan)]">{project.projectRef}</span>
            <h1 className="cm-heading text-2xl sm:text-3xl font-medium">{project.title}</h1>
          </div>
          <span className="rounded-full border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] px-3 py-1 text-xs font-bold text-[var(--cm-accent-cyan)]">
            {project.status}
          </span>
        </div>

        <p className="text-sm text-[var(--cm-text-secondary)] leading-relaxed">{project.description}</p>

        {project.clientVisibleRequirements && (
          <div className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] p-4 space-y-1">
            <p className="text-xs font-bold text-[var(--cm-accent-cyan)]">{dict.projects.requirements}</p>
            <p className="text-xs text-[var(--cm-text-secondary)] whitespace-pre-wrap">
              {project.clientVisibleRequirements}
            </p>
          </div>
        )}

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--cm-text-secondary)]">{dict.projects.progress}</span>
            <span className="font-bold">{project.progress}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[var(--cm-bg-secondary)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--cm-accent-cyan)]"
              style={{ width: `${project.progress}%` }}
            />
          </div>
        </div>

        <div className="pt-1">
          <Link
            href={`/video-editor/client-portal/review/${project.id}`}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--cm-accent-cyan)] px-4 py-2 text-xs font-bold text-[var(--cm-accent-cyan-foreground)]"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Open Video Review Studio</span>
          </Link>
        </div>
      </CreativeCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Milestones */}
        <CreativeCard className="space-y-4">
          <h2 className="cm-heading text-lg font-bold">{dict.projects.milestones}</h2>
          <ol className="space-y-3">
            {project.milestones.map((m) => (
              <li
                key={m.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] p-3"
              >
                <div className="flex items-start gap-2.5">
                  {m.status === "COMPLETED" ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                  ) : (
                    <Clock className="h-4 w-4 text-[var(--cm-accent-cyan)] mt-0.5 shrink-0" />
                  )}
                  <div>
                    <p className="text-sm font-semibold">{m.order}. {m.title}</p>
                    {m.clientUpdate && (
                      <p className="text-xs text-[var(--cm-text-secondary)] mt-0.5">{m.clientUpdate}</p>
                    )}
                  </div>
                </div>
                <span className="text-[10px] font-mono text-[var(--cm-accent-cyan)] shrink-0">
                  {m.status}
                </span>
              </li>
            ))}
          </ol>
        </CreativeCard>

        {/* Project Messages */}
        <CreativeCard className="flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h2 className="cm-heading text-lg font-bold">{dict.projects.messages}</h2>
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl p-3 text-xs space-y-1 ${
                    m.senderRole === "client"
                      ? "bg-[var(--cm-hover-bg)] border border-[var(--cm-accent-cyan)]/30 ml-6"
                      : "bg-[var(--cm-bg-secondary)] border border-[var(--cm-border)] mr-6"
                  }`}
                >
                  <p className="font-bold text-[var(--cm-accent-cyan)]">{m.senderName}</p>
                  <p className="text-[var(--cm-text)] whitespace-pre-wrap">{m.content}</p>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleSend} className="flex gap-2 pt-2 border-t border-[var(--cm-border)]">
            <input
              type="text"
              value={msgText}
              onChange={(e) => setMsgText(e.target.value)}
              placeholder={dict.projects.sendMessagePlaceholder}
              className="flex-1 rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] px-4 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cm-accent-cyan)] px-4 py-2 text-xs font-bold text-[var(--cm-accent-cyan-foreground)] cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.projects.sendMessage}</span>
            </button>
          </form>
        </CreativeCard>
      </div>
    </div>
  );
}
