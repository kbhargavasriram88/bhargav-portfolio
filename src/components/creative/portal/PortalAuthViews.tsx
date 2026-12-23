"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Film,
  Loader2,
} from "lucide-react";
import { useCreativeLanguage } from "@/components/creative/CreativeLanguageProvider";
import { CreativeThemeToggle } from "@/components/creative/CreativeThemeToggle";
import { CreativeLanguageToggle } from "@/components/creative/CreativeLanguageToggle";
import { CreativeCard } from "@/components/creative/CreativeUI";
import { CREATIVE_PORTAL_I18N } from "@/lib/i18n/creative/portal";
import {
  completeCreativeAccountSetup,
  completeCreativePasswordReset,
  requestCreativePasswordReset,
} from "@/actions/creative-provisioning";

function AuthShell({ children }: { children: React.ReactNode }) {
  const { lang } = useCreativeLanguage();
  const dict = CREATIVE_PORTAL_I18N[lang] ?? CREATIVE_PORTAL_I18N.en;

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[var(--cm-bg)] text-[var(--cm-text)] px-4 py-6">
      <header className="container mx-auto max-w-5xl flex items-center justify-between gap-3">
        <Link
          href="/video-editor"
          className="inline-flex items-center gap-2 text-sm font-bold text-[var(--cm-text)] hover:text-[var(--cm-accent-cyan)]"
        >
          <Film className="h-4 w-4 text-[var(--cm-accent-cyan)]" aria-hidden="true" />
          <span>{dict.portalSubtitle}</span>
        </Link>
        <div className="flex items-center gap-2">
          <CreativeLanguageToggle />
          <CreativeThemeToggle />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center py-8">
        <div className="w-full max-w-md">{children}</div>
      </main>

      <footer className="container mx-auto max-w-5xl flex flex-wrap items-center justify-center gap-4 text-xs text-[var(--cm-text-secondary)]">
        <Link href="/video-editor" className="hover:text-[var(--cm-accent-cyan)]">
          ← {dict.nav.backToPortfolio}
        </Link>
        <span>•</span>
        <Link href="/" className="hover:text-[var(--cm-accent-cyan)]">
          {dict.nav.allPortfolios}
        </Link>
      </footer>
    </div>
  );
}

const inputCls =
  "w-full rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3.5 py-2.5 text-sm text-[var(--cm-text)] placeholder:text-[var(--cm-text-secondary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cm-focus-ring)]";

export function PortalLoginView({ callbackUrl }: { callbackUrl: string }) {
  const { lang } = useCreativeLanguage();
  const dict = CREATIVE_PORTAL_I18N[lang] ?? CREATIVE_PORTAL_I18N.en;
  const router = useRouter();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await signIn("creative-client", {
        redirect: false,
        identifier: identifier.trim(),
        password,
      });
      if (res?.error) {
        setError(dict.auth.invalidCredentials);
      } else {
        router.push(callbackUrl);
        router.refresh();
      }
    } catch {
      setError(dict.auth.invalidCredentials);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <CreativeCard className="p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5 text-center">
          <h1 className="cm-heading text-2xl font-medium text-[var(--cm-text)]">
            {dict.auth.loginTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--cm-text-secondary)]">
            {dict.auth.loginSubtitle}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="cp-identifier" className="block text-xs font-semibold">
              {dict.auth.identifierLabel}
            </label>
            <input
              id="cp-identifier"
              name="username"
              type="text"
              autoComplete="username"
              required
              placeholder={dict.auth.identifierPlaceholder}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className={inputCls}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cp-password" className="block text-xs font-semibold">
              {dict.auth.passwordLabel}
            </label>
            <div className="relative">
              <input
                id="cp-password"
                name="password"
                type={showPw ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${inputCls} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPw((p) => !p)}
                aria-label={showPw ? dict.auth.hidePassword : dict.auth.showPassword}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--cm-text-secondary)] hover:text-[var(--cm-text)] cursor-pointer"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[var(--cm-accent-cyan)] py-2.5 text-sm font-bold text-[var(--cm-accent-cyan-foreground)] disabled:opacity-60 cursor-pointer"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{loading ? dict.auth.loggingIn : dict.auth.loginButton}</span>
          </button>

          <div className="text-center">
            <Link
              href="/video-editor/client-portal/forgot-password"
              className="text-xs font-semibold text-[var(--cm-accent-cyan)] hover:underline"
            >
              {dict.auth.forgotPasswordLink}
            </Link>
          </div>
        </form>
      </CreativeCard>
    </AuthShell>
  );
}

export function PortalSetupView({
  token,
  valid,
  email,
  existingUser,
}: {
  token: string;
  valid: boolean;
  email?: string;
  existingUser?: boolean;
}) {
  const { lang } = useCreativeLanguage();
  const dict = CREATIVE_PORTAL_I18N[lang] ?? CREATIVE_PORTAL_I18N.en;

  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [phone, setPhone] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [channelName, setChannelName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [activatedClientId, setActivatedClientId] = useState<string | null>(null);

  if (!valid) {
    return (
      <AuthShell>
        <CreativeCard className="p-6 sm:p-8 text-center space-y-4">
          <AlertCircle className="h-10 w-10 mx-auto text-rose-500" aria-hidden="true" />
          <h1 className="cm-heading text-xl font-bold">{dict.auth.setupTitle}</h1>
          <p className="text-sm text-[var(--cm-text-secondary)]">{dict.auth.invalidInvite}</p>
          <Link
            href="/video-editor/client-portal/login"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--cm-border)] px-4 py-2 text-xs font-semibold"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {dict.auth.proceedToLogin}
          </Link>
        </CreativeCard>
      </AuthShell>
    );
  }

  if (activatedClientId) {
    return (
      <AuthShell>
        <CreativeCard className="p-6 sm:p-8 text-center space-y-5">
          <CheckCircle2 className="h-12 w-12 mx-auto text-[var(--cm-accent-cyan)]" aria-hidden="true" />
          <h1 className="cm-heading text-2xl font-medium">{dict.auth.setupSuccessTitle}</h1>
          <div className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] p-4 space-y-1">
            <p className="text-xs font-bold uppercase text-[var(--cm-text-secondary)]">
              {dict.auth.yourClientId}
            </p>
            <p className="text-xl font-mono font-medium text-[var(--cm-accent-cyan)]">
              {activatedClientId}
            </p>
          </div>
          <Link
            href="/video-editor/client-portal/login"
            className="inline-flex w-full items-center justify-center rounded-full bg-[var(--cm-accent-cyan)] py-2.5 text-sm font-bold text-[var(--cm-accent-cyan-foreground)]"
          >
            {dict.auth.proceedToLogin}
          </Link>
        </CreativeCard>
      </AuthShell>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!existingUser && password !== confirmPw) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await completeCreativeAccountSetup({
        token,
        fullName,
        password: existingUser ? undefined : password,
        phone,
        businessName,
        channelName,
      });
      if (!res.success || !res.clientId) {
        setError(res.error || "Unable to activate account.");
      } else {
        setActivatedClientId(res.clientId);
      }
    } catch {
      setError("Unable to complete account setup.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <CreativeCard className="p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <h1 className="cm-heading text-2xl font-medium">{dict.auth.setupTitle}</h1>
          <p className="text-xs text-[var(--cm-text-secondary)]">{dict.auth.setupSubtitle}</p>
          {email && (
            <p className="text-xs font-semibold text-[var(--cm-accent-cyan)] pt-1">{email}</p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1">
            <label htmlFor="setup-name" className="block text-xs font-semibold">
              {dict.auth.fullNameLabel}
            </label>
            <input
              id="setup-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputCls}
            />
          </div>

          {!existingUser && (
            <>
              <div className="space-y-1">
                <label htmlFor="setup-pw" className="block text-xs font-semibold">
                  {dict.auth.newPasswordLabel}
                </label>
                <input
                  id="setup-pw"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="setup-cpw" className="block text-xs font-semibold">
                  {dict.auth.confirmPasswordLabel}
                </label>
                <input
                  id="setup-cpw"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  className={inputCls}
                />
              </div>
            </>
          )}

          <div className="space-y-1">
            <label htmlFor="setup-phone" className="block text-xs font-semibold">
              {dict.auth.phoneLabel}
            </label>
            <input
              id="setup-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputCls}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="setup-biz" className="block text-xs font-semibold">
              {dict.auth.businessLabel}
            </label>
            <input
              id="setup-biz"
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className={inputCls}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="setup-ch" className="block text-xs font-semibold">
              {dict.auth.channelLabel}
            </label>
            <input
              id="setup-ch"
              type="text"
              value={channelName}
              onChange={(e) => setChannelName(e.target.value)}
              className={inputCls}
            />
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-500">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[var(--cm-accent-cyan)] py-2.5 text-sm font-bold text-[var(--cm-accent-cyan-foreground)] disabled:opacity-60 cursor-pointer"
          >
            {loading ? dict.auth.activating : dict.auth.activateButton}
          </button>
        </form>
      </CreativeCard>
    </AuthShell>
  );
}

export function PortalForgotPasswordView() {
  const { lang } = useCreativeLanguage();
  const dict = CREATIVE_PORTAL_I18N[lang] ?? CREATIVE_PORTAL_I18N.en;

  const [email, setEmail] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await requestCreativePasswordReset(email);
      setStatusMsg(res.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <CreativeCard className="p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <h1 className="cm-heading text-2xl font-medium">{dict.auth.forgotTitle}</h1>
          <p className="text-xs sm:text-sm text-[var(--cm-text-secondary)]">
            {dict.auth.forgotSubtitle}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputCls}
          />
          {statusMsg && (
            <p className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] p-3 text-xs text-[var(--cm-text)]">
              {statusMsg}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[var(--cm-accent-cyan)] py-2.5 text-sm font-bold text-[var(--cm-accent-cyan-foreground)] cursor-pointer"
          >
            {dict.auth.sendResetButton}
          </button>
        </form>
      </CreativeCard>
    </AuthShell>
  );
}

export function PortalResetPasswordView({ token }: { token: string }) {
  const { lang } = useCreativeLanguage();
  const dict = CREATIVE_PORTAL_I18N[lang] ?? CREATIVE_PORTAL_I18N.en;

  const [newPassword, setNewPassword] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword !== confirmPw) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await completeCreativePasswordReset({ token, newPassword });
      if (!res.success) {
        setError(res.error || "Unable to reset password.");
      } else {
        setDone(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <CreativeCard className="p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <h1 className="cm-heading text-2xl font-medium">{dict.auth.resetTitle}</h1>
          <p className="text-xs sm:text-sm text-[var(--cm-text-secondary)]">
            {dict.auth.resetSubtitle}
          </p>
        </div>

        {done ? (
          <div className="space-y-4">
            <p className="text-sm text-[var(--cm-accent-cyan)]">{dict.auth.resetSuccess}</p>
            <Link
              href="/video-editor/client-portal/login"
              className="inline-flex w-full items-center justify-center rounded-full bg-[var(--cm-accent-cyan)] py-2.5 text-sm font-bold text-[var(--cm-accent-cyan-foreground)]"
            >
              {dict.auth.proceedToLogin}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="password"
              required
              minLength={8}
              placeholder={dict.auth.newPasswordLabel}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={inputCls}
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder={dict.auth.confirmPasswordLabel}
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              className={inputCls}
            />
            {error && <p className="text-xs text-rose-500">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[var(--cm-accent-cyan)] py-2.5 text-sm font-bold text-[var(--cm-accent-cyan-foreground)] cursor-pointer"
            >
              {dict.auth.resetButton}
            </button>
          </form>
        )}
      </CreativeCard>
    </AuthShell>
  );
}
