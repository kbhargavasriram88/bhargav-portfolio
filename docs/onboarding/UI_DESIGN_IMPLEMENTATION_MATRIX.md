# BTS Dynamic Client Onboarding — 46-Screen UI Design Implementation Matrix (Gate G6-B2)

The [autonomous execution report](AUTONOMOUS_UAT_EXECUTION_REPORT.md) lists current browser evidence for each screen ID. Automated functional observations and owner visual approval are tracked separately.

**Branch:** `feat/dynamic-client-onboarding` | **Date:** 20 December 2026  
**Reference Pack:** `BTS-Onboarding-Designs` (46 PNGs) | **Screenshot Output Target:** `docs/onboarding/screenshots/ui-v1/`

> **Status Legend:** `VERIFIED (Code/Tests)` = implemented, typechecked, and unit/route-tested; `PENDING MANUAL VERIFICATION` = requires live host browser walkthrough & screenshot capture (sandbox has no network access to host `localhost:3000`).

---

## 1. Public Intake (10 Screens: P01–P10)

| ID | Reference PNG | Actual Route & Component | Backend API / Service | Status |
|---|---|---|---|---|
| P01 | `01-Public-Intake/01-Client-Information.png` | `/request-website` → `DynamicOnboardingForm` (Step 1) | `POST/GET /api/onboarding/drafts` | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| P02 | `01-Public-Intake/02-Business-Discovery.png` | `/request-website` → `DynamicOnboardingForm` (Step 2) | `GET /api/onboarding/catalog` | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| P03 | `01-Public-Intake/03-Dynamic-Business-Requirements.png` | `/request-website` → `DynamicOnboardingForm` (Step 3) | `GET /api/onboarding/schema`, `rule-engine.ts` | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| P04 | `01-Public-Intake/04-Website-and-Features.png` | `/request-website` → `DynamicOnboardingForm` (Step 4) | `GET /api/onboarding/catalog` (redacted features) | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| P05 | `01-Public-Intake/05-Design-and-Planning.png` | `/request-website` → `DynamicOnboardingForm` (Step 5) | `PATCH /api/onboarding/drafts/[id]` | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| P06 | `01-Public-Intake/06-Quotation-and-Discount.png` | `/request-website` → `DynamicOnboardingForm` (Step 6) | `POST /api/onboarding/quote-preview` (redacted) | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| P07 | `01-Public-Intake/07-Submission-Confirmation.png` | `/request-website` → `DynamicOnboardingForm` (Step 7) | `POST /api/onboarding/requests/[id]/submit` | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| P08 | `01-Public-Intake/08-Email-Verification.png` | `/client-portal/login?returnTo=/request-website` | `POST /api/onboarding/auth/{register,verify-email}`, `drafts/[id]/claim` | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| P09 | `01-Public-Intake/09-Quote-Review-and-Acceptance.png` | `/client-portal/dashboard` → `Quotations` | `POST /api/onboarding/quotes/versions/[versionId]/accept` | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| P10 | `01-Public-Intake/10-Advance-Payment-State.png` | `/client-portal/dashboard` → `Payments & receipts` | `GET .../payment-instructions`, `POST /api/onboarding/payments/[quoteVersionId]/evidence` | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |

---

## 2. Admin Workspace (23 Screens: A01–A23)

| ID | Reference PNG | Actual Route & Component | Backend API / Service | Status |
|---|---|---|---|---|
| A01 | `02-Admin-Workspace/01-Onboarding-Overview.png` | `/admin/development/onboarding` → `OnboardingAdminConsole` (Overview) | Aggregated admin GET endpoints | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| A02–A03 | `02-Business-Taxonomy.png`, `03-Taxonomy-Editor.png` | `TaxonomyQuestionnairePanel` (Categories & Types CRUD) | `GET/POST /api/admin/onboarding/taxonomy` | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| A04–A05 | `04-Questionnaire-Builder.png`, `05-Questionnaire-Preview.png` | `TaxonomyQuestionnairePanel` (Builder + Interactive Preview) | `GET/POST /api/admin/onboarding/questionnaires`, `rule-engine.ts` | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| A06–A07 | `06-Feature-Catalog.png`, `07-Feature-Editor.png` | `CommercialAdminPanel` → Catalog tab | `GET/POST /api/admin/onboarding/catalog` | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| A08–A09 | `08-Pricing-Rules.png`, `09-Pricing-Editor.png` | `CommercialAdminPanel` → Pricing tab | `GET/POST /api/admin/onboarding/pricing` | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| A10–A11 | `10-Coupon-Management.png`, `11-Coupon-Editor.png` | `CommercialAdminPanel` → Coupons tab | `GET/POST /api/admin/onboarding/coupons` | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| A12 | `12-Pricing-Disclosures.png` | `CommercialAdminPanel` → Disclosures tab | `GET/POST /api/admin/onboarding/disclosures` | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| A13–A14 | `13-Website-Requests.png`, `14-Quotation-Editor.png` | `RequestsPaymentsAdminPanel` → Requests & Quotes tab | `GET/POST /api/admin/onboarding/quotes` | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| A15–A16 | `15-Payment-Verification.png`, `16-Payment-Settings.png` | `RequestsPaymentsAdminPanel` → Payments & Test Config tabs | `GET/POST /api/admin/onboarding/{payments,payment-config}` | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| A17–A18 | `17-Document-Templates.png`, `18-Document-Release.png` | `DocumentsAdminPanel` (Template Editor + Eligible Quote Picker + PDF Release) | `GET/POST /api/admin/onboarding/{document-templates,documents}` | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| A19–A22 | `19-Projects-and-Activation.png` .. `22-Notifications-and-Audit.png` | `ProjectsAdminPanel` (Readiness Picker, Milestones, CRs, Clients, Outbox, Audit) | `GET/POST /api/admin/onboarding/projects`, `activation-executor.ts` | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| A23 | `23-Onboarding-Settings.png` | `OnboardingAdminConsole` → Settings + `/admin/development/onboarding/uat` | `GET/POST /api/admin/onboarding/uat` | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |

---

## 3. Client Portal (10 Screens: C01–C10) & Responsive/Locale Variants (V01–V03)

| ID | Reference PNG | Actual Route & Component | Status |
|---|---|---|---|
| C01 | `03-Client-Portal/01-Client-Dashboard.png` | `/client-portal/dashboard` → `ClientPortalDashboard` (Dashboard) | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| C02–C03 | `02-Requests-and-Drafts.png`, `03-Request-Detail.png` | `ClientPortalDashboard` → Requests & drafts | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| C04–C05 | `04-Quotation-Review.png`, `05-Payment-Status.png` | `ClientPortalDashboard` → Quotations / Payments & receipts | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| C06 | `06-Document-Review.png` | `/client-portal/documents/[id]` → `ClientDocumentReview` | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| C07–C08 | `07-Project-Dashboard.png`, `08-Change-Requests.png` | `ClientPortalDashboard` → Projects | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| C09–C10 | `09-Support-and-Alerts.png`, `10-Profile-and-Settings.png` | `ClientPortalDashboard` → Support & alerts / Profile | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| V01 | `04-Responsive-Variants/01-Intake-Mobile.png` | `/request-website` (375px / 390px compact numbered stepper & inline footer) | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| V02 | `04-Responsive-Variants/02-Client-Dashboard-Dark.png` | `/client-portal/dashboard` (Dark forest `#0E1613` / `#131E1A` tokens) | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
| V03 | `04-Responsive-Variants/03-Intake-Telugu.png` | `/request-website` (Complete EN/TE dictionary + Noto Sans Telugu) | VERIFIED (Code) / PENDING MANUAL VERIFICATION (Browser) |
