# BTS Dynamic Client Onboarding — Execution Progress Ledger

**Branch:** `feat/dynamic-client-onboarding`  
**Baseline:** SRS v1.0 (Appendix A of Master Prompt v1.2, 19 Dec 2026)  
**Mode:** Quota-optimized guided autonomous development

---

## Current Handoff Record

T04.1 passed in the live `portfolio_uat` workspace. The Feature Catalog created `home_page` with HTTP `201`, and the draft remained visible after a full browser reload. The failed request, fix, and verification are recorded below.

The G6-B2 autonomous run used the separately approved `portfolio_uat_autonomous` database. Its results and remaining coverage are in the [autonomous execution report](AUTONOMOUS_UAT_EXECUTION_REPORT.md).

```md
Phase / slice: Gate G6-B2 — 46-Screen UI Implementation & Fail-Closed UAT Lab (Slices UI-0 to UI-7)
State: AWAITING_APPROVAL
Gates approved / pending: G0–G5 APPROVED; G6/G6-A/G6-B -> G6-B2 PENDING (Owner Visual & Functional UAT Review)
Changed files (Gate G6-B2 additions):
  - .env.example (added ONBOARDING_UAT_ENABLED & ONBOARDING_UAT_ALLOWED_DB)
  - src/components/onboarding/ui/OnboardingPrimitives.tsx (shared #F5F7F5/#087E59 light & #0E1613/#0D9468 dark tokens, StatusBadge, KpiMetricCard, Empty/Error states)
  - src/models/onboarding/uat.ts, src/lib/onboarding/uat-guard.ts, src/app/api/admin/onboarding/uat/route.ts (fail-closed UAT Lab backend + manifest-scoped reset + checklist persistence)
  - src/components/admin/onboarding/UatLabConsole.tsx, src/app/admin/development/onboarding/uat/page.tsx (6-section UAT Lab UI)
  - src/components/admin/onboarding/OnboardingAdminConsole.tsx (A01–A23 left-rail layout, Needs Attention table, Setup Checklist, Recent Activity, Settings, UAT Lab entry)
  - src/components/onboarding/DynamicOnboardingForm.tsx & src/app/(developer)/portfolio/request-website/page.tsx (P01–P10 / V01 / V03 3-column desktop stepper + right summary rail + mobile numbered circles + inline footer)
  - src/components/onboarding/ClientPortalDashboard.tsx (C01–C10 / V02 persistent left sidebar + mobile drawer + Dashboard Next Action / Project Progress layout)
  - src/lib/onboarding/__tests__/g6b2-uat-lab.test.ts (6 new fail-closed UAT guard & 401 auth tests)
  - docs/onboarding/{UI_DESIGN_IMPLEMENTATION_MATRIX,UAT_LAB_RUNBOOK}.md
Tests / outcomes:
  - VERIFIED: npx next typegen (0 conflicts), npx tsc --noEmit (0 errors), npm test (12/12 files, 58/58 tests passed)
  - BLOCKED BY ENVIRONMENT: live MongoDB replica-set tx test, full static prerender of /portfolio during next build (offline sandbox), live Cloudinary upload, Netlify staging preview deploy
  - PENDING MANUAL VERIFICATION: host browser UAT across all 46 screens & real UI screenshot captures
Outstanding issue: Execute host UAT via UAT Lab against isolated allowlisted UAT DB and capture real screenshots before approving Gate G6-B2.
Next eligible task: STOP at Gate G6-B2 — awaiting owner visual & functional UAT review.
Relevant SRS sections: §1–§14 (Full SRS v1.0 baseline)
Model / effort (if known): Gemini Neon (Medium)
Rollback / safe resume: Isolated branch `feat/dynamic-client-onboarding`; `main` untouched; `ONBOARDING_V2_ENABLED=false`; no real prices, live payment accounts, or production writes.
```

---

## Chronological Phase Log

- **Phases 0–9:** `VERIFIED` (automated suite: 40 tests across 8 files + 4 visually verified EN/TE Chromium PDFs + full handover docs).
- **Gate G6-A Hardening (2026-12-19):**
  - **Task 1 (Transactions):** `VERIFIED (Code)` / `BLOCKED BY ENVIRONMENT (Live Replica Set)` — `runInTransaction` wired across all 6 multi-document workflows.
  - **Task 2 (Prod Build):** `BLOCKED BY ENVIRONMENT` — compiled & typechecked; static prerender of `/portfolio` requires staging MongoDB network access.
  - **Task 3 (Private Storage):** `VERIFIED (Local & Adapter Contract)` / `BLOCKED BY ENVIRONMENT (Live Cloudinary)` — `cloudinaryPrivateAssetStorage`, expiring HMAC tokens, cleanup & prod guard tested.
  - **Task 4 (Netlify Chromium):** `VERIFIED (Local Benchmark)` / `BLOCKED BY ENVIRONMENT (Netlify Preview)`.
- **Gate G6-A UAT Defect Resolution (2026-12-20):**
  - **Defect 1 & 2 Primary (Admin APIs & Draft PATCH 404):** Confirmed root cause in `.next/dev/types/routes.d.ts` (4,170 bytes vs `.next/types/routes.d.ts` 8,595 bytes): Next.js 16.2.9 `setup-dev-bundler.js` Watchpack (`aggregateTimeout: 5`) truncated initial Windows route scan at depth 3, omitting all 12 `/api/admin/onboarding/*` routes and `/api/onboarding/drafts/[id]` from `appFiles` in PID 10540. Clean restart after clearing `.next/dev` resolves dev route registration.
  - **Defect 2 Secondary (Draft persistence & admin-session draft reuse):** Fixed `DynamicOnboardingForm.tsx` to hydrate active saved draft from `GET /api/onboarding/drafts` on page refresh, and updated `GET`/`POST /api/onboarding/drafts` to reuse `bts_onboarding_guest` cookie consistently when non-dev-client sessions (e.g. admin) test `/request-website`.
  - **Defect 3 (Mongoose deprecation):** Replaced all `{ new: true }` with `{ returnDocument: "after" }` across all onboarding API routes, `coupon-service.ts`, and `src/lib/creative/rate-limit.ts`.
  - **Regression tests:** Added `uat-route-regression.test.ts` testing all 12 admin route handlers (strict 401), `drafts/[id]` exports/validation, `routes.d.ts` registration, and zero `{ new: true }` regressions. Live HTTP verification on host `localhost:3000` remains `PENDING MANUAL VERIFICATION` after clean dev server restart.
- **Gate G6-B UAT Remediation — Work Slices A–F (2026-12-20):**
  - **Slice A:** Audited routes/APIs; added `dev:webpack` fallback in `package.json`; added `POST /api/onboarding/quote-preview` (public redacted category preview) and exposed redacted published features in `GET /api/onboarding/catalog`; wired automatic idempotent activation into client document approval (`activation-executor.ts`).
  - **Slice B & C:** Built full admin CRUD UIs (`TaxonomyQuestionnairePanel`, `CommercialAdminPanel`, `RequestsPaymentsAdminPanel`, upgraded `DocumentsAdminPanel` & `ProjectsAdminPanel`, `OnboardingAdminConsole`) with zero raw ObjectId inputs and distinct loading/error/empty states. Added 16-item draft starter catalog, Salon + enriched SRS sample questionnaires, and test-only draft pricing rules.
  - **Slice D & E:** Overhauled `DynamicOnboardingForm.tsx` (compact bilingual header, all Step 3 input types, Step 4 catalog selector, Step 6 live category quote & single submit CTA, Step 7 state-driven confirmation) and `ClientPortalDashboard.tsx` (EN/TE copy, KPI strip, sign-out, purposeful empty states, `returnTo` + automatic guest draft claim on login).
  - **Slice F:** Added `g6b-remediation.test.ts` (5 tests). `npx next typegen`, `npx tsc --noEmit`, and `npm test` (11/11 files, 52/52 tests) **VERIFIED**. Live host browser UAT & screenshots remain **PENDING MANUAL VERIFICATION**.
- **Gate G6-B2 — Manual UAT Defect T02.2 (2026-12-21):**
  - **Root cause:** `taxonomy/route.ts` validated optional `description` using `localizedSchema` (`en: min(1)`), and `models/onboarding/taxonomy.ts` used `LocalizedTextSchema` (`en: required: true`) for `description`. Sending `description: { en: "", te: "" }` from Add Business Type (which lacked description inputs) or Add Category (with blank description) failed validation with generic `"Invalid taxonomy payload."`.
  - **Fix:** Added `optionalLocalizedSchema` (Zod) and `OptionalLocalizedTextSchema` (Mongoose) keeping `name.en` strictly required; added field-level Zod error formatting (`formatTaxonomyZodError`); mapped Mongo `11000` duplicate slug errors to `409 CONFLICT`; added optional EN/TE description fields to the Business Type form and omitted empty `description` objects on submit.
  - **Regression tests:** Added `t02-2-taxonomy-regression.test.ts` (5 tests: valid omitted/empty description, missing parent `404`, duplicate slug `409`, invalid payload field-level `400`).
- **Gate G6-B2 — T02.2 HTTP 500 Root Cause Fix (2026-12-21):**
  - **Confirmed stack trace in `.next/dev/logs/next-development.log`:** `POST /api/admin/onboarding/taxonomy error: ValidationError: description.en: Path 'en' is required.`
  - **Root cause:** Running `next dev` held a stale HMR-cached `mongoose.models.BusinessType` / `BusinessCategory` compiled before the `OptionalLocalizedTextSchema` edit. Additionally, Mongoose `ValidationError` fell through to HTTP `500` instead of `400`.
  - **Fix:** Added `getOrRefreshTaxonomyModel()` in `src/models/onboarding/taxonomy.ts` to discard stale cached models if `description.en` is still marked required; handled Mongoose `ValidationError` as `400` with exact failing field paths and structured diagnostic logging (no secrets/stack traces returned to client); added real Mongoose schema validation regression test in `t02-2-taxonomy-regression.test.ts`.

### Gate G6-B2 manual UAT T04.1 (2026-12-22)

The authenticated Feature Catalog showed zero features. Submitting **Create Draft Feature** sent `POST /api/admin/onboarding/catalog` with this payload, captured in Chrome DevTools.

```json
{
  "action": "upsert_feature",
  "key": "home_page",
  "category": "page",
  "billingGroup": "ONE_TIME_DEVELOPMENT",
  "name": { "en": "Home Page", "te": "ముఖ పేజీ" },
  "description": { "en": "Main landing page introducing the business and its services.", "te": "" },
  "isRequired": true,
  "isRecommended": false,
  "isDefaultSelected": true,
  "dependencyKeys": []
}
```

Chrome recorded HTTP `500` and `{"success":false,"error":{"code":"INTERNAL_ERROR","message":"Unable to save catalog."}}`. The Next.js server logged ``ValidationError: scopeDescription.en: Path `en` is required.`` The regression test reproduced the same response and exception before `insertOne`.

- The API defaulted omitted scope text to empty English and Telugu strings. Mongoose required English text on that optional subdocument. The same schema mismatch behind T02.2 also affected an explicitly blank feature description at API validation and an omitted infrastructure package description at model validation.
- Feature and infrastructure descriptions now use optional localized schemas while English names remain required and localized fields retain their 500-character limits. Development reloads discard cached commercial models that still require English descriptions. The route reports validation against specific fields, rejects invalid edit IDs, returns `404` for absent edit targets and `409` for duplicate keys, and validates `$set` edits while preserving omitted fields. Dependency checks accept the empty list and reject malformed keys, unknown references, and cycles through the feature being saved.
- A read-only query confirmed the live unique indexes on feature key, snapshot version number, infrastructure key, and coupon code. It also found the pricing rule lookup index and the feature status/category/sort index. Before the fix, `portfolio_uat` contained zero features, one business category, two business types, and one questionnaire version. The failed submit ended before insertion. This work did not perform a reset, taxonomy or questionnaire mutation, deployment, or change to `main`.
- Pricing rules use versioned draft creation with scalar configuration and separate publication and archival actions. Coupons use a draft insert or an edit with `$set` and `$inc` on distinct paths. Neither model has the required localized-field mismatch. The coupon edit path does have a separate missing-record gap because a valid absent ID can yield `null` before the response reads the document ID.
- `next typegen` and `tsc --noEmit` passed. The full suite passed all 76 tests in 14 files with `npm test -- --maxWorkers=1`, including 10 T04.1 cases covering empty-catalog creation and reload, edits, duplicate keys, invalid dependencies, publication, snapshots, and archive. The first run passed 75 tests and exceeded the existing PDF benchmark limit (25.3 seconds against 15 seconds). The benchmark passed on the single-worker run.
- The UAT Lab reported `ISOLATED UAT READY` for active database `portfolio_uat`. The post-fix **Create Draft Feature** action sent the same payload from an empty catalog and returned HTTP `201 Created` with `success: true`, feature ID `6b29fb2e8e48fad2c8095c99`, status `DRAFT`, and empty localized scope text. The UI displayed “Draft feature created.”
- A full browser reload fetched the catalog with HTTP `200 OK`. The response contained the same draft ID, both localized names, the English description, no dependencies, and the original Required, Recommended, and Default Selected values. The UI displayed `Feature Catalog (1)` with `Home Page (home_page)` marked `DRAFT`.
- After the live retest, route type generation and TypeScript checks passed again. The full rerun passed 75 of 76 tests, including all catalog regressions. The existing Chromium PDF benchmark timed out at 30 seconds in the full rerun and passed when run alone in about 10.5 seconds.

### Gate G6-B2 autonomous UAT (2026-12-22)

- Run `AU-20261222-a01` added a guarded Chromium/API harness and tested the actual application in a separate localhost workspace. The authenticated app confirmed the approved replica-set database and local adapters.
- Fixed the missing portfolio profile placeholder and the intake step advancing after a `503` draft save. The browser retest kept the input and showed the error without forwarding any write to the owner's database.
- The final result was `PARTIALLY VERIFIED — BLOCKED`. Across 75 unique checks, 62 passed, one was fixed and retested, and 12 remained failed. Type generation, TypeScript, both final 76-test runs, the isolated build, and seven built-app compatibility routes passed.
- The original database check found a new test configuration, the related audit event, and a changed guest draft. The owner did not recognize the changes. Catalog, taxonomy, and questionnaire hashes matched. The original database was left as found, and the autonomous cleanup artifact remains a dry run.
- The [execution report](AUTONOMOUS_UAT_EXECUTION_REPORT.md) records the live results, database preservation, and outstanding functional and visual coverage.
