import fs from "fs";
import path from "path";
import { describe, it, expect, vi } from "vitest";
import { NextRequest } from "next/server";

// Mock next-auth session as unauthenticated to verify strict 401 (never 404 or 200)
vi.mock("@/lib/onboarding/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/onboarding/auth")>();
  return {
    ...actual,
    getAdminSession: vi.fn().mockResolvedValue(null),
  };
});

import * as catalogAdmin from "@/app/api/admin/onboarding/catalog/route";
import * as couponsAdmin from "@/app/api/admin/onboarding/coupons/route";
import * as disclosuresAdmin from "@/app/api/admin/onboarding/disclosures/route";
import * as templatesAdmin from "@/app/api/admin/onboarding/document-templates/route";
import * as documentsAdmin from "@/app/api/admin/onboarding/documents/route";
import * as paymentConfigAdmin from "@/app/api/admin/onboarding/payment-config/route";
import * as paymentsAdmin from "@/app/api/admin/onboarding/payments/route";
import * as pricingAdmin from "@/app/api/admin/onboarding/pricing/route";
import * as projectsAdmin from "@/app/api/admin/onboarding/projects/route";
import * as questionnairesAdmin from "@/app/api/admin/onboarding/questionnaires/route";
import * as quotesAdmin from "@/app/api/admin/onboarding/quotes/route";
import * as taxonomyAdmin from "@/app/api/admin/onboarding/taxonomy/route";
import * as draftById from "@/app/api/onboarding/drafts/[id]/route";

describe("UAT Regression — Defect 1: All 12 admin onboarding API handlers enforce 401 (never 404)", () => {
  const adminRoutes = [
    { name: "/api/admin/onboarding/catalog", mod: catalogAdmin },
    { name: "/api/admin/onboarding/coupons", mod: couponsAdmin },
    { name: "/api/admin/onboarding/disclosures", mod: disclosuresAdmin },
    { name: "/api/admin/onboarding/document-templates", mod: templatesAdmin },
    { name: "/api/admin/onboarding/documents", mod: documentsAdmin },
    { name: "/api/admin/onboarding/payment-config", mod: paymentConfigAdmin },
    { name: "/api/admin/onboarding/payments", mod: paymentsAdmin },
    { name: "/api/admin/onboarding/pricing", mod: pricingAdmin },
    { name: "/api/admin/onboarding/projects", mod: projectsAdmin },
    { name: "/api/admin/onboarding/questionnaires", mod: questionnairesAdmin },
    { name: "/api/admin/onboarding/quotes", mod: quotesAdmin },
    { name: "/api/admin/onboarding/taxonomy", mod: taxonomyAdmin },
  ];

  it("exports GET and POST on every admin onboarding route and returns 401 UNAUTHORIZED without admin session", async () => {
    for (const r of adminRoutes) {
      expect(typeof r.mod.GET, `${r.name} missing GET`).toBe("function");
      expect(typeof r.mod.POST, `${r.name} missing POST`).toBe("function");

      const getReq = new NextRequest(`http://localhost:3000${r.name}`, { method: "GET" });
      const getRes = await (r.mod.GET as (req: NextRequest) => Promise<Response>)(getReq);
      expect(getRes.status, `GET ${r.name} expected 401`).toBe(401);
      const getBody = await getRes.json();
      expect(getBody.error?.code).toBe("UNAUTHORIZED");

      const postReq = new NextRequest(`http://localhost:3000${r.name}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const postRes = await r.mod.POST(postReq);
      expect(postRes.status, `POST ${r.name} expected 401`).toBe(401);
    }
  });
});

describe("UAT Regression — Defect 2: Draft [id] route exports & Next.js route registration", () => {
  it("exports GET, PATCH, DELETE on /api/onboarding/drafts/[id] and validates ObjectId cleanly", async () => {
    expect(typeof draftById.GET).toBe("function");
    expect(typeof draftById.PATCH).toBe("function");
    expect(typeof draftById.DELETE).toBe("function");

    const badIdReq = new NextRequest("http://localhost:3000/api/onboarding/drafts/not-an-objectid", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expectedRevision: 1 }),
    });
    const res = await draftById.PATCH(badIdReq, {
      params: Promise.resolve({ id: "not-an-objectid" }),
    });
    expect(res.status).toBe(404);
    const json = await res.json();
    expect(json.error?.code).toBe("NOT_FOUND");
  });

  it("registers all 12 admin onboarding routes and dynamic draft/quote/document routes in .next/types/routes.d.ts", () => {
    const routesFile = path.resolve(process.cwd(), ".next/types/routes.d.ts");
    expect(fs.existsSync(routesFile)).toBe(true);
    const content = fs.readFileSync(routesFile, "utf8");

    const requiredRoutes = [
      '"/api/admin/onboarding/catalog"',
      '"/api/admin/onboarding/taxonomy"',
      '"/api/admin/onboarding/pricing"',
      '"/api/admin/onboarding/coupons"',
      '"/api/admin/onboarding/disclosures"',
      '"/api/admin/onboarding/document-templates"',
      '"/api/admin/onboarding/documents"',
      '"/api/admin/onboarding/projects"',
      '"/api/admin/onboarding/quotes"',
      '"/api/admin/onboarding/payments"',
      '"/api/admin/onboarding/payment-config"',
      '"/api/admin/onboarding/questionnaires"',
      '"/api/onboarding/drafts/[id]"',
      '"/api/onboarding/drafts/[id]/claim"',
      '"/api/onboarding/quotes/versions/[versionId]/accept"',
      '"/api/onboarding/quotes/versions/[versionId]/payment-instructions"',
      '"/api/onboarding/documents/versions/[versionId]/approve"',
      '"/api/onboarding/documents/versions/[versionId]/download"',
    ];

    for (const r of requiredRoutes) {
      expect(content.includes(r), `Route missing from routes.d.ts: ${r}`).toBe(true);
    }
  });
});

describe("UAT Regression — Defect 3: Zero deprecated Mongoose { new: true } in onboarding & rate-limit code", () => {
  it("contains no deprecated `new: true` option in onboarding APIs, services, or rate limiter", () => {
    const dirsToScan = [
      path.resolve(process.cwd(), "src/app/api/onboarding"),
      path.resolve(process.cwd(), "src/app/api/admin/onboarding"),
      path.resolve(process.cwd(), "src/lib/onboarding"),
    ];

    const collectTs = (dir: string): string[] => {
      const out: string[] = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name === "__tests__") continue;
          out.push(...collectTs(full));
        } else if (entry.name.endsWith(".ts")) {
          out.push(full);
        }
      }
      return out;
    };

    const files = [
      ...dirsToScan.flatMap(collectTs),
      path.resolve(process.cwd(), "src/lib/creative/rate-limit.ts"),
    ];

    for (const file of files) {
      const text = fs.readFileSync(file, "utf8");
      expect(
        /\{\s*[^}]*\bnew:\s*true\b/.test(text),
        `Deprecated Mongoose { new: true } found in ${file}`
      ).toBe(false);
    }
  });
});
