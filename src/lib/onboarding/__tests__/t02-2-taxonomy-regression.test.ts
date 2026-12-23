import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { Types } from "mongoose";

const validAdminId = new Types.ObjectId().toString();
const validCategoryId = new Types.ObjectId().toString();
const createdTypeId = new Types.ObjectId();

const mockCategoryFindById = vi.fn();
const mockTypeCreate = vi.fn();
const mockTypeFindByIdAndUpdate = vi.fn();
const mockActivityRecord = vi.fn().mockResolvedValue(undefined);

vi.mock("@/lib/onboarding/auth", () => ({
  getAdminSession: vi.fn().mockResolvedValue({
    userId: validAdminId,
    name: "Test Admin",
    email: "admin@example.test",
    role: "admin",
  }),
}));

vi.mock("@/lib/mongodb", () => ({
  default: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/onboarding/api-helpers", async () => {
  const actual = await vi.importActual<typeof import("@/lib/onboarding/api-helpers")>(
    "@/lib/onboarding/api-helpers"
  );
  return {
    ...actual,
    recordActivityEvent: (...args: unknown[]) => mockActivityRecord(...args),
  };
});

vi.mock("@/models/onboarding/taxonomy", () => ({
  BusinessCategory: {
    find: vi.fn(),
    findById: (...args: unknown[]) => mockCategoryFindById(...args),
    findByIdAndUpdate: vi.fn(),
    create: vi.fn(),
    findOne: vi.fn(),
  },
  BusinessType: {
    find: vi.fn(),
    findById: vi.fn(),
    findByIdAndUpdate: (...args: unknown[]) => mockTypeFindByIdAndUpdate(...args),
    create: (...args: unknown[]) => mockTypeCreate(...args),
    findOne: vi.fn(),
  },
  QuestionnaireVersion: {
    exists: vi.fn(),
    create: vi.fn(),
  },
}));

function makeReq(body: Record<string, unknown>) {
  return new NextRequest("http://localhost:3000/api/admin/onboarding/taxonomy", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("T02.2 Taxonomy Business Type Creation Regression Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCategoryFindById.mockReturnValue({
      lean: vi.fn().mockResolvedValue({ _id: validCategoryId, key: "creative-media" }),
    });
    mockTypeCreate.mockImplementation(async (doc: Record<string, unknown>) => ({
      ...doc,
      _id: createdTypeId,
    }));
  });

  it("creates a valid business type with omitted description and Telugu label (201)", async () => {
    const { POST } = await import("@/app/api/admin/onboarding/taxonomy/route");
    const res = await POST(
      makeReq({
        action: "upsert_type",
        categoryId: validCategoryId,
        key: "photography-studio",
        name: { en: "Photography Studio", te: "ఫోటోగ్రఫీ స్టూడియో" },
        sortOrder: 1,
        requiresCustomDetails: false,
        isOther: false,
        defaultTemplateKey: "COMPACT_PROPOSAL",
      })
    );
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.type.key).toBe("photography-studio");
    expect(json.data.type.description).toEqual({ en: "", te: "" });
  });

  it("creates a valid business type even when empty description object { en: '', te: '' } is sent (201)", async () => {
    const { POST } = await import("@/app/api/admin/onboarding/taxonomy/route");
    const res = await POST(
      makeReq({
        action: "upsert_type",
        categoryId: validCategoryId,
        key: "photography-studio",
        name: { en: "Photography Studio", te: "ఫోటోగ్రఫీ స్టూడియో" },
        description: { en: "", te: "" },
        sortOrder: 1,
      })
    );
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.success).toBe(true);
  });

  it("returns 404 when parent category does not exist", async () => {
    mockCategoryFindById.mockReturnValue({
      lean: vi.fn().mockResolvedValue(null),
    });
    const { POST } = await import("@/app/api/admin/onboarding/taxonomy/route");
    const res = await POST(
      makeReq({
        action: "upsert_type",
        categoryId: new Types.ObjectId().toString(),
        key: "photography-studio",
        name: { en: "Photography Studio", te: "" },
        sortOrder: 1,
      })
    );
    expect(res.status).toBe(404);
    const json = await res.json();
    expect(json.error.code).toBe("NOT_FOUND");
  });

  it("returns 409 conflict with actionable message on duplicate slug", async () => {
    const dupErr = Object.assign(new Error("E11000 duplicate key"), {
      code: 11000,
      keyValue: { key: "photography-studio" },
    });
    mockTypeCreate.mockRejectedValueOnce(dupErr);

    const { POST } = await import("@/app/api/admin/onboarding/taxonomy/route");
    const res = await POST(
      makeReq({
        action: "upsert_type",
        categoryId: validCategoryId,
        key: "photography-studio",
        name: { en: "Photography Studio", te: "" },
        sortOrder: 1,
      })
    );
    expect(res.status).toBe(409);
    const json = await res.json();
    expect(json.error.code).toBe("CONFLICT");
    expect(json.error.message).toContain("photography-studio");
  });

  it("returns 400 with exact failing field path on invalid payload", async () => {
    const { POST } = await import("@/app/api/admin/onboarding/taxonomy/route");
    const res = await POST(
      makeReq({
        action: "upsert_type",
        categoryId: validCategoryId,
        key: "Invalid Slug!",
        name: { en: "", te: "" },
        sortOrder: 1,
      })
    );
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error.code).toBe("VALIDATION_ERROR");
    expect(json.error.message).toContain("key:");
    expect(json.error.message).toContain("name.en:");
  });

  it("real Mongoose BusinessType & BusinessCategory schemas accept omitted and empty descriptions", async () => {
    const actualTaxonomy = await vi.importActual<typeof import("@/models/onboarding/taxonomy")>(
      "@/models/onboarding/taxonomy"
    );

    const cat = new actualTaxonomy.BusinessCategory({
      key: "creative-media",
      name: { en: "Creative & Media", te: "" },
      sortOrder: 1,
      status: "DRAFT",
    });
    await expect(cat.validate()).resolves.toBeUndefined();

    const btOmitted = new actualTaxonomy.BusinessType({
      categoryId: cat._id,
      key: "photography-studio",
      name: { en: "Photography Studio", te: "ఫోటోగ్రఫీ స్టూడియో" },
      sortOrder: 1,
      isOther: false,
      requiresCustomDetails: false,
      defaultTemplateKey: "COMPACT_PROPOSAL",
      status: "DRAFT",
    });
    await expect(btOmitted.validate()).resolves.toBeUndefined();
    expect(btOmitted.description.en).toBe("");
    expect(btOmitted.description.te).toBe("");

    const btEmpty = new actualTaxonomy.BusinessType({
      categoryId: cat._id,
      key: "videography-studio",
      name: { en: "Videography Studio", te: "" },
      description: { en: "", te: "" },
      sortOrder: 2,
      defaultTemplateKey: "COMPACT_PROPOSAL",
      status: "DRAFT",
    });
    await expect(btEmpty.validate()).resolves.toBeUndefined();

    // Still strictly enforces required name.en
    const btMissingName = new actualTaxonomy.BusinessType({
      categoryId: cat._id,
      key: "invalid-type",
      name: { en: "", te: "" },
    });
    await expect(btMissingName.validate()).rejects.toThrow();
  });
});
