# BTS Dynamic Client Onboarding — Operations, User Manuals & Runbooks

---

## 1. Admin User Manual (`/admin/development/onboarding`)

1. **Taxonomy & Questionnaires:** Click **Seed Draft Taxonomy** to load initial EN/TE draft categories, types, and sample questions. Review translations, validate rule graphs (cycles/dangling references are blocked automatically), and publish only approved items.
2. **Catalog & Pricing:** Define features with stable keys, dependencies, and conflicts. Publish a `CatalogVersion` snapshot. Configure integer-paise INR pricing rules (`FIXED`, `FREE`, `QUANTITY`, `TIER`, `CUSTOM`, `RECURRING`). No real prices exist until explicitly published. Missing/custom prices automatically trigger manual review.
3. **Coupons:** Issue normalized uppercase codes with validity window, min eligible subtotal, max cap, global & per-client limits. Single coupon per request by default; stacking disabled unless explicitly enabled.
4. **Pricing Disclosures:** Review incoming client requests in the **Disclosures** tab and Approve, Reject, or Revoke. Revocation immediately stops future itemized API responses.
5. **Quotations:** Issue immutable `QuoteVersion` snapshots (14-day default offer expiry, 50% default advance, optional manual line overrides or audited manual discount). Issuing a new version supersedes prior unaccepted versions and releases their reserved coupons.
6. **Payment Config & Verification:** Configure authorized business QR & payee instructions (placeholder/test only in dev/staging). In the Payments queue, inspect private proof uploads and verify **only against actual received bank/UPI records** outside the app. Verification creates 1 immutable `Receipt` and consumes reserved coupons once advance is met. Reversals require an audit reason and preserve full history.
7. **Document Templates & Release:** Seed/edit/publish **Compact Proposal** and **Detailed Phased Proposal** templates using only allowlisted placeholders. Generate drafts only after advance verification passes; preview PDF, then publish to client.
8. **Project Activation, Milestones & Outbox:** Activate projects in the **Projects, Clients & Audit** tab. Activation atomically revalidates all 8 conditions, creates 1 `DevelopmentProject`, initializes 4 default milestones, and enqueues deduplicated notifications.

---

## 2. Client Portal User Manual (`/client-portal/login` & `/client-portal/dashboard`)

1. **Start & Save Draft:** Open `/request-website` (EN/TE toggle, light/dark theme). Start as a guest or register/verify email to save drafts across devices.
2. **Request Feature Pricing:** Click **Request Feature Pricing** at any time; status updates automatically without clearing draft answers.
3. **Review & Accept Quote:** Review category-wise totals (or itemized lines if approved), recurring charges separately, advance due, and pre-payment terms. Explicitly accept the exact quote version before payment instructions appear.
4. **Submit Payment Evidence:** Transfer the advance via the displayed business QR/instructions, then upload proof (PNG/JPG/WEBP/PDF ≤ 5 MB) with UTR/transaction reference and paid amount. Wait for manual administrator verification and receipt issuance.
5. **Review & Approve Document:** Open `/client-portal/documents/[id]`, download the branded PDF, and either explicitly approve that exact version (typed name, role, consent checkbox) or request corrections with a note.
6. **Track Project:** Once activated, monitor milestones, submit Change Requests, and message Bhargav Tech Solutions in Support.

---

## 3. Legacy Migration & Rollback Runbook

### Dry-Run Audit (Default — Zero Writes)
```powershell
npx tsx src/scripts/migrate-legacy-requests.ts
```
- Outputs a sanitized JSON report (masked emails/phones, `eligibleForUpdate`, `skippedAlreadyMigrated`, `duplicateGroupsDetected` flagged without auto-merging).

### Staging Execution (Isolated Backup Only)
1. Take a full `mongodump` backup of the staging database and verify restore on a scratch DB.
2. Run:
   ```powershell
   $env:ALLOW_LEGACY_MIGRATION_WRITE="true"; npx tsx src/scripts/migrate-legacy-requests.ts --execute
   ```
3. Confirm all legacy `reference_id` values remain intact and `categoryId`/`businessTypeId` remain `null` until admin reviews and maps them.

### Instant Rollback
1. Set `ONBOARDING_V2_ENABLED=false` to immediately revert `/request-website` to the legacy 5-step form (also permanently accessible at `/request-website/legacy`).
2. All schema changes are additive; no legacy collections or fields are dropped.

---

## 4. Backup, Recovery & Security Maintenance Checklist

- **Backups:** Schedule daily automated MongoDB Atlas snapshots + pre-migration `mongodump`; test quarterly restore of `QuoteVersion`, `PaymentEvidence`, `Receipt`, `DocumentVersion`, `DocumentApproval`, and `DevelopmentProject`.
- **Private Assets:** Never store proofs, signatures, or client PDFs in `public/`. Rotate storage credentials periodically; verify `/api/onboarding/assets/[id]` returns `401`/`403` to unauthenticated/unrelated users.
- **Multi-Document Atomicity:** `src/lib/onboarding/transactions.ts` wraps activation, payment verify/reverse, quote issue/accept, and document publish/approve in MongoDB `ClientSession` transactions (`snapshot`/`majority`). Ensure production MongoDB Atlas runs as a replica set (standard on all Atlas tiers) so transactions are enforced; standalone local MongoDB falls back only when `NODE_ENV !== "production"`.
- **No Production Secrets in Git:** Verify `.env.local` and `.private-onboarding-assets/` remain gitignored.
