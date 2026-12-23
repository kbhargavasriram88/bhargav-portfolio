# BTS Dynamic Client Onboarding — UAT Report, SRS Coverage & Gate G6 Readiness

For the latest G6-B2 readiness assessment and remaining evidence requirements, see the [autonomous execution report](AUTONOMOUS_UAT_EXECUTION_REPORT.md). This document preserves the prior Gate G6 assessment.

**Branch:** `feat/dynamic-client-onboarding` | **Date:** 19 December 2026  
**Status:** Ready for Gate G6 Owner Review (No production deploy, no `main` merge, no real prices/credentials published).

---

## 1. SRS v1.0 Requirement Coverage Matrix

| SRS Section | Requirement | Implementation & Verification | Status |
|---|---|---|---|
| §2, §11 | Feature flag & legacy preservation | `ONBOARDING_V2_ENABLED=false` default, `/request-website/legacy`, additive `WebsiteRequest` fields | VERIFIED |
| §4, §6.1 | Verified client identity, guest draft & claim | `dev-client` NextAuth + `ServiceMembership("DEVELOPMENT")`, HTTP-only guest cookie, verified claim, `revision` concurrency (`phase1-foundation.test.ts` 7/7) | VERIFIED |
| §6.2–§6.3 | Taxonomy & declarative questionnaire | `BusinessCategory`, `BusinessType`, immutable `QuestionnaireVersion`, acyclic `rule-engine.ts`, hidden-answer stripping (`phase2-taxonomy-rules.test.ts` 6/6) | VERIFIED |
| §7.1–§7.4 | Catalog, paise pricing, coupons, redaction | `pricing-engine.ts` (paise, precedence, ambiguity/cycle/conflict checks), `coupon-service.ts` (atomic `$inc`), `redaction.ts` (`phase3-pricing-coupons-redaction.test.ts` 6/6) | VERIFIED |
| §5–§6, §9.1 | 7-step EN/TE intake & immutable quotes | `DynamicOnboardingForm.tsx`, `Quotation`/`QuoteVersion`, 14-day expiry, custom-quote block (`phase4-quotes-coupons.test.ts` 4/4) | VERIFIED |
| §8.1 | Manual QR, private proofs & receipts | Magic-byte `storage.ts`, `/api/onboarding/assets/[id]`, `PaymentEvidence`, unique `Receipt`, reversal reconciliation (`phase5-payments-receipts.test.ts` 4/4) | VERIFIED |
| §3, §8.2–§8.3 | Branded EN/TE PDFs & exact-version approval | Playwright/Chromium + bundled SIL-OFL Noto Sans & Noto Sans Telugu, HTML escaping, external network blocking, 4 visually verified EN/TE sample PDFs (`phase6-documents-approval.test.ts` 5/5) | VERIFIED |
| §5.3, §9.4, §12 | Activation, portal, milestones & outbox | 8-condition atomic `activation-service.ts`, unique `DevelopmentProject.requestId`, `ON_HOLD` reversal guard, `ClientPortalDashboard.tsx`, `NotificationOutbox` (`phase7-activation-notifications.test.ts` 4/4) | VERIFIED |
| §11, §13 | Dry-run migration, QA & security review | `migration.ts` + CLI script, PII masking, no auto-merge, index checks (`phase8-qa-migration-security.test.ts` 4/4) | VERIFIED |
| §13.1 | Live browser visual UAT & screenshots | **PENDING** — Sandbox lacks browser access to host `localhost:3000`; manual UAT checklist provided below | PENDING |

---

## 2. Security Verification Summary

- **Legacy Action Hardening:** Added `getAdminSession()` to `getWebsiteRequests`, `updateWebsiteRequestStatus`, and `deleteWebsiteRequest`.
- **IDOR & RBAC:** Every client route validates verified `development_client` session + `ServiceMembership("DEVELOPMENT")` + `sessionVersion` + resource `clientId` match.
- **Pricing Redaction:** Recursive JSON key-scan test confirms zero `itemizedLines`, `unitAmountPaise`, `lineTotalPaise`, `ruleId`, or `ruleVersion` leakage to public, guest, unrelated, pending, rejected, or revoked actors.
- **Upload & PDF Security:** Magic-byte validation (PNG/JPEG/WEBP/PDF ≤ 5 MB); private disk outside `public/`; `Cache-Control: private, no-store` & `X-Robots-Tag: noindex`; PDF renderer disables JS and aborts all non-`data:` requests.
- **Concurrency & Financial Integrity:** Atomic `$inc` coupon reservation; unique indexes on `DevelopmentProject.requestId`, `Receipt.paymentEvidenceId`, `NotificationOutbox.dedupKey`, and `OnboardingIdempotencyKey`.

---

## 3. Manual Browser UAT Checklist (Pending Owner Execution on Host)

Because the sandbox cannot access your running host `localhost:3000` (PID `25152`), please run these manual checks on your host after restarting `npm run dev` with `ONBOARDING_V2_ENABLED=true`:
1. **Public & Legacy Regression:** Verify `/`, `/portfolio`, `/video-editor`, `/video-editor/client-portal/login`, `/request-website/legacy`, and `/admin` load cleanly in light/dark mode across desktop (1440px), tablet (768px), and mobile (375px).
2. **7-Step Intake (`/request-website`):** Toggle EN/తెలుగు, test category → type dependency, type-change warning, dynamic Step 3 questions, Step 5 date validation, Save Draft, and Request Feature Pricing button.
3. **Client Portal (`/client-portal/login` → `/client-portal/dashboard`):** Register synthetic client, verify OTP, review quote, accept quote, upload test PNG proof, review `/client-portal/documents/[id]`, approve version, view activated project milestones, submit a change request, and send a support message.
4. **Admin Workspace (`/admin/development/onboarding`):** Seed draft taxonomy & templates, verify payment evidence, generate/publish PDF, activate project, dispatch outbox, and inspect audit events.

---

## 4. Gate G6-A Verification Status Matrix

| Gate G6-A Task | Classification | Evidence / Reason |
|---|---|---|
| **Task 1 — Transaction Code (`ClientSession`)** | **VERIFIED (Code)** / **BLOCKED BY ENVIRONMENT (Live Replica Set)** | `runInTransaction` wired across all 6 multi-document workflows with snapshot/majority concerns + fail-closed prod guard. Live MongoDB replica-set integration test blocked by offline sandbox (no local `mongod` replica set). |
| **Task 2 — Full Production Build (`next build`)** | **BLOCKED BY ENVIRONMENT** | `npx next typegen`, `npx tsc --noEmit`, and `npm test` all **VERIFIED**. Full `next build` compiled & typechecked all 47 routes via `--webpack`, but static prerender of legacy `/portfolio` hit `ECONNREFUSED` in offline sandbox (must be run on host/staging with isolated staging MongoDB URI). |
| **Task 3 — Private Storage Adapter** | **VERIFIED (Local & Contract)** / **BLOCKED BY ENVIRONMENT (Live Cloudinary)** | Completed `cloudinaryPrivateAssetStorage` (signed authenticated upload/download/destroy) + expiring HMAC tokens + retention cleanup + production local-disk refusal (`phase9-g6a-hardening.test.ts`). Live Cloudinary upload requires staging credentials. |
| **Task 4 — Netlify `@sparticuz/chromium`** | **VERIFIED (Local Benchmark)** / **BLOCKED BY ENVIRONMENT (Netlify Preview)** | Local Chromium bilingual EN/TE + INR benchmark verified (< 15s, < 250 MB delta). Live Netlify staging deploy preview blocked by lack of Netlify deploy access in sandbox. |
| **Task 5 & 6 — Guided UAT & Screenshots** | **PENDING MANUAL VERIFICATION** | Complete guided UAT checklist, synthetic journey, and screenshot naming guide created at [GUIDED_UAT_CHECKLIST.md](file:///d:/Projects/Portfolio_1/docs/onboarding/GUIDED_UAT_CHECKLIST.md). No fake mockups generated. |

---

## 5. Known Limitations & Pre-Production Blockers (Gate G6-A)

1. **Host/Staging `npm run build` & Replica-Set Smoke Test:** Execute `npm run build` and replica-set transaction tests against an isolated staging MongoDB Atlas cluster.
2. **Real Commercial Content & Credentials:** Business owner must configure real published categories/questions, approved prices/coupons, authorized business payment QR/instructions, Cloudinary private credentials, and legally reviewed proposal/cancellation terms.
3. **Netlify Staging Preview:** Verify `@sparticuz/chromium` (`PDF_USE_SPARTICUZ_CHROMIUM=true`) bundle size, cold start, and memory on a staging preview before production.
4. **Manual Browser UAT & Screenshots:** Complete [GUIDED_UAT_CHECKLIST.md](file:///d:/Projects/Portfolio_1/docs/onboarding/GUIDED_UAT_CHECKLIST.md) on host/staging before merging to `main` or enabling `ONBOARDING_V2_ENABLED=true` in production.

---

## 6. Gate G6-B UAT Remediation Summary (20 December 2026)

- **Automated Verification (`VERIFIED`):** `npx next typegen` (0 conflicts), `npx tsc --noEmit` (0 errors), `npm test` (**11/11 files, 52/52 tests passed**).
- **P0/P1 UI & Workflow Gaps Closed (Code `VERIFIED`, Live Browser `PENDING MANUAL VERIFICATION`):**
  - Full admin CRUD for Taxonomy, Dynamic Questionnaire Builder (with live interactive rule preview), Feature Catalog (plus 16-item draft starter seed), Pricing Rules (plus test-only draft seed), Coupons, Disclosures (human codes), Requests & Quotes, Payment Verification & Test Payment Config, Document Template Editor & Eligible Quote Picker, and Project Activation Readiness Picker (zero raw ObjectIds) + Automatic Idempotent Activation on eligible client document approval.
  - Compact bilingual EN/TE 7-step intake form (`DynamicOnboardingForm.tsx`) with all Step 3 input types, Step 4 published feature selector, Step 6 live server-computed redacted category quote preview + single primary CTA, and Step 7 state-driven confirmation.
  - Upgraded `ClientPortalDashboard.tsx` with EN/TE copy, KPI strip, sign-out, purposeful empty states, and `returnTo` + seamless guest draft claim on `/client-portal/login`.
