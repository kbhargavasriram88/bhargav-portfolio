import crypto from "crypto";
import { describe, it, expect } from "vitest";
import {
  cloudinaryPrivateAssetStorage,
  createExpiringAssetToken,
  getPrivateAssetStorage,
  localPrivateAssetStorage,
  validatePrivateAssetBuffer,
  verifyExpiringAssetToken,
} from "@/lib/onboarding/storage";
import { generateBrandedProposalPdf } from "@/lib/onboarding/pdf-generator";

describe("Gate G6-A Task 3 — Private storage adapter, expiring tokens, integrity & cleanup", () => {
  it("uploads, verifies SHA-256 integrity, reads, and cleans up a private asset on local dev storage", async () => {
    const pngBytes = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const check = validatePrivateAssetBuffer(pngBytes, "image/png");
    expect(check.ok).toBe(true);

    const stored = await localPrivateAssetStorage.putPrivateAsset({
      folder: "proofs",
      extension: "png",
      buffer: pngBytes,
    });
    expect(stored.provider).toBe("local_private");
    expect(stored.storageKey).toMatch(/^proofs\/.*\.png$/);

    const downloaded = await localPrivateAssetStorage.readPrivateAsset(
      stored.storageKey
    );
    const downloadedSha = crypto.createHash("sha256").update(downloaded).digest("hex");
    expect(downloadedSha).toBe(check.sha256);

    // Retention / cleanup deletion
    const deleted = await localPrivateAssetStorage.deletePrivateAsset(
      stored.storageKey
    );
    expect(deleted).toBe(true);

    // Reading after deletion fails cleanly
    await expect(
      localPrivateAssetStorage.readPrivateAsset(stored.storageKey)
    ).rejects.toThrow();
  });

  it("blocks path traversal, verifies expiring signed tokens, and rejects missing Cloudinary credentials cleanly", async () => {
    await expect(
      localPrivateAssetStorage.readPrivateAsset("../../.env.local")
    ).rejects.toThrow(/Invalid storage key|Path traversal/);

    const nowMs = Date.parse("2026-12-19T06:00:00Z");
    const { token } = createExpiringAssetToken({
      assetId: "asset_1",
      actorId: "client_1",
      ttlSeconds: 300,
      nowMs,
    });

    expect(
      verifyExpiringAssetToken({
        token,
        expectedAssetId: "asset_1",
        expectedActorId: "client_1",
        nowMs: nowMs + 60_000,
      }).valid
    ).toBe(true);

    // Wrong actor -> FORBIDDEN
    expect(
      verifyExpiringAssetToken({
        token,
        expectedAssetId: "asset_1",
        expectedActorId: "client_2",
        nowMs: nowMs + 60_000,
      })
    ).toEqual({ valid: false, reason: "FORBIDDEN" });

    // Expired -> EXPIRED
    expect(
      verifyExpiringAssetToken({
        token,
        expectedAssetId: "asset_1",
        expectedActorId: "client_1",
        nowMs: nowMs + 600_000,
      })
    ).toEqual({ valid: false, reason: "EXPIRED" });

    // Tampered signature -> INVALID_SIGNATURE
    expect(
      verifyExpiringAssetToken({
        token: `${token.slice(0, -4)}XXXX`,
        expectedAssetId: "asset_1",
        expectedActorId: "client_1",
        nowMs: nowMs + 60_000,
      })
    ).toEqual({ valid: false, reason: "INVALID_SIGNATURE" });

    // Missing Cloudinary credentials fail cleanly (no crash/secret leak)
    const prevName = process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.CLOUDINARY_CLOUD_NAME;
    await expect(
      cloudinaryPrivateAssetStorage.readPrivateAsset("proofs/test123.png")
    ).rejects.toThrow(/not configured/);
    if (prevName !== undefined) process.env.CLOUDINARY_CLOUD_NAME = prevName;

    expect(getPrivateAssetStorage().provider).toBe("local_private");
  });
});

describe("Gate G6-A Task 4 — Local Chromium PDF timing & memory benchmark", () => {
  it("renders a bilingual EN/TE + INR PDF within acceptable latency and memory bounds", async () => {
    const startMs = Date.now();
    const memBeforeMb = process.memoryUsage().rss / (1024 * 1024);

    const pdf = await generateBrandedProposalPdf({
      documentCode: "DOC-BENCH-01",
      versionNumber: 1,
      templateTitle: "Benchmark Proposal — ప్రతిపాదన (₹9,000)",
      issueDateFormatted: "19 December 2026",
      statusLabel: "BENCHMARK",
      clientName: "Synthetic Client",
      clientCode: "DEV-BENCH001",
      businessName: "Synthetic Business",
      clientRepresentative: "Synthetic Owner",
      agencyName: "Bhargav Tech Solutions",
      agencyRepresentative: "Kadali Bhargava Sri Ram",
      quoteCode: "QTE-BENCH-01",
      quoteVersionNumber: 1,
      blocks: [
        {
          key: "b1",
          title: "Telugu & INR Verification",
          body: "భార్గవ్ టెక్ సొల్యూషన్స్ — వెబ్‌సైట్ ప్రాజెక్ట్ ప్రతిపాదన, ధృవీకరణ, సౌలభ్యాలు (₹9,000 / ₹4,500).",
        },
      ],
      contentHash: "b".repeat(64),
      isDraftOrPlaceholderTerms: true,
    });

    const elapsedMs = Date.now() - startMs;
    const memAfterMb = process.memoryUsage().rss / (1024 * 1024);

    expect(pdf.buffer.length).toBeGreaterThan(10_000);
    expect(pdf.fontEngine.teluguShapingVerified).toBe(true);
    expect(elapsedMs).toBeLessThan(15_000);
    expect(memAfterMb - memBeforeMb).toBeLessThan(250);
  }, 30_000);
});
