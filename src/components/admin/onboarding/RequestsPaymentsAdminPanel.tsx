"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertCircle,
  CreditCard,
  ExternalLink,
  FileSpreadsheet,
  QrCode,
  RefreshCw,
  Search,
  Settings2,
  Trash2,
  Upload,
} from "lucide-react";

interface RequestRow {
  _id: string;
  requestCode: string;
  clientCode: string;
  clientName: string;
  email: string;
  phone: string;
  businessName: string;
  projectTitle: string;
  workflowState: string;
  features: string[];
  snapshot?: Record<string, unknown> | null;
  createdAt: string;
}

interface QuoteVersionRow {
  _id: string;
  requestId: string;
  quoteCode: string;
  versionNumber: number;
  state: string;
  pricingSnapshot: {
    finalDevelopmentTotalPaise: number;
    advanceDuePaise: number;
    advancePercentage: number;
    requiresCustomQuote: boolean;
  };
  validUntil: string;
}

interface PaymentEvidenceRow {
  _id: string;
  paymentCode: string;
  requestCode?: string;
  businessName?: string;
  clientCode?: string;
  quoteCode?: string;
  rawReference: string;
  reportedAmountPaise: number;
  verifiedAmountPaise?: number | null;
  proofAssetId?: string | null;
  state: string;
  decisionReason?: string;
}

interface ReceiptRow {
  _id: string;
  receiptCode: string;
  verifiedAmountPaise: number;
  verifiedAt: string;
}

interface PaymentConfigRow {
  _id: string;
  versionNumber: number;
  payeeLabel: string;
  upiHandleOrAccountLabel: string;
  instructionsEn: string;
  instructionsTe?: string;
  qrAssetId?: string | null;
  qrImageUrl?: string | null;
  qrEnabled?: boolean;
  requireAcceptedQuotation?: boolean;
  qrUpdatedAt?: string | null;
  updatedAt?: string | null;
  isPlaceholderTestConfig: boolean;
  enabled: boolean;
}

function formatINR(paise: number | null | undefined): string {
  if (typeof paise !== "number") return "—";
  return `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export function RequestsPaymentsAdminPanel({
  onNotice,
  onError,
}: {
  onNotice: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [quotes, setQuotes] = useState<QuoteVersionRow[]>([]);
  const [evidences, setEvidences] = useState<PaymentEvidenceRow[]>([]);
  const [receipts, setReceipts] = useState<ReceiptRow[]>([]);
  const [configs, setConfigs] = useState<PaymentConfigRow[]>([]);

  // Request search & quote issuance state
  const [reqSearch, setReqSearch] = useState("");
  const [selectedReqId, setSelectedReqId] = useState<string>("");
  const [overrideFeatureKey, setOverrideFeatureKey] = useState("");
  const [overrideAmountInr, setOverrideAmountInr] = useState("");
  const [overrideReason, setOverrideReason] = useState("");
  const [manualDiscountInr, setManualDiscountInr] = useState("");
  const [manualDiscountReason, setManualDiscountReason] = useState("");
  const [advancePct, setAdvancePct] = useState("50");
  const [expiryDays, setExpiryDays] = useState("14");
  const [quoteNotes, setQuoteNotes] = useState("");

  // Payment verification state
  const [verifyBankRefs, setVerifyBankRefs] = useState<Record<string, string>>({});
  const [verifyAmountsInr, setVerifyAmountsInr] = useState<Record<string, string>>({});
  const [paymentReasons, setPaymentReasons] = useState<Record<string, string>>({});

  // Payment config & QR state
  const [activeConfig, setActiveConfig] = useState<PaymentConfigRow | null>(null);
  const [payeeLabel, setPayeeLabel] = useState("Bhargav Tech Solutions");
  const [upiHandle, setUpiHandle] = useState("bhargavtech@upi");
  const [instrEn, setInstrEn] = useState(
    "Scan the UPI QR code and include your request reference."
  );
  const [instrTe, setInstrTe] = useState("");
  const [qrEnabled, setQrEnabled] = useState(true);
  const [requireAcceptedQuotation, setRequireAcceptedQuotation] = useState(false);
  const [isPlaceholderTestConfig, setIsPlaceholderTestConfig] = useState(false);
  const [qrFile, setQrFile] = useState<File | null>(null);
  const qrFileInputRef = useRef<HTMLInputElement | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const [qRes, pRes, cRes] = await Promise.all([
        fetch("/api/admin/onboarding/quotes").then((r) => r.json()),
        fetch("/api/admin/onboarding/payments").then((r) => r.json()),
        fetch("/api/admin/onboarding/payment-config").then((r) => r.json()),
      ]);
      if (!qRes.success || !pRes.success || !cRes.success) {
        setLoadFailed(true);
        onError(qRes.error?.message || pRes.error?.message || cRes.error?.message || "Failed to load operations data.");
        return;
      }
      setRequests(qRes.data.requests || []);
      setQuotes(qRes.data.quoteVersions || []);
      setEvidences(pRes.data.evidences || []);
      setReceipts(pRes.data.receipts || []);
      const loadedConfigs: PaymentConfigRow[] = cRes.data.configs || [];
      setConfigs(loadedConfigs);
      const active: PaymentConfigRow | null =
        cRes.data.activeConfig || loadedConfigs.find((c) => c.enabled) || null;
      setActiveConfig(active);
      if (active) {
        setPayeeLabel(active.payeeLabel || "Bhargav Tech Solutions");
        setUpiHandle(active.upiHandleOrAccountLabel || "");
        setInstrEn(active.instructionsEn || "");
        setInstrTe(active.instructionsTe || "");
        setQrEnabled(active.qrEnabled !== false);
        setRequireAcceptedQuotation(Boolean(active.requireAcceptedQuotation));
        setIsPlaceholderTestConfig(Boolean(active.isPlaceholderTestConfig));
      }
    } catch {
      setLoadFailed(true);
      onError("Network error while loading requests and payments.");
    } finally {
      setLoading(false);
    }
  }, [onError]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const issueQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReqId) return;
    setBusy(true);
    try {
      const manualLineOverrides =
        overrideFeatureKey.trim() && overrideAmountInr
          ? [
              {
                featureKey: overrideFeatureKey.trim().toLowerCase(),
                amountPaise: Math.round(Number(overrideAmountInr) * 100),
                reason: overrideReason.trim() || "Admin custom scope rate",
              },
            ]
          : [];
      const manualDiscount =
        manualDiscountInr && Number(manualDiscountInr) > 0
          ? {
              amountPaise: Math.round(Number(manualDiscountInr) * 100),
              reason: manualDiscountReason.trim() || "Admin commercial discount",
            }
          : null;

      const res = await fetch("/api/admin/onboarding/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: selectedReqId,
          manualLineOverrides,
          manualDiscount,
          advancePercentage: Number(advancePct) || 50,
          expiryDays: Number(expiryDays) || 14,
          adminNotes: quoteNotes.trim(),
          issueImmediately: true,
        }),
      }).then((r) => r.json());

      if (res.success) {
        onNotice(
          `Issued quotation ${res.data.quotation.quoteCode} v${res.data.quoteVersion.versionNumber}.`
        );
        setOverrideFeatureKey("");
        setOverrideAmountInr("");
        setOverrideReason("");
        setManualDiscountInr("");
        setManualDiscountReason("");
        setQuoteNotes("");
        await loadAll();
      } else {
        onError(res.error?.message || "Failed to issue quotation.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handlePaymentAction = async (
    ev: PaymentEvidenceRow,
    action: "verify" | "reject" | "mark_under_review" | "reverse"
  ) => {
    setBusy(true);
    try {
      const body: Record<string, unknown> = { action, evidenceId: ev._id };
      if (action === "verify") {
        const amtInr = verifyAmountsInr[ev._id] ?? String(ev.reportedAmountPaise / 100);
        body.verifiedAmountPaise = Math.round(Number(amtInr) * 100);
        body.verifiedBankReference = (verifyBankRefs[ev._id] || ev.rawReference || "").trim();
        body.decisionReason = paymentReasons[ev._id] || "Verified against test statement";
      } else if (action === "reject") {
        body.decisionReason = (paymentReasons[ev._id] || "Proof did not match advance amount").trim();
      } else if (action === "reverse") {
        body.reversalReason = (paymentReasons[ev._id] || "Payment reversal audit correction").trim();
      } else {
        body.decisionReason = paymentReasons[ev._id] || "Under manual verification";
      }

      const res = await fetch("/api/admin/onboarding/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }).then((r) => r.json());

      if (res.success) {
        if (action === "verify") {
          onNotice(`Payment ${ev.paymentCode} verified. Receipt ${res.data.receipt?.receiptCode || ""} issued.`);
        } else if (action === "reverse") {
          onNotice(
            `Payment ${ev.paymentCode} reversed.${res.data.projectPlacedOnHold ? " Linked project automatically placed ON_HOLD." : ""}`
          );
        } else {
          onNotice(`Payment ${ev.paymentCode} updated (${action}).`);
        }
        await loadAll();
      } else {
        onError(res.error?.message || "Payment action failed.");
      }
    } finally {
      setBusy(false);
    }
  };

  const savePaymentConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/onboarding/payment-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payeeLabel,
          upiHandleOrAccountLabel: upiHandle,
          instructionsEn: instrEn,
          instructionsTe: instrTe,
          qrEnabled,
          requireAcceptedQuotation,
          isPlaceholderTestConfig,
          enabled: true,
        }),
      }).then((r) => r.json());
      if (res.success) {
        onNotice(`Saved payment QR & config v${res.data.config.versionNumber}.`);
        await loadAll();
      } else {
        onError(res.error?.message || "Failed to save payment config.");
      }
    } finally {
      setBusy(false);
    }
  };

  const toggleQrSetting = async (patch: {
    qrEnabled?: boolean;
    requireAcceptedQuotation?: boolean;
  }) => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/onboarding/payment-config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      }).then((r) => r.json());
      if (res.success) {
        onNotice("Payment QR visibility settings updated.");
        await loadAll();
      } else {
        onError(res.error?.message || "Failed to update QR settings.");
      }
    } finally {
      setBusy(false);
    }
  };

  const uploadQrImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrFile) {
      onError("Please select a PNG, JPG, or WebP QR image file first.");
      return;
    }
    if (!["image/png", "image/jpeg", "image/webp"].includes(qrFile.type)) {
      onError("Unsupported file type. Only PNG, JPG, or WebP images are allowed.");
      return;
    }
    if (qrFile.size > 5 * 1024 * 1024) {
      onError("QR image exceeds the 5 MB limit.");
      return;
    }

    setBusy(true);
    try {
      const formData = new FormData();
      formData.append("qrFile", qrFile);
      const res = await fetch("/api/admin/onboarding/payment-config/qr", {
        method: "POST",
        body: formData,
      }).then((r) => r.json());
      if (res.success) {
        onNotice("Payment QR image uploaded and published.");
        setQrFile(null);
        if (qrFileInputRef.current) qrFileInputRef.current.value = "";
        await loadAll();
      } else {
        onError(res.error?.message || "Failed to upload QR image.");
      }
    } finally {
      setBusy(false);
    }
  };

  const removeQrImage = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/onboarding/payment-config/qr", {
        method: "DELETE",
      }).then((r) => r.json());
      if (res.success) {
        onNotice("Payment QR image removed.");
        await loadAll();
      } else {
        onError(res.error?.message || "Failed to remove QR image.");
      }
    } finally {
      setBusy(false);
    }
  };

  const filteredRequests = requests.filter((r) => {
    const q = reqSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      r.requestCode.toLowerCase().includes(q) ||
      r.businessName.toLowerCase().includes(q) ||
      r.clientCode.toLowerCase().includes(q) ||
      r.clientName.toLowerCase().includes(q)
    );
  });

  const selectedReq = requests.find((r) => r._id === selectedReqId) || null;

  if (loadFailed) {
    return (
      <Card className="border-destructive/40">
        <CardContent className="pt-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm text-destructive">
            <AlertCircle className="w-4 h-4" />
            <span>Failed to load requests, quotations, or payments.</span>
          </div>
          <Button size="sm" variant="outline" onClick={loadAll}>
            <RefreshCw className="w-4 h-4 mr-1" /> Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Tabs defaultValue="requests" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="requests" className="gap-1.5">
            <FileSpreadsheet className="w-3.5 h-3.5" /> Requests &amp; Quotes ({requests.length})
          </TabsTrigger>
          <TabsTrigger value="payments" className="gap-1.5">
            <CreditCard className="w-3.5 h-3.5" /> Payment Verification ({evidences.length})
          </TabsTrigger>
          <TabsTrigger value="payment-config" className="gap-1.5">
            <Settings2 className="w-3.5 h-3.5" /> Payment QR &amp; Config ({configs.length})
          </TabsTrigger>
        </TabsList>
        <Button size="sm" variant="outline" onClick={loadAll} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-1 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      {/* REQUESTS & QUOTES */}
      <TabsContent value="requests" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Dynamic Website Requests &amp; Quotation Issuance</CardTitle>
            <CardDescription>
              Search by human reference code, inspect submitted scope, resolve custom-priced lines, and issue or supersede versioned quotations.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Search REQ-..., client ID, or business..."
                value={reqSearch}
                onChange={(e) => setReqSearch(e.target.value)}
              />
            </div>

            {filteredRequests.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No dynamic website requests submitted yet. Verified clients submit from /request-website.
              </p>
            ) : (
              <div className="space-y-2">
                {filteredRequests.map((r) => {
                  const reqQuotes = quotes.filter((qv) => String(qv.requestId) === r._id);
                  const isSel = selectedReqId === r._id;
                  return (
                    <div
                      key={r._id}
                      className={`rounded-lg border p-3.5 space-y-2 ${isSel ? "border-emerald-500 bg-emerald-500/5" : ""}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-sm">
                            {r.businessName || r.projectTitle}{" "}
                            <span className="font-mono text-xs text-emerald-700 dark:text-emerald-400">
                              ({r.requestCode})
                            </span>
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {r.clientName} ({r.clientCode || r.email}) • {r.features.length} feature(s)
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge>{r.workflowState}</Badge>
                          <Button
                            size="sm"
                            variant={isSel ? "default" : "outline"}
                            onClick={() => setSelectedReqId(isSel ? "" : r._id)}
                          >
                            {isSel ? "Close Quote Editor" : "Inspect / Issue Quote"}
                          </Button>
                        </div>
                      </div>

                      {reqQuotes.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {reqQuotes.map((qv) => (
                            <span key={qv._id} className="inline-flex items-center gap-1.5 rounded border bg-background px-2 py-1 text-xs">
                              <strong className="font-mono">{qv.quoteCode} v{qv.versionNumber}</strong>
                              <span>{formatINR(qv.pricingSnapshot.finalDevelopmentTotalPaise)}</span>
                              <Badge variant={qv.state === "ACCEPTED" ? "default" : "secondary"} className="text-[10px]">
                                {qv.state}
                              </Badge>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {selectedReq && (
              <form onSubmit={issueQuote} className="rounded-lg border border-emerald-500/30 bg-card p-4 space-y-3">
                <h4 className="font-semibold text-sm">
                  Issue / Supersede Quotation for {selectedReq.requestCode} — {selectedReq.businessName}
                </h4>
                <div className="text-xs text-muted-foreground">
                  <strong>Selected Features:</strong> {selectedReq.features.join(", ") || "None selected"}
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Custom Line Override Feature Key (optional)</Label>
                    <Input placeholder="e.g. lms_portal" value={overrideFeatureKey} onChange={(e) => setOverrideFeatureKey(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Override Amount (₹ INR)</Label>
                    <Input type="number" value={overrideAmountInr} onChange={(e) => setOverrideAmountInr(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Override Reason</Label>
                    <Input placeholder="Custom LMS scope" value={overrideReason} onChange={(e) => setOverrideReason(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Manual Discount (₹ INR, optional)</Label>
                    <Input type="number" value={manualDiscountInr} onChange={(e) => setManualDiscountInr(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Discount Reason (required if discount &gt; 0)</Label>
                    <Input value={manualDiscountReason} onChange={(e) => setManualDiscountReason(e.target.value)} />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Advance %</Label>
                      <Input type="number" min={1} max={100} value={advancePct} onChange={(e) => setAdvancePct(e.target.value)} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Validity (Days)</Label>
                      <Input type="number" min={1} max={90} value={expiryDays} onChange={(e) => setExpiryDays(e.target.value)} />
                    </div>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Admin Notes</Label>
                  <Textarea rows={2} value={quoteNotes} onChange={(e) => setQuoteNotes(e.target.value)} />
                </div>
                <div className="flex justify-end">
                  <Button type="submit" size="sm" disabled={busy} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                    Issue New Quotation Version
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* PAYMENT VERIFICATION */}
      <TabsContent value="payments" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Manual Advance Payment Evidence Queue</CardTitle>
            <CardDescription>
              Verify synthetic UAT payment proofs to issue immutable receipts. Reversing a verified payment automatically places any linked active project ON_HOLD.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {evidences.length === 0 ? (
              <p className="text-sm text-muted-foreground">No payment evidence submitted yet.</p>
            ) : (
              evidences.map((ev) => (
                <div key={ev._id} className="rounded-lg border p-3.5 space-y-2.5 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-mono font-semibold text-xs">
                        {ev.paymentCode} • {ev.requestCode} • {ev.quoteCode} • {ev.clientCode}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        UTR/Ref: <strong>{ev.rawReference}</strong> • Reported: <strong>{formatINR(ev.reportedAmountPaise)}</strong>
                        {ev.verifiedAmountPaise ? ` • Verified: ${formatINR(ev.verifiedAmountPaise)}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {ev.proofAssetId && (
                        <a
                          href={`/api/onboarding/assets/${ev.proofAssetId}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center rounded border px-2 py-1 text-xs hover:bg-muted"
                        >
                          <ExternalLink className="w-3 h-3 mr-1" /> Proof File
                        </a>
                      )}
                      <Badge variant={ev.state === "VERIFIED" ? "default" : "secondary"}>{ev.state}</Badge>
                    </div>
                  </div>

                  {(ev.state === "SUBMITTED" || ev.state === "UNDER_REVIEW") && (
                    <div className="grid gap-2 sm:grid-cols-3 pt-2 border-t">
                      <Input
                        className="h-8 text-xs"
                        placeholder="Verified Bank Ref"
                        value={verifyBankRefs[ev._id] ?? ev.rawReference}
                        onChange={(e) => setVerifyBankRefs({ ...verifyBankRefs, [ev._id]: e.target.value })}
                      />
                      <Input
                        className="h-8 text-xs"
                        type="number"
                        placeholder="Verified INR"
                        value={verifyAmountsInr[ev._id] ?? String(ev.reportedAmountPaise / 100)}
                        onChange={(e) => setVerifyAmountsInr({ ...verifyAmountsInr, [ev._id]: e.target.value })}
                      />
                      <Input
                        className="h-8 text-xs"
                        placeholder="Decision / audit note"
                        value={paymentReasons[ev._id] ?? ""}
                        onChange={(e) => setPaymentReasons({ ...paymentReasons, [ev._id]: e.target.value })}
                      />
                      <div className="sm:col-span-3 flex flex-wrap gap-2">
                        <Button size="sm" className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white" disabled={busy} onClick={() => handlePaymentAction(ev, "verify")}>
                          Verify &amp; Issue Receipt
                        </Button>
                        {ev.state === "SUBMITTED" && (
                          <Button size="sm" variant="outline" className="h-8" disabled={busy} onClick={() => handlePaymentAction(ev, "mark_under_review")}>
                            Mark Under Review
                          </Button>
                        )}
                        <Button size="sm" variant="ghost" className="h-8 text-destructive" disabled={busy} onClick={() => handlePaymentAction(ev, "reject")}>
                          Reject
                        </Button>
                      </div>
                    </div>
                  )}

                  {ev.state === "VERIFIED" && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t">
                      <Input
                        className="h-8 text-xs max-w-xs"
                        placeholder="Reversal reason (required)..."
                        value={paymentReasons[ev._id] ?? ""}
                        onChange={(e) => setPaymentReasons({ ...paymentReasons, [ev._id]: e.target.value })}
                      />
                      <Button size="sm" variant="outline" className="h-8 text-destructive border-destructive/40" disabled={busy} onClick={() => handlePaymentAction(ev, "reverse")}>
                        Reverse Payment (Audit)
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}

            {receipts.length > 0 && (
              <div className="pt-3 border-t space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Immutable Verified Receipts ({receipts.length})
                </h4>
                {receipts.map((rcp) => (
                  <div key={rcp._id} className="flex justify-between rounded border px-3 py-2 text-xs">
                    <span className="font-mono font-medium">{rcp.receiptCode}</span>
                    <span>
                      <strong>{formatINR(rcp.verifiedAmountPaise)}</strong> • {new Date(rcp.verifiedAt).toLocaleDateString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* PAYMENT QR & CONFIG */}
      <TabsContent value="payment-config" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Owner-Only Payment QR &amp; UPI Configuration</CardTitle>
            <CardDescription>
              Upload and manage the UPI payment QR image, UPI ID, merchant label, and Step 7 / quotation-gate visibility. Only owner-authenticated admin requests can modify these settings.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* QR Upload & Preview Card */}
            <div className="rounded-lg border p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <QrCode className="w-4 h-4 text-emerald-600" />
                  <span>Active Payment QR Asset</span>
                </div>
                {activeConfig?.qrUpdatedAt || activeConfig?.updatedAt ? (
                  <span className="text-xs text-muted-foreground">
                    Updated:{" "}
                    {new Date(
                      activeConfig.qrUpdatedAt || activeConfig.updatedAt || ""
                    ).toLocaleString("en-IN")}
                  </span>
                ) : null}
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="w-32 h-32 shrink-0 aspect-square rounded-lg border bg-white p-1.5 flex items-center justify-center overflow-hidden">
                  {activeConfig?.qrImageUrl ? (
                    <img
                      src={activeConfig.qrImageUrl}
                      alt="Active Payment QR Preview"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span className="text-[11px] text-center text-muted-foreground px-2">
                      No QR image uploaded
                    </span>
                  )}
                </div>

                <form onSubmit={uploadQrImage} className="flex-1 space-y-3 w-full">
                  <div className="space-y-1">
                    <Label htmlFor="admin_qr_file" className="text-xs">
                      Upload / Replace QR Image (PNG, JPG, WebP — max 5 MB)
                    </Label>
                    <Input
                      id="admin_qr_file"
                      ref={qrFileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => setQrFile(e.target.files?.[0] || null)}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="submit"
                      size="sm"
                      disabled={busy || !qrFile}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      <Upload className="w-3.5 h-3.5 mr-1.5" />
                      {activeConfig?.qrImageUrl ? "Replace QR Image" : "Upload QR Image"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy || !activeConfig?.qrImageUrl}
                      onClick={removeQrImage}
                      className="text-destructive border-destructive/40"
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                      Clear / Remove QR
                    </Button>
                  </div>
                </form>
              </div>

              {/* Quick Toggles */}
              <div className="grid gap-3 sm:grid-cols-2 pt-3 border-t text-xs">
                <label className="flex items-center justify-between gap-3 rounded-md border px-3 py-2.5 cursor-pointer">
                  <div>
                    <p className="font-medium">Show Payment QR Card on Step 7</p>
                    <p className="text-muted-foreground">
                      Toggle `qrEnabled` on or off without removing the image.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={qrEnabled}
                    disabled={busy}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setQrEnabled(next);
                      toggleQrSetting({ qrEnabled: next });
                    }}
                  />
                </label>

                <label className="flex items-center justify-between gap-3 rounded-md border px-3 py-2.5 cursor-pointer">
                  <div>
                    <p className="font-medium">Require Accepted Quotation Gate</p>
                    <p className="text-muted-foreground">
                      Off = visible immediately on Step 7; On = hidden until quote is accepted.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={requireAcceptedQuotation}
                    disabled={busy}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setRequireAcceptedQuotation(next);
                      toggleQrSetting({ requireAcceptedQuotation: next });
                    }}
                  />
                </label>
              </div>
            </div>

            {/* Merchant & UPI Form */}
            <form onSubmit={savePaymentConfig} className="space-y-3 rounded-lg border p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="admin_upi_id">UPI ID *</Label>
                  <Input
                    id="admin_upi_id"
                    value={upiHandle}
                    onChange={(e) => setUpiHandle(e.target.value)}
                    placeholder="merchant@upi"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="admin_merchant_label">Merchant / Payee Label (Optional)</Label>
                  <Input
                    id="admin_merchant_label"
                    value={payeeLabel}
                    onChange={(e) => setPayeeLabel(e.target.value)}
                    placeholder="Bhargav Tech Solutions"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="admin_instr_en">Instructions (English)</Label>
                  <Textarea
                    id="admin_instr_en"
                    rows={2}
                    value={instrEn}
                    onChange={(e) => setInstrEn(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="admin_instr_te">Instructions (Telugu)</Label>
                  <Textarea
                    id="admin_instr_te"
                    rows={2}
                    value={instrTe}
                    onChange={(e) => setInstrTe(e.target.value)}
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPlaceholderTestConfig}
                  onChange={(e) => setIsPlaceholderTestConfig(e.target.checked)}
                />
                <span>Mark this version as Test Placeholder Config</span>
              </label>
              <Button type="submit" size="sm" disabled={busy} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                Save New Payment Config Version
              </Button>
            </form>

            {configs.length > 0 && (
              <div className="space-y-2">
                {configs.map((cfg) => (
                  <div key={cfg._id} className="flex flex-wrap items-center justify-between gap-2 rounded border px-3 py-2 text-xs">
                    <div>
                      <p className="font-semibold">
                        v{cfg.versionNumber} — {cfg.payeeLabel} ({cfg.upiHandleOrAccountLabel})
                      </p>
                      <p className="text-muted-foreground">{cfg.instructionsEn}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {cfg.qrAssetId && <Badge variant="outline">QR IMAGE</Badge>}
                      <Badge variant="outline">
                        {cfg.qrEnabled !== false ? "QR ON" : "QR OFF"}
                      </Badge>
                      <Badge variant="outline">
                        {cfg.requireAcceptedQuotation ? "GATED" : "IMMEDIATE"}
                      </Badge>
                      {cfg.isPlaceholderTestConfig && <Badge variant="outline">TEST PLACEHOLDER</Badge>}
                      <Badge variant={cfg.enabled ? "default" : "secondary"}>{cfg.enabled ? "ACTIVE" : "INACTIVE"}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
