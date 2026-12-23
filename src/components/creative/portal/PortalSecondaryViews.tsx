"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bell, Check, MessageSquare } from "lucide-react";
import { useCreativeLanguage } from "@/components/creative/CreativeLanguageProvider";
import { CreativeCard } from "@/components/creative/CreativeUI";
import { CREATIVE_PORTAL_I18N } from "@/lib/i18n/creative/portal";
import {
  changeCreativeClientPassword,
  markAllCreativeNotificationsRead,
  markCreativeNotificationRead,
  updateCreativeClientProfile,
} from "@/actions/creative-portal";
import type { CreativeClientSession } from "@/lib/creative/portal-auth";

export function PortalMessagesView({
  threads,
}: {
  threads: Array<{
    projectId: string;
    projectRef: string;
    title: string;
    unreadCount: number;
    lastMessage: { content: string; senderName: string } | null;
  }>;
}) {
  const { lang } = useCreativeLanguage();
  const dict = CREATIVE_PORTAL_I18N[lang] ?? CREATIVE_PORTAL_I18N.en;

  return (
    <div className="space-y-6">
      <h1 className="cm-heading text-2xl sm:text-3xl font-medium">{dict.nav.messages}</h1>
      {threads.length > 0 ? (
        <div className="space-y-3">
          {threads.map((th) => (
            <Link key={th.projectId} href={`/video-editor/client-portal/projects/${th.projectId}`}>
              <CreativeCard className="p-5 flex items-center justify-between gap-4 hover:border-[var(--cm-accent-cyan)]">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-mono text-[var(--cm-accent-cyan)]">{th.projectRef}</p>
                  <p className="font-bold text-base truncate">{th.title}</p>
                  {th.lastMessage && (
                    <p className="text-xs text-[var(--cm-text-secondary)] truncate">
                      {th.lastMessage.senderName}: {th.lastMessage.content}
                    </p>
                  )}
                </div>
                {th.unreadCount > 0 && (
                  <span className="rounded-full bg-[var(--cm-accent-cyan)] px-2.5 py-0.5 text-xs font-bold text-[#050B19]">
                    {th.unreadCount}
                  </span>
                )}
              </CreativeCard>
            </Link>
          ))}
        </div>
      ) : (
        <CreativeCard className="p-8 text-center space-y-2">
          <MessageSquare className="h-8 w-8 mx-auto text-[var(--cm-accent-cyan)]" />
          <p className="text-sm text-[var(--cm-text-secondary)]">{dict.dashboard.noProjectsDesc}</p>
        </CreativeCard>
      )}
    </div>
  );
}

export function PortalNotificationsView({
  initialItems,
}: {
  initialItems: Array<{
    id: string;
    title: string;
    body: string;
    targetPath: string;
    read: boolean;
  }>;
}) {
  const { lang } = useCreativeLanguage();
  const dict = CREATIVE_PORTAL_I18N[lang] ?? CREATIVE_PORTAL_I18N.en;
  const [items, setItems] = useState(initialItems);

  const handleMarkAll = async () => {
    await markAllCreativeNotificationsRead();
    setItems((prev) => prev.map((i) => ({ ...i, read: true })));
  };

  const handleMarkOne = async (id: string) => {
    await markCreativeNotificationRead(id);
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, read: true } : i)));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="cm-heading text-2xl sm:text-3xl font-medium">{dict.notifications.title}</h1>
        {items.some((i) => !i.read) && (
          <button
            type="button"
            onClick={handleMarkAll}
            className="rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] px-4 py-1.5 text-xs font-semibold hover:border-[var(--cm-accent-cyan)] cursor-pointer"
          >
            {dict.notifications.markAllRead}
          </button>
        )}
      </div>

      {items.length > 0 ? (
        <div className="space-y-3">
          {items.map((n) => (
            <CreativeCard key={n.id} className="p-4 flex items-start justify-between gap-4">
              <Link href={n.targetPath} className="space-y-1 flex-1">
                <p className="text-sm font-bold">{n.title}</p>
                <p className="text-xs text-[var(--cm-text-secondary)]">{n.body}</p>
              </Link>
              {!n.read && (
                <button
                  type="button"
                  onClick={() => handleMarkOne(n.id)}
                  className="shrink-0 inline-flex items-center gap-1 rounded-full border border-[var(--cm-border)] px-3 py-1 text-xs font-semibold cursor-pointer"
                >
                  <Check className="h-3 w-3" />
                  {dict.notifications.markRead}
                </button>
              )}
            </CreativeCard>
          ))}
        </div>
      ) : (
        <CreativeCard className="p-8 text-center space-y-2">
          <Bell className="h-8 w-8 mx-auto text-[var(--cm-accent-cyan)]" />
          <p className="text-sm text-[var(--cm-text-secondary)]">{dict.notifications.empty}</p>
        </CreativeCard>
      )}
    </div>
  );
}

export function PortalProfileSettingsView({
  client,
  mode,
}: {
  client: CreativeClientSession;
  mode: "profile" | "settings";
}) {
  const { lang, setLang } = useCreativeLanguage();
  const dict = CREATIVE_PORTAL_I18N[lang] ?? CREATIVE_PORTAL_I18N.en;

  const [fullName, setFullName] = useState(client.fullName);
  const [phone, setPhone] = useState(client.phone);
  const [businessName, setBusinessName] = useState(client.businessName);
  const [channelName, setChannelName] = useState(client.channelName);
  const [emailUpdates, setEmailUpdates] = useState(client.notificationPrefs.emailUpdates);
  const [projectUpdates, setProjectUpdates] = useState(client.notificationPrefs.projectUpdates);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState<string | null>(null);

  const inputCls =
    "w-full rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3.5 py-2 text-sm";

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    try {
      const res = await updateCreativeClientProfile({
        fullName,
        phone,
        businessName,
        channelName,
        preferredLanguage: lang,
        emailUpdates,
        projectUpdates,
      });
      if (res.success) setSavedMsg(dict.profile.saved);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePw = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    const res = await changeCreativeClientPassword({ currentPassword, newPassword });
    if (res.success) {
      setPwMsg(dict.auth.resetSuccess);
      setCurrentPassword("");
      setNewPassword("");
    } else {
      setPwMsg(res.error || "Unable to update password.");
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="cm-heading text-2xl sm:text-3xl font-medium">
        {mode === "profile" ? dict.profile.title : dict.profile.settingsTitle}
      </h1>

      <CreativeCard className="p-6 space-y-4">
        <div className="text-xs text-[var(--cm-text-secondary)]">
          {dict.dashboard.clientIdLabel}:{" "}
          <span className="font-mono font-bold text-[var(--cm-accent-cyan)]">{client.clientId}</span> •{" "}
          {client.email}
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="space-y-1">
            <label className="block text-xs font-semibold">{dict.auth.fullNameLabel}</label>
            <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputCls} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-semibold">{dict.auth.phoneLabel}</label>
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold">{dict.auth.channelLabel}</label>
              <input type="text" value={channelName} onChange={(e) => setChannelName(e.target.value)} className={inputCls} />
            </div>
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-semibold">{dict.auth.businessLabel}</label>
            <input type="text" value={businessName} onChange={(e) => setBusinessName(e.target.value)} className={inputCls} />
          </div>

          {mode === "settings" && (
            <div className="space-y-2 pt-2 border-t border-[var(--cm-border)]">
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input type="checkbox" checked={emailUpdates} onChange={(e) => setEmailUpdates(e.target.checked)} />
                <span>{dict.profile.emailNotifications}</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input type="checkbox" checked={projectUpdates} onChange={(e) => setProjectUpdates(e.target.checked)} />
                <span>{dict.profile.projectNotifications}</span>
              </label>
              <div className="pt-1 flex items-center gap-2 text-xs">
                <span>Language:</span>
                <button type="button" onClick={() => setLang("en")} className="underline cursor-pointer">EN</button>
                <button type="button" onClick={() => setLang("te")} className="underline cursor-pointer">తెలుగు</button>
              </div>
            </div>
          )}

          {savedMsg && <p className="text-xs font-semibold text-[var(--cm-accent-cyan)]">{savedMsg}</p>}

          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-[var(--cm-accent-cyan)] px-5 py-2 text-xs font-bold text-[var(--cm-accent-cyan-foreground)] cursor-pointer"
          >
            {saving ? dict.profile.saving : dict.profile.saveProfile}
          </button>
        </form>
      </CreativeCard>

      {mode === "settings" && (
        <CreativeCard className="p-6 space-y-4">
          <h2 className="cm-heading text-lg font-bold">{dict.profile.changePasswordTitle}</h2>
          <form onSubmit={handleChangePw} className="space-y-3">
            <input
              type="password"
              required
              placeholder={dict.profile.currentPassword}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={inputCls}
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder={dict.profile.newPassword}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={inputCls}
            />
            {pwMsg && <p className="text-xs text-[var(--cm-accent-cyan)]">{pwMsg}</p>}
            <button
              type="submit"
              className="rounded-full border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] px-5 py-2 text-xs font-bold hover:border-[var(--cm-accent-cyan)] cursor-pointer"
            >
              {dict.profile.updatePassword}
            </button>
          </form>
        </CreativeCard>
      )}
    </div>
  );
}
