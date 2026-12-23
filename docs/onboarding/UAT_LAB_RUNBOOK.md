# BTS Onboarding UAT Lab Runbook (Fail-Closed Isolated Testing)

**Route:** `/admin/development/onboarding/uat`  
**API:** `/api/admin/onboarding/uat` (Admin-only, fail-closed)

The [autonomous execution report](AUTONOMOUS_UAT_EXECUTION_REPORT.md) documents the local `test:uat` harness and its evidence directory. Use an explicitly approved empty autonomous database for shared publication and payment-configuration tests. Keep existing UAT records and retained autonomous fixtures scoped to their own manifests.

---

## 1. Safe Environment Configuration (`.env.local` — Isolated UAT DB Only)

Never point the UAT Lab at a production database. Add these two variables to `.env.local` ONLY when connected to your isolated test MongoDB database:

```env
ONBOARDING_V2_ENABLED=true
ONBOARDING_UAT_ENABLED=true
ONBOARDING_UAT_ALLOWED_DB=<exact_isolated_uat_db_name>
```

### Server-Side Fail-Closed Checks
`evaluateUatEnvironmentSafety()` blocks all seed/reset writes if ANY of the following is true:
1. `NODE_ENV === "production"`
2. `ONBOARDING_UAT_ENABLED !== "true"`
3. `ONBOARDING_UAT_ALLOWED_DB` is empty
4. Active MongoDB database name does not **exactly** match `ONBOARDING_UAT_ALLOWED_DB`
5. Active MongoDB database name matches production patterns (`prod`, `production`, `live`, `main`)

---

## 2. Starting the Host Dev Server Cleanly on Windows

```powershell
Remove-Item -Recurse -Force .next\dev -ErrorAction SilentlyContinue
npm run dev
# If default Turbopack/Watchpack truncates deep routes on Windows, use:
# npm run dev:webpack
```

---

## 3. Running a Complete Synthetic UAT Cycle

1. Sign in as Administrator at `http://localhost:3000/login`.
2. Open `http://localhost:3000/admin/development/onboarding/uat`.
3. Confirm **1. Environment Isolation & Safety Gate** shows `ISOLATED UAT READY` with your isolated DB name.
4. Click **Initialize Synthetic Demo Data**:
   - Creates a tracked `UAT-YYYYMMDD-XXXXXX` run with published test taxonomy, 4 SRS questionnaires, 16 features, test pricing rules, `DEMO10` (₹1,000 off) & `EXPIRED10` coupons, placeholder payment config, draft proposal templates, `Lotus Lens Studio` & `Empty Client` accounts (password: `UatTest#2026`), an issued quote, and an active project with 4 milestones + 1 change request.
5. Open a separate **Incognito Window** to test Guest (`/request-website`) and Client (`/client-portal/login`) flows without mixing admin cookies.
6. Record your pass/fail outcomes in the **46-Screen Checklist** tab and export the redacted JSON report.
7. When finished, click **Dry-Run Reset Preview** to verify `nonFixtureRecordsTouched: 0`, then enter the exact `runId` and click **Reset Manifest-Owned Fixtures**. Only IDs stored in that run's manifest are deleted.
