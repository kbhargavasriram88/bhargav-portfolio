import { NextRequest } from "next/server";
import { mongo, Types } from "mongoose";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/admin/onboarding/catalog/route";
import { CatalogFeature, CatalogVersion, InfrastructurePackage } from "@/models/onboarding/commercial";

vi.mock("@/lib/mongodb", () => ({ default: vi.fn().mockResolvedValue(undefined) }));
vi.mock("@/lib/onboarding/auth", () => ({
  getAdminSession: async () => ({ userId: "507f1f77bcf86cd799439011", role: "admin" }),
}));
vi.mock("@/lib/onboarding/api-helpers", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/onboarding/api-helpers")>(),
  recordActivityEvent: vi.fn(),
}));

const homePage = {
  action: "upsert_feature",
  key: "home_page",
  category: "page",
  billingGroup: "ONE_TIME_DEVELOPMENT",
  name: { en: "Home Page", te: "ముఖ పేజీ" },
  description: { en: "Main landing page introducing the business and its services.", te: "" },
  isRequired: true,
  isRecommended: false,
  isDefaultSelected: true,
  dependencyKeys: [],
};

function submit(body: Record<string, unknown>) {
  return POST(new NextRequest("http://localhost/api/admin/onboarding/catalog", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }));
}

function cursorWith(documents: mongo.WithId<mongo.Document>[]) {
  const client = new mongo.MongoClient("mongodb://127.0.0.1:27017");
  const cursor = client.db("catalog_test").collection("features").find();
  vi.spyOn(cursor, "toArray").mockResolvedValue(documents);
  return cursor;
}

afterEach(() => vi.restoreAllMocks());

describe("T04.1 Feature Catalog", () => {
  it("creates the UAT draft in an empty catalog with the real Mongoose schema", async () => {
    const insert = vi.spyOn(CatalogFeature.collection, "insertOne").mockImplementation(
      async (doc) => ({ acknowledged: true, insertedId: doc._id! })
    );

    const response = await submit(homePage);
    const body = await response.json();
    expect(response.status, JSON.stringify(body)).toBe(201);
    expect(body.data.feature).toMatchObject({
      key: homePage.key,
      category: homePage.category,
      billingGroup: homePage.billingGroup,
      name: homePage.name,
      description: homePage.description,
      scopeDescription: { en: "", te: "" },
      dependencyKeys: [],
      isRequired: true,
      isRecommended: false,
      isDefaultSelected: true,
      status: "DRAFT",
    });
    expect(insert).toHaveBeenCalledOnce();

    const [stored] = insert.mock.calls[0];
    vi.spyOn(CatalogFeature.collection, "find").mockReturnValue(cursorWith([{ ...stored, _id: stored._id! }]));
    vi.spyOn(CatalogVersion.collection, "findOne").mockResolvedValue(null);
    vi.spyOn(InfrastructurePackage.collection, "find").mockReturnValue(cursorWith([]));
    const refresh = await GET();
    expect(refresh.status).toBe(200);
    expect((await refresh.json()).data.features).toMatchObject([body.data.feature]);
  });

  it("accepts blank descriptions and preserves omitted fields when editing", async () => {
    const id = new Types.ObjectId();
    const existing = new CatalogFeature({
      ...homePage,
      _id: id,
      scopeDescription: { en: "Original scope", te: "" },
      sortOrder: 7,
    }).toObject();
    const update = vi.spyOn(CatalogFeature.collection, "findOneAndUpdate").mockImplementation(
      async (_filter, changes) => ({ ...existing, ...(Array.isArray(changes) ? {} : changes.$set) })
    );

    const response = await submit({
      ...homePage, id: String(id), name: { en: "Updated Home Page", te: "ముఖ పేజీ" },
      description: { en: "", te: "తెలుగు" },
    });
    expect(response.status).toBe(200);
    expect((await response.json()).data.feature).toMatchObject({
      _id: String(id), name: { en: "Updated Home Page", te: "ముఖ పేజీ" },
      description: { en: "", te: "తెలుగు" }, scopeDescription: existing.scopeDescription, sortOrder: 7,
    });
    expect(update).toHaveBeenCalledWith(
      { _id: id }, expect.objectContaining({ $set: expect.any(Object) }),
      expect.objectContaining({ returnDocument: "after" })
    );
    const changes = update.mock.calls[0][1];
    expect(changes).not.toHaveProperty("$set.scopeDescription");
    expect(changes).not.toHaveProperty("$set.sortOrder");
  });

  it("rejects invalid edit IDs and reports missing records without falling back to create", async () => {
    const insert = vi.spyOn(CatalogFeature.collection, "insertOne");
    const update = vi.spyOn(CatalogFeature.collection, "findOneAndUpdate").mockResolvedValue(null);
    const invalid = await submit({ ...homePage, id: "invalid" });
    expect(invalid.status).toBe(400);
    expect((await invalid.json()).error.fieldErrors).toHaveProperty("id");
    const missing = await submit({ ...homePage, id: String(new Types.ObjectId()) });
    expect(missing.status).toBe(404);
    expect(update).toHaveBeenCalledOnce();
    expect(insert).not.toHaveBeenCalled();
  });

  it("reports the unique catalog index violation against the key field", async () => {
    vi.spyOn(CatalogFeature.collection, "insertOne").mockRejectedValue(new mongo.MongoServerError({
      code: 11000, message: "E11000 duplicate key", keyPattern: { key: 1 }, keyValue: { key: "home_page" },
    }));
    const response = await submit(homePage);
    expect(response.status).toBe(409);
    expect((await response.json()).error).toMatchObject({
      code: "CONFLICT", fieldErrors: { key: expect.stringContaining("already exists") },
    });
  });

  it("retains name, key, enum and length validation with field paths", async () => {
    const response = await submit({
      ...homePage, key: "invalid__key", category: "wrong", billingGroup: "wrong",
      name: { en: "   " }, description: { en: "x".repeat(501) },
    });
    expect(response.status).toBe(400);
    expect(Object.keys((await response.json()).error.fieldErrors)).toEqual([
      "key", "category", "billingGroup", "name.en", "description.en",
    ]);
    const feature = new CatalogFeature({ ...homePage, name: { en: " " } });
    await expect(feature.validate()).rejects.toThrow(/name\.en/);
  });

  it.each([
    ["bad key", "dependencyKeys.0", "VALIDATION_ERROR"],
    ["home_page", "dependencyKeys", "CYCLIC_DEPENDENCY"],
    ["missing_page", "dependencyKeys", "VALIDATION_ERROR"],
    ["contact_page", "dependencyKeys", "CYCLIC_DEPENDENCY"],
  ])("rejects invalid dependency %s with a field error", async (dependencyKey, path, code) => {
    vi.spyOn(CatalogFeature.collection, "find").mockReturnValue(cursorWith([
      { _id: new Types.ObjectId(), key: "contact_page", dependencyKeys: ["home_page"] },
    ]));
    const response = await submit({ ...homePage, dependencyKeys: [dependencyKey] });
    expect(response.status).toBe(400);
    expect((await response.json()).error).toMatchObject({ code, fieldErrors: { [path]: expect.any(String) } });
  });

  it("publishes and archives a feature and snapshots only the published set", async () => {
    const feature = CatalogFeature.hydrate({ ...homePage, _id: new Types.ObjectId(), status: "DRAFT" });
    vi.spyOn(CatalogFeature, "findById").mockResolvedValue(feature);
    const update = vi.spyOn(CatalogFeature.collection, "updateOne").mockResolvedValue({
      acknowledged: true, matchedCount: 1, modifiedCount: 1, upsertedCount: 0, upsertedId: null,
    });
    const find = vi.spyOn(CatalogFeature.collection, "find");
    const latest = vi.spyOn(CatalogVersion.collection, "findOne").mockResolvedValue(null);
    vi.spyOn(CatalogVersion.collection, "insertOne").mockImplementation(
      async (doc) => ({ acknowledged: true, insertedId: doc._id! })
    );
    const id = String(feature._id);

    const publish = await submit({ action: "set_feature_status", id, status: "PUBLISHED" });
    expect(publish.status).toBe(200);
    expect((await publish.json()).data.feature).toMatchObject({
      status: "PUBLISHED", publishedVersion: 1, publishedAt: expect.any(String),
    });
    find.mockReturnValue(cursorWith([feature.toObject()]));
    const published = await submit({ action: "publish_catalog_snapshot" });
    expect(published.status).toBe(201);
    const { snapshot } = (await published.json()).data;
    expect(snapshot).toMatchObject({
      versionNumber: 1, checksum: expect.any(String), features: [{ key: "home_page", status: "PUBLISHED" }],
    });

    const archive = await submit({ action: "set_feature_status", id, status: "ARCHIVED" });
    expect(archive.status).toBe(200);
    expect((await archive.json()).data.feature).toMatchObject({ status: "ARCHIVED", publishedVersion: 1 });
    expect(update).toHaveBeenCalledTimes(2);
    latest.mockResolvedValue(snapshot);
    find.mockReturnValue(cursorWith([]));
    const archived = await submit({ action: "publish_catalog_snapshot" });
    expect(archived.status).toBe(201);
    expect((await archived.json()).data.snapshot).toMatchObject({ versionNumber: 2, features: [] });
    expect(find.mock.calls.map(([filter]) => filter)).toEqual([{ status: "PUBLISHED" }, { status: "PUBLISHED" }]);
  });
});
