"use client";

import React, { useState } from "react";
import { AlertCircle, FileText, Upload } from "lucide-react";
import { useCreativeLanguage } from "@/components/creative/CreativeLanguageProvider";
import { CreativeCard } from "@/components/creative/CreativeUI";
import { CREATIVE_PORTAL_I18N } from "@/lib/i18n/creative/portal";
import { confirmCreativeFileUpload, requestCreativeFileUpload } from "@/actions/creative-portal";

interface FilesProps {
  mode: "all" | "uploads" | "downloads";
  data: {
    storageConfigured: boolean;
    storageReason?: string;
    projects: Array<{ id: string; title: string; projectRef: string }>;
    files: Array<{
      id: string;
      projectId: string;
      projectTitle: string;
      originalFilename: string;
      mimeType: string;
      fileSize: number;
      category: string;
      uploadStatus: string;
      uploaderRole: string;
    }>;
  };
}

export function PortalFilesView({ mode, data }: FilesProps) {
  const { lang } = useCreativeLanguage();
  const dict = CREATIVE_PORTAL_I18N[lang] ?? CREATIVE_PORTAL_I18N.en;

  const [selectedProjectId, setSelectedProjectId] = useState(data.projects[0]?.id || "");
  const [category, setCategory] = useState<"raw-footage" | "audio" | "logo" | "image" | "script" | "document" | "subtitle">("raw-footage");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const displayFiles =
    mode === "downloads"
      ? data.files.filter((f) => f.uploaderRole === "admin" && f.uploadStatus === "COMPLETED")
      : data.files;

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !selectedProjectId || uploading) return;
    setUploading(true);
    setStatusMsg(null);
    try {
      const init = await requestCreativeFileUpload({
        projectId: selectedProjectId,
        filename: file.name,
        mimeType: file.type || "application/octet-stream",
        fileSize: file.size,
        category,
        description,
      });
      if (!init.success || !init.uploadTarget || !init.fileId) {
        setStatusMsg(init.error || "Upload authorization failed.");
        return;
      }

      const form = new FormData();
      form.append("file", file);
      form.append("api_key", init.uploadTarget.apiKey);
      form.append("timestamp", String(init.uploadTarget.timestamp));
      form.append("signature", init.uploadTarget.signature);
      form.append("public_id", init.uploadTarget.publicId);
      form.append("type", init.uploadTarget.type);

      const uploadRes = await fetch(init.uploadTarget.url, { method: "POST", body: form });
      if (!uploadRes.ok) {
        setStatusMsg("Upload to storage provider failed.");
        return;
      }
      await confirmCreativeFileUpload(init.fileId);
      setStatusMsg("File uploaded securely.");
      setFile(null);
      setDescription("");
    } catch {
      setStatusMsg("Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const title =
    mode === "uploads"
      ? dict.files.uploadsTitle
      : mode === "downloads"
      ? dict.files.downloadsTitle
      : dict.files.title;

  return (
    <div className="space-y-6">
      <h1 className="cm-heading text-2xl sm:text-3xl font-medium">{title}</h1>

      {(mode === "uploads" || mode === "all") && (
        <CreativeCard className="p-6 space-y-4">
          {!data.storageConfigured ? (
            <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs sm:text-sm">
              <AlertCircle className="h-5 w-5 shrink-0 text-amber-500 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-bold">{dict.files.storageUnavailableTitle}</p>
                <p className="text-[var(--cm-text-secondary)]">{data.storageReason}</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleUpload} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold">{dict.files.selectProject}</label>
                  <select
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                    className="w-full rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3 py-2 text-sm"
                  >
                    {data.projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.projectRef} — {p.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold">{dict.files.category}</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as typeof category)}
                    className="w-full rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3 py-2 text-sm"
                  >
                    <option value="raw-footage">Raw Footage</option>
                    <option value="audio">Audio</option>
                    <option value="logo">Logo</option>
                    <option value="image">Image</option>
                    <option value="script">Script</option>
                    <option value="document">Document / PDF</option>
                    <option value="subtitle">Subtitles</option>
                  </select>
                </div>
              </div>

              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={dict.files.description}
                className="w-full rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3 py-2 text-sm"
              />

              <input
                type="file"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="block w-full text-xs text-[var(--cm-text-secondary)]"
              />

              {statusMsg && <p className="text-xs font-semibold text-[var(--cm-accent-cyan)]">{statusMsg}</p>}

              <button
                type="submit"
                disabled={!file || !selectedProjectId || uploading}
                className="inline-flex items-center gap-2 rounded-full bg-[var(--cm-accent-cyan)] px-5 py-2 text-xs font-bold text-[var(--cm-accent-cyan-foreground)] disabled:opacity-50 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{uploading ? dict.files.uploading : dict.files.uploadButton}</span>
              </button>
            </form>
          )}
        </CreativeCard>
      )}

      <CreativeCard className="p-5 space-y-3">
        {displayFiles.length > 0 ? (
          <div className="divide-y divide-[var(--cm-border)]">
            {displayFiles.map((f) => (
              <div key={f.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="h-4 w-4 text-[var(--cm-accent-cyan)] shrink-0" />
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{f.originalFilename}</p>
                    <p className="text-xs text-[var(--cm-text-secondary)]">
                      {f.projectTitle} • {f.category} • {(f.fileSize / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono text-[var(--cm-accent-cyan)]">{f.uploadStatus}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[var(--cm-text-secondary)]">
            {mode === "downloads" ? dict.files.noDownloads : dict.files.noFiles}
          </p>
        )}
      </CreativeCard>
    </div>
  );
}
