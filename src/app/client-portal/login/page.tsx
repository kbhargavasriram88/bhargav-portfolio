"use client";

import React, { Suspense, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ShieldCheck } from "lucide-react";

function DevClientLoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawReturn = searchParams.get("returnTo") || "";
  const safeReturnTo =
    rawReturn.startsWith("/") && !rawReturn.startsWith("//")
      ? rawReturn
      : "/client-portal/dashboard";
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [awaitingOtp, setAwaitingOtp] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await signIn("dev-client", {
        redirect: false,
        identifier,
        password,
      });
      if (res?.error) {
        setError("Invalid Client ID / Email or password, or email not yet verified.");
      } else {
        // Attempt to claim any active guest draft from this browser session seamlessly
        try {
          const draftsRes = await fetch("/api/onboarding/drafts").then((r) => r.json());
          const unclaimed = draftsRes?.success
            ? draftsRes.data?.unclaimedGuestDrafts?.[0]
            : null;
          if (unclaimed?._id) {
            await fetch(`/api/onboarding/drafts/${unclaimed._id}/claim`, {
              method: "POST",
            }).catch(() => {});
          }
        } catch {
          // non-blocking
        }
        router.push(safeReturnTo);
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/onboarding/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email: regEmail,
          password: regPassword,
        }),
      }).then((r) => r.json());
      if (res.success) {
        setAwaitingOtp(true);
        setNotice(
          res.data.devVerificationCode
            ? `Account created (${res.data.clientCode}). Dev test OTP: ${res.data.devVerificationCode}`
            : `Verification code sent to ${regEmail}.`
        );
      } else {
        setError(res.error?.message || "Registration failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/onboarding/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: regEmail, code: otpCode }),
      }).then((r) => r.json());
      if (res.success) {
        setNotice(`Email verified! Sign in with ${res.data.clientCode} or ${regEmail}.`);
        setIdentifier(regEmail);
        setAwaitingOtp(false);
      } else {
        setError(res.error?.message || "Verification failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <Card className="w-full max-w-md border-emerald-500/20 shadow-lg">
        <CardHeader className="text-center space-y-1">
          <div className="mx-auto inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5" /> Bhargav Tech Solutions
          </div>
          <CardTitle className="text-2xl font-bold">Development Client Portal</CardTitle>
          <CardDescription>
            Sign in to track requests, quotations, verified payments, documents, and active projects.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && <p className="mb-3 rounded-md bg-destructive/10 p-2.5 text-xs text-destructive">{error}</p>}
          {notice && <p className="mb-3 rounded-md bg-emerald-500/10 p-2.5 text-xs text-emerald-700 dark:text-emerald-300">{notice}</p>}

          <Tabs defaultValue="signin" className="space-y-4">
            <TabsList className="grid grid-cols-2 w-full">
              <TabsTrigger value="signin">Sign In</TabsTrigger>
              <TabsTrigger value="register">Verify / Register</TabsTrigger>
            </TabsList>

            <TabsContent value="signin">
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="identifier">Client ID (DEV-...) or Email</Label>
                  <Input
                    id="identifier"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                  disabled={loading}
                >
                  {loading ? "Signing in..." : "Sign In"}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="register">
              {!awaitingOtp ? (
                <form onSubmit={handleRegister} className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="regEmail">Email Address</Label>
                    <Input id="regEmail" type="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="regPassword">Password (min 8 chars)</Label>
                    <Input id="regPassword" type="password" minLength={8} value={regPassword} onChange={(e) => setRegPassword(e.target.value)} required />
                  </div>
                  <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white" disabled={loading}>
                    {loading ? "Sending code..." : "Create & Verify Account"}
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="otpCode">6-Digit Email Verification Code</Label>
                    <Input id="otpCode" value={otpCode} onChange={(e) => setOtpCode(e.target.value)} required />
                  </div>
                  <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white" disabled={loading}>
                    Verify Email
                  </Button>
                </form>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

export default function DevClientLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">Loading...</div>}>
      <DevClientLoginInner />
    </Suspense>
  );
}
