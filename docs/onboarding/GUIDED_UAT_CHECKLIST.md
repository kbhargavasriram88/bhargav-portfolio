# Guided Browser UAT Checklist & Visual Review Package (Gate G6-B)

The autonomous run uses `AU` identifiers and retains this checklist's existing meanings. See the [execution report](AUTONOMOUS_UAT_EXECUTION_REPORT.md) for live evidence and the crosswalk. Apply fixture publication steps only in an approved separate database because the application shares its catalog snapshots and active configuration.

**Prerequisite:** Stop any running `next dev` process, clear stale `.next/dev` cache (`Remove-Item -Recurse -Force .next\dev`), ensure `ONBOARDING_V2_ENABLED=true` in `.env.local` against an **isolated staging/test MongoDB database**, and start `npm run dev` (or `npm run dev:webpack` on Windows if Turbopack/Watchpack skips deep routes). Verify `.next/dev/types/routes.d.ts` lists `/api/admin/onboarding/catalog` and `/api/onboarding/drafts/[id]`.

---

## Synthetic Test Persona (Use Only This Test Data)

- **Client Name / Business:** `Synthetic Studio Client` / `Synthetic Photography Studio`
- **Authorized Representative:** `Ravi Kumar (Synthetic Owner)`
- **Email:** `synthetic-uat@example.com` | **Phone:** `+91 9000000001`
- **Password:** `SyntheticTest#2026`
- **Placeholder Payment Ref:** `UTR-TEST-20261219-001` | **Test Proof:** Any small sample PNG (< 1 MB)
- **Commercial Terms:** Labeled `DRAFT / PLACEHOLDER TERMS`

---

## Part 1 — Complete End-to-End Synthetic Client Journey

| # | Step | Exact Path | Expected Outcome | Status |
|---|---|---|---|---|
| 1 | Seed & Publish Config (UI) | `/admin/development/onboarding` → **Taxonomy & Questionnaires** → **Seed Draft Taxonomy**; publish `Creative & Media` + `Photography Studio` + its questionnaire (click **Questions** → **Publish**); **Catalog, Pricing & Coupons** → **Seed Draft Starter Catalog** & **Seed Test-Only Draft Rates** → publish items for UAT; create & activate test coupon `BTSUAT10` | All CRUD forms work without raw API calls; only published items appear publicly | [ ] Pass / [ ] Fail |
| 1b | Defect T02.2 Retest (Add Business Type) | Under existing `Creative & Media`, click **Add Business Type** → Slug `photography-studio`, EN `Photography Studio`, TE `ఫోటోగ్రఫీ స్టూడియో`, Order `1`, leave Description blank → **Create Draft Type** | Returns `201` (draft created under `Creative & Media`); duplicate slug returns clear `409` message; invalid slug shows `key:` field error | [ ] Pass / [ ] Fail |
| 2 | Seed Templates & Test Pay Config | **Documents & Templates** → **Seed Default Templates** → Publish `COMPACT_PROPOSAL`; **Requests, Quotes & Payments** → **Test Payment Config** → Save placeholder v1 | Published v1 template (`Draft Terms`) & active test payment config | [ ] Pass / [ ] Fail |
| 3 | Register & Verify Client | `/client-portal/login?returnTo=/request-website` → **Verify / Register** → register synthetic email → enter 6-digit OTP → Sign In | `DEV-XXXXXXXX` allocated; guest draft claimed automatically; returns to `/request-website` | [ ] Pass / [ ] Fail |
| 4 | 7-Step Intake (EN & TE) | `/request-website` → toggle `తెలుగు` & `English` → complete Steps 1–6 (verify Step 3 conditional question, Step 4 feature checkboxes, Step 6 live category totals & coupon `BTSUAT10`) → click **Submit Requirements** | Compact localized header; single primary CTA on Step 6; Step 7 shows `REQ-...` + Portal link (no dead end) | [ ] Pass / [ ] Fail |
| 5 | Pricing Disclosure | `/client-portal/dashboard` → **Request Feature Pricing** → approve in `/admin/development/onboarding` → **Catalog, Pricing & Coupons** → **Disclosures** | Human `REQ-...`/`DEV-...` shown; itemized lines unlocked only after approval | [ ] Pass / [ ] Fail |
| 6 | Issue & Accept Quote | **Requests, Quotes & Payments** → select `REQ-...` → **Issue New Quotation Version** → `/client-portal/dashboard` → **Quotations** → **Accept Quotation v1** | Quote transitions `ISSUED` → `ACCEPTED`; test payment instructions unlock | [ ] Pass / [ ] Fail |
| 7 | Submit Proof & Verify | Client **Payments** → upload test PNG proof + `UTR-TEST-20261219-001` → Admin **Payment Verification** → **Verify & Issue Receipt** | Proof verified in UI; immutable `RCP-...` receipt issued | [ ] Pass / [ ] Fail |
| 8 | Release & Approve PDF (Auto-Activate) | Admin **Documents & Templates** → select accepted quote from dropdown → **Generate Immutable PDF Draft** → **Release to Client** → Client `/client-portal/documents/[id]` → **Download PDF** → check consent + enter name → **Approve** | Branded PDF downloads privately (`no-store`); exact-version approval recorded AND project activates automatically | [ ] Pass / [ ] Fail |
| 9 | Verify Project & Recovery Picker | Admin **Projects, Clients & Audit** → confirm `PRJ-...` is `ACTIVE` with 4 default milestones; check readiness checklist shows human `REQ-...` (no raw ObjectId entry) | 1 `PRJ-...` created + 4 default milestones + outbox notification | [ ] Pass / [ ] Fail |
| 10 | Milestones & CR | `/client-portal/dashboard` → **Projects** → verify milestones & submit Change Request → **Support** → send message | Progress bar, CR history, communication thread, and admin audit log all update | [ ] Pass / [ ] Fail |

---

## Part 2 — Regression, Theme, Locale & Viewport Matrix

Test at **Desktop (1440px)**, **Tablet (768px)**, and **Mobile (375px)** in **Light + Dark** and **EN + తెలుగు**:
- [ ] `/` (Portfolio selector) — renders cleanly, zero broken links
- [ ] `/portfolio` (Developer portfolio showcase) — existing projects/skills/contact intact
- [ ] `/video-editor` & `/video-editor/client-portal/login` (Creative portfolio & portal) — untouched
- [ ] `/request-website/legacy` (Legacy 5-step intake) — still submits cleanly
- [ ] `/admin` (Bhargav Workspace Overview / Dev / Creative switcher) — zero regressions
- [ ] Telugu text wrapping — no horizontal scroll or clipped buttons at 375px

---

## Part 3 — Manual Screenshot Capture Guide (Visual Review Package)

*(Live UI screenshots are **PENDING MANUAL VERIFICATION** because the sandbox cannot connect to your host browser. Save captures under `docs/onboarding/screenshots/` using these exact filenames:)*
- **Public:** `01-intake-step1-en.png`, `02-intake-step2-3-te.png`, `03-intake-step6-quote.png`, `04-intake-step7-payment.png`, `05-intake-mobile-375-dark.png`
- **Client Portal:** `06-portal-login.png`, `07-portal-dashboard-quotes.png`, `08-portal-document-approve.png`, `09-portal-project-milestones.png`
- **Admin Workspace:** `10-admin-taxonomy.png`, `11-admin-disclosures-docs.png`, `12-admin-projects-audit.png`
