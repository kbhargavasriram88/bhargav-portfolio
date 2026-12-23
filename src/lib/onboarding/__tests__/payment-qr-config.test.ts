import fs from "fs";
import path from "path";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { Types } from "mongoose";
import {
  MAX_PRIVATE_ASSET_BYTES,
  validatePaymentQrImageBuffer,
} from "@/lib/onboarding/storage";

const mockGetAdminSession = vi.fn();
const mockResolveOnboardingActor = vi.fn();
const mockFindOne = vi.fn();
const mockFind = vi.fn();
const mockQuoteExists = vi.fn();

vi.mock("@/lib/onboarding/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/onboarding/auth")>();
  return {
    ...actual,
    getAdminSession: (...args: unknown[]) => mockGetAdminSession(...args),
    resolveOnboardingActor: (...args: unknown[]) =>
      mockResolveOnboardingActor(...args),
  };
});

vi.mock("@/lib/mongodb", () => ({
  default: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/models/onboarding/payments", () => ({
  PaymentConfigVersion: {
    findOne: (...args: unknown[]) => mockFindOne(...args),
    find: (...args: unknown[]) => mockFind(...args),
    updateMany: vi.fn().mockResolvedValue({}),
    create: vi.fn(),
  },
  OnboardingAsset: {
    findOne: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    deleteOne: vi.fn(),
  },
}));

vi.mock("@/models/onboarding/quotes", () => ({
  QuoteVersion: {
    exists: (...args: unknown[]) => mockQuoteExists(...args),
  },
}));

import * as paymentConfigRoute from "@/app/api/admin/onboarding/payment-config/route";
import * as qrRoute from "@/app/api/admin/onboarding/payment-config/qr/route";
import * as publicQrRoute from "@/app/api/onboarding/payment-qr/route";

describe("Owner-only Admin QR & Payment Config API Authorization", () => {
  const prevOwnerEmail = process.env.OWNER_ADMIN_EMAIL;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.OWNER_ADMIN_EMAIL = "bhargavtech4.0@gmail.com";
  });

  afterEach(() => {
    if (prevOwnerEmail === undefined) {
      delete process.env.OWNER_ADMIN_EMAIL;
    } else {
      process.env.OWNER_ADMIN_EMAIL = prevOwnerEmail;
    }
  });

  it("returns 401 when unauthenticated on GET/POST/PATCH payment-config and POST/DELETE payment-config/qr", async () => {
    mockGetAdminSession.mockResolvedValue(null);

    const getRes = await paymentConfigRoute.GET();
    expect(getRes.status).toBe(401);

    const postRes = await paymentConfigRoute.POST(
      new NextRequest("http://localhost:3000/api/admin/onboarding/payment-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ upiId: "test@upi" }),
      })
    );
    expect(postRes.status).toBe(401);

    const patchRes = await paymentConfigRoute.PATCH(
      new NextRequest("http://localhost:3000/api/admin/onboarding/payment-config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ qrEnabled: false }),
      })
    );
    expect(patchRes.status).toBe(401);

    const qrPostRes = await qrRoute.POST(
      new NextRequest(
        "http://localhost:3000/api/admin/onboarding/payment-config/qr",
        { method: "POST" }
      )
    );
    expect(qrPostRes.status).toBe(401);

    const qrDelRes = await qrRoute.DELETE();
    expect(qrDelRes.status).toBe(401);
  });

  it("returns 403 when authenticated admin email does not match OWNER_ADMIN_EMAIL", async () => {
    mockGetAdminSession.mockResolvedValue({
      userId: new Types.ObjectId().toString(),
      name: "Other Admin",
      email: "other-admin@example.com",
      role: "admin",
    });

    const getRes = await paymentConfigRoute.GET();
    expect(getRes.status).toBe(403);

    const postRes = await paymentConfigRoute.POST(
      new NextRequest("http://localhost:3000/api/admin/onboarding/payment-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ upiId: "test@upi" }),
      })
    );
    expect(postRes.status).toBe(403);

    const patchRes = await paymentConfigRoute.PATCH(
      new NextRequest("http://localhost:3000/api/admin/onboarding/payment-config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ qrEnabled: false }),
      })
    );
    expect(patchRes.status).toBe(403);

    const qrPostRes = await qrRoute.POST(
      new NextRequest(
        "http://localhost:3000/api/admin/onboarding/payment-config/qr",
        { method: "POST" }
      )
    );
    expect(qrPostRes.status).toBe(403);

    const qrDelRes = await qrRoute.DELETE();
    expect(qrDelRes.status).toBe(403);
  });
});

describe("Payment QR image validation", () => {
  it("accepts PNG, JPEG, WEBP and rejects PDF, HTML, SVG, empty, and >5MB buffers", () => {
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const validJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const validWebp = Buffer.from([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    const validPdf = Buffer.from("%PDF-1.7\n1 0 obj\n", "ascii");
    const html = Buffer.from("<html><body>hi</body></html>", "utf8");
    const svg = Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>", "utf8");

    expect(validatePaymentQrImageBuffer(validPng, "image/png")).toMatchObject({
      ok: true,
      extension: "png",
    });
    expect(validatePaymentQrImageBuffer(validJpeg, "image/jpeg")).toMatchObject({
      ok: true,
      extension: "jpg",
    });
    expect(validatePaymentQrImageBuffer(validWebp, "image/webp")).toMatchObject({
      ok: true,
      extension: "webp",
    });

    expect(validatePaymentQrImageBuffer(validPdf, "application/pdf").ok).toBe(false);
    expect(validatePaymentQrImageBuffer(html, "text/html").ok).toBe(false);
    expect(validatePaymentQrImageBuffer(svg, "image/svg+xml").ok).toBe(false);
    expect(validatePaymentQrImageBuffer(Buffer.alloc(0), "image/png").ok).toBe(false);
    expect(
      validatePaymentQrImageBuffer(Buffer.alloc(MAX_PRIVATE_ASSET_BYTES + 1), "image/png").ok
    ).toBe(false);
  });
});

describe("Public/Client Read-Only Step 7 QR Endpoint (/api/onboarding/payment-qr)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns enabled: false when QR is disabled or missing", async () => {
    mockFindOne.mockReturnValue({
      sort: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue({
          enabled: true,
          qrEnabled: false,
          qrAssetId: new Types.ObjectId(),
          upiHandleOrAccountLabel: "bhargav@upi",
          payeeLabel: "Bhargav Tech Solutions",
        }),
      }),
    });

    const res = await publicQrRoute.GET(
      new NextRequest(
        "http://localhost:3000/api/onboarding/payment-qr?referenceCode=WR-20261222-80D014"
      )
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data).toMatchObject({
      enabled: false,
      imageUrl: null,
      upiId: null,
      referenceCode: "WR-20261222-80D014",
    });
  });

  it("returns enabled: false with gatedByQuotation when requireAcceptedQuotation is true and quote is not accepted", async () => {
    const reqId = new Types.ObjectId().toString();
    mockFindOne.mockReturnValue({
      sort: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue({
          enabled: true,
          qrEnabled: true,
          requireAcceptedQuotation: true,
          qrAssetId: new Types.ObjectId(),
          upiHandleOrAccountLabel: "bhargav@upi",
          payeeLabel: "Bhargav Tech Solutions",
        }),
      }),
    });
    mockResolveOnboardingActor.mockResolvedValue({
      role: "development_client",
      clientId: new Types.ObjectId().toString(),
      userId: new Types.ObjectId().toString(),
    });
    mockQuoteExists.mockResolvedValue(null);

    const res = await publicQrRoute.GET(
      new NextRequest(
        `http://localhost:3000/api/onboarding/payment-qr?requestId=${reqId}&referenceCode=WR-20261222-80D014`
      )
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toMatchObject({
      enabled: false,
      gatedByQuotation: true,
      imageUrl: null,
      upiId: null,
    });
  });

  it("returns enabled: true with imageUrl, upiId, and referenceCode when active and configured", async () => {
    const assetId = new Types.ObjectId();
    const updatedAt = new Date("2026-12-22T15:00:00.000Z");
    mockFindOne.mockReturnValue({
      sort: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue({
          enabled: true,
          qrEnabled: true,
          requireAcceptedQuotation: false,
          qrAssetId: assetId,
          qrUpdatedAt: updatedAt,
          upiHandleOrAccountLabel: "bhargavtech@upi",
          payeeLabel: "Bhargav Tech Solutions",
        }),
      }),
    });

    const res = await publicQrRoute.GET(
      new NextRequest(
        "http://localhost:3000/api/onboarding/payment-qr?referenceCode=WR-20261222-80D014"
      )
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data).toMatchObject({
      enabled: true,
      gatedByQuotation: false,
      imageUrl: `/api/onboarding/assets/${assetId.toString()}?v=${updatedAt.getTime()}`,
      upiId: "bhargavtech@upi",
      merchantLabel: "Bhargav Tech Solutions",
      referenceCode: "WR-20261222-80D014",
      updatedAt: updatedAt.toISOString(),
    });
  });
});

describe("Public/Client UI Isolation Guard", () => {
  it("ensures DynamicOnboardingForm and ClientPortalDashboard contain no admin payment-config or QR upload controls", () => {
    const intakePath = path.resolve(
      process.cwd(),
      "src/components/onboarding/DynamicOnboardingForm.tsx"
    );
    const portalPath = path.resolve(
      process.cwd(),
      "src/components/onboarding/ClientPortalDashboard.tsx"
    );

    const intakeCode = fs.readFileSync(intakePath, "utf8");
    const portalCode = fs.readFileSync(portalPath, "utf8");

    expect(intakeCode).not.toContain("/api/admin/onboarding/payment-config");
    expect(intakeCode).not.toContain("qrFile");
    expect(intakeCode).not.toContain("Upload QR");

    expect(portalCode).not.toContain("/api/admin/onboarding/payment-config");
    expect(portalCode).not.toContain("qrFile");
    expect(portalCode).not.toContain("Upload QR");
  });
});
