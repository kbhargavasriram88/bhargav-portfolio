# BTS Dynamic Client Onboarding — Architecture, Schema, API & Deployment Guide

**Target System:** Bhargav Sri Ram Dual Portfolio & Unified Bhargav Workspace  
**Stack:** Next.js 16.2.9 (App Router, `src/proxy.ts`), React 19.2.4, TypeScript 5, Tailwind CSS 4, Mongoose 9.7.0, NextAuth 4.24.14, Playwright Core (`playwright-core`) + SIL-OFL Noto Sans & Noto Sans Telugu, Resend 6.12.4.

---

## 1. System Architecture

- **Isolation:** All new onboarding domain code lives under `src/models/onboarding/`, `src/lib/onboarding/`, `src/components/onboarding/`, `src/components/admin/onboarding/`, `src/app/api/onboarding/`, `src/app/api/admin/onboarding/`, and `src/app/client-portal/`.
- **Preserved Existing Systems:** Developer portfolio showcase (`src/models/Project.ts`), Creative portfolio & Creative client portal (`/video-editor/*`, `src/models/creative/*`), and legacy 5-step intake (`/request-website/legacy`, default when `ONBOARDING_V2_ENABLED=false`) remain untouched.
- **Role & Auth Model:**
  - `admin` (`credentials` provider): Full `/admin/*` and `/api/admin/onboarding/*` access.
  - `development_client` (`dev-client` provider): Verified email + `ServiceMembership(serviceCategory: "DEVELOPMENT", status: "ACTIVE")` + `sessionVersion` check; strictly scoped to own `clientId`.
  - `guest`: Read-only published taxonomy/schema + HTTP-only cookie-scoped temporary draft (`bts_onboarding_guest`).

---

## 2. Database Schema & Mandatory Indexes

| Collection | Key Unique / Compound Indexes | Purpose |
|---|---|---|
| `WebsiteRequest` | `requestCode` (sparse unique), `reference_id`, `clientId` | Legacy records preserved + additive nullable v2 fields |
| `DevelopmentClient` | `clientCode` (unique), `userId` (unique), `email` (unique) | Single verified client identity (`DEV-XXXXXXXX`) |
| `OnboardingEmailVerification` | `tokenHash` (unique), `expiresAt` (TTL) | Hashed OTP/token email verification |
| `OnboardingDraft` | `draftCode` (unique), `expiresAt` (TTL for guests), `(clientId, status)` | Guest/client autosave with optimistic `revision` |
| `RequestVersion` | `(requestId, versionNumber)` (unique) | Immutable submitted requirements snapshot + SHA-256 |
| `OnboardingIdempotencyKey` | `(key, scope, actorKey)` (unique), `expiresAt` (TTL 24h) | Idempotent submit, accept, proof, approval, activation |
| `BusinessCategory` / `BusinessType` | `key` (unique), `(categoryId, status, sortOrder)` | Versioned EN/TE taxonomy (`DRAFT`/`PUBLISHED`/`ARCHIVED`) |
| `QuestionnaireVersion` | `(scope, businessTypeId, versionNumber)` (unique) | Immutable published dynamic schemas + acyclic rules |
| `CatalogFeature` / `CatalogVersion` | `key` (unique) / `versionNumber` (unique) | Features, dependencies, conflicts & frozen snapshots |
| `PricingRuleVersion` | `(featureKey, status, scope, businessTypeKey, tierKey)` | Integer paise INR pricing rules |
| `CouponVersion` / `CouponRedemption` | `code` (unique) / `(couponId, clientId, state)` | Atomic usage-capped coupons & reservations |
| `PricingDisclosure` | `requestId` (unique) | Request-scoped itemized pricing authorization |
| `Quotation` / `QuoteVersion` | `requestId` (unique) / `(quotationId, versionNumber)` (unique) | Immutable issued/accepted quotes with 14-day offer expiry |
| `PaymentConfigVersion` | `versionNumber` (unique) | Versioned admin QR/payee configuration |
| `PaymentEvidence` / `Receipt` | `paymentCode` (unique) / `paymentEvidenceId` (unique) | Manual proof verification & 1:1 immutable receipts |
| `DocumentTemplateVersion` | `(templateKey, versionNumber)` (unique) | Versioned templates with strict placeholder allowlist |
| `ProjectDocument` / `DocumentVersion` | `(requestId, templateKey)` / `(projectDocumentId, versionNumber)` (unique) | Immutable generated PDFs & content/PDF SHA-256 hashes |
| `DocumentApproval` | `documentVersionId`, `requestId` | Exact-version client consent/signature/revision audit |
| `DevelopmentProject` | `projectCode` (unique), `requestId` (unique) | 1:1 active client delivery project (prevents duplicates) |
| `ProjectMilestone` / `ProjectChangeRequest` | `(projectId, sequence)` / `projectId` | Milestones & post-approval change requests |
| `NotificationOutbox` | `dedupKey` (unique), `(status, nextRetryAt)` | Deduplicated retriable Email/WhatsApp/In-App delivery |
| `OnboardingActivityEvent` | `(entityType, entityId, createdAt)` | Auditable state transitions (no secrets/proofs) |

---

## 3. API Endpoint Reference

| Audience | Endpoint | Methods | Notes |
|---|---|---|---|
| Public | `/api/onboarding/catalog` | `GET` | Published categories/types only (redacted) |
| Public | `/api/onboarding/schema?typeId=` | `GET` | Published global + type questionnaire |
| Public/Client | `/api/onboarding/auth/{register,verify-email}` | `POST` | Rate-limited email verification |
| Guest/Client | `/api/onboarding/drafts` | `GET, POST` | Cookie-scoped guest or client drafts |
| Guest/Client | `/api/onboarding/drafts/[id]` | `GET, PATCH, DELETE` | Optimistic `expectedRevision` (`409 DRAFT_STALE`) |
| Client | `/api/onboarding/drafts/[id]/claim` | `POST` | Verified client claims guest draft via cookie |
| Client | `/api/onboarding/requests/[id]/submit` | `POST` | Idempotent submit → `WebsiteRequest` + `RequestVersion` v1 |
| Client | `/api/onboarding/requests/[id]/disclosure` | `GET, POST` | Request/check itemized pricing disclosure |
| Client | `/api/onboarding/requests/[id]/quote-preview` | `POST` | Server pricing + strict redaction |
| Client | `/api/onboarding/quotes/[id]` | `GET` | Redacted/itemized quote & version history |
| Client | `/api/onboarding/quotes/versions/[versionId]/accept` | `POST` | Idempotent acceptance + atomic coupon reservation |
| Client | `/api/onboarding/quotes/versions/[versionId]/payment-instructions` | `GET` | Released ONLY after valid quote acceptance |
| Client | `/api/onboarding/payments/[quoteVersionId]/evidence` | `POST` | Multipart private proof upload (magic-byte validated) |
| Client/Admin | `/api/onboarding/assets/[id]` | `GET` | RBAC-protected private stream (`no-store`, `noindex`) |
| Client | `/api/onboarding/documents/[id]` | `GET` | Published document versions & approval history |
| Client/Admin | `/api/onboarding/documents/versions/[versionId]/download` | `GET` | RBAC-protected private PDF stream |
| Client | `/api/onboarding/documents/versions/[versionId]/{approve,request-revision}` | `POST` | Idempotent exact-version hash-checked approval/revision |
| Client | `/api/onboarding/portal` | `GET, POST` | Unified dashboard data, profile, change requests, support |
| Admin | `/api/admin/onboarding/{taxonomy,questionnaires,catalog,pricing,coupons,disclosures,quotes,payment-config,payments,document-templates,documents,projects}` | `GET, POST` | Admin-only CRUD, publish, verify, release, activate, audit |

---

## 4. Environment Variables & Local Setup

Copy `.env.example` to `.env.local` (never commit `.env.local`):
- `MONGODB_URI` — Isolated dev/staging MongoDB URI (never share prod DB with staging).
- `NEXTAUTH_SECRET` — Strong 32+ byte random secret; `NEXTAUTH_URL` — exact origin.
- `ONBOARDING_V2_ENABLED` — `false` by default; set `true` in dev/staging to enable 7-step intake at `/request-website`.
- `RESEND_API_KEY`, `ADMIN_EMAIL` — Optional; when unset, email outbox runs in safe sandbox log mode.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — Server-only private storage credentials for staging/prod.
- `PDF_CHROMIUM_EXECUTABLE_PATH` — Optional override (auto-detects local Chrome/Edge on Windows/Linux).
- `PDF_USE_SPARTICUZ_CHROMIUM` — `false` locally; set `true` on Netlify serverless when `@sparticuz/chromium` is installed.
- `ALLOW_LEGACY_MIGRATION_WRITE` — Keep `false` except during approved staging migration execution.

---

## 5. Private Storage & Netlify PDF Compatibility

- **Private Storage:** `src/lib/onboarding/storage.ts` provides `cloudinaryPrivateAssetStorage` (`type=authenticated` upload, signed expiring download, authenticated destroy) automatically when `CLOUDINARY_*` env vars are set, plus `localPrivateAssetStorage` for dev/test only (production refuses local disk unless explicitly overridden). Expiring HMAC-SHA256 tokens (`createExpiringAssetToken` / `verifyExpiringAssetToken`) enforce time-bounded actor-scoped access.
- **Database Transactions:** `src/lib/onboarding/transactions.ts` (`runInTransaction`) wraps all 6 multi-document workflows (project activation + milestones + outbox, payment verification + receipt + coupon consumption, payment reversal + automatic `ON_HOLD`, quote issuance/supersession + coupon release, quote acceptance + coupon reservation, document publish/supersession, and document approval) in MongoDB `ClientSession` transactions (`readConcern: snapshot`, `writeConcern: majority`, fail-closed in production).
- **Netlify Serverless PDF Evaluation (`@sparticuz/chromium`):**
  - `pdf-renderer.ts` dynamically loads `@sparticuz/chromium` when `PDF_USE_SPARTICUZ_CHROMIUM=true`, preserving local Chrome/Edge in development.
  - **Runtime profile:** Node.js 20+ compatible; `@sparticuz/chromium` adds ~50–65 MB compressed Brotli binary (within Netlify's 250 MB unzipped function limit if isolated to the PDF route with `external_node_modules`), requires ~512–1024 MB RAM, and ~2–5s cold start (1–2s warm).
  - **Recommendation:** Validate bundle size & memory on a Netlify staging deploy preview before production; if function memory limits are exceeded on a free tier, run PDF generation on a low-cost Node worker rather than subscribing to a paid PDF SaaS without owner approval.
