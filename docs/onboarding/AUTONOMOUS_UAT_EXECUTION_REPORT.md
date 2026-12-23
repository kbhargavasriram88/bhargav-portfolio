# G6-B2 Autonomous UAT Execution Report

**PARTIALLY VERIFIED — BLOCKED.** The original database comparison found changes the owner did not recognize. The isolated test run verified important onboarding controls, but did not close the complete request-to-activation journey or the required edge-case and visual coverage.

## Scope and environment

| Item | Recorded value |
|---|---|
| Run | `AU-20261222-a01` |
| Branch and base | `feat/dynamic-client-onboarding` at `2bff7c5` with pre-existing worktree edits |
| Tooling | Node `25.7.0`, npm `11.10.1`, Next.js `16.2.9`, Vitest, Chromium `159.0.8154.108` through `playwright-core` |
| Existing workspace | `http://localhost:3000`, `portfolio_uat` |
| Approved isolated run | `http://127.0.0.1:3100`, `portfolio_uat_autonomous`, MongoDB replica set |
| Adapter checks | Authenticated UAT Lab reported local private disk and the local test notification sink. The isolated process received no external adapter credentials. |
| Design material | The UI master, remediation master, and design archive were available. The SRS was read in the appendix of the v1.2 master because a separately named SRS file was unavailable. |

The owner approved the empty autonomous database for tests that change shared publication state. The test process used a separate copy of the current application and separate local storage. The original database was included only in read-only checks and the controlled browser save-failure test, which intercepted every write. The autonomous fixture database was retained for inspection.

## Verification and preservation results

| Check | Result |
|---|---|
| Baseline typegen, TypeScript, Vitest | Passed. Vitest ran 76 tests in 14 files. |
| Final typegen and TypeScript | Both exited `0`. |
| Final full test suites | Two consecutive single-worker runs passed 76 of 76 tests in 14 files. Both included the Chromium PDF benchmark. Vitest reported its existing future config-loader warning. |
| Unique executed UAT checks | 75 total. 62 passed, one was fixed and retested, and 12 remained failed in the latest attempt. These are executable case counts across browser, API, isolation, transaction, and build checks. |
| Isolated development browser and API | The main authenticated retry passed 49 cases and failed 13. The downstream continuation passed 11 and failed 5, including cases repeated from the main retry. The machine report preserves the attempts and deduplicates final case counts. |
| Isolated local build | `next build --webpack` exited `0` in 106.8 seconds and generated 50 static pages. The built app served the legacy intake with HTTP `200`, with V2 disabled. |
| Built compatibility retest | Seven independent Chromium routes passed with V2 disabled, including both portfolios, both intake URLs, the explicit legacy route and both client login pages. `compatibility-retest.json` |
| Browser runtime limitation | While webpack was compiling `/portfolio`, browser loads and independent requests to previously working URLs timed out with no HTTP response. The resumed isolated run recovered import and publication cases, but hit further sign-in and request-route timeouts. |
| Visual comparison | P01, A06 and V03 were compared with the supplied reference images. The other 43 original references did not receive a completed comparison. Owner visual sign-off remains pending. |

The original database comparison covered 54 baseline records across 71 collections. It found **no removals** and no changes to the six catalog features, one taxonomy category, two taxonomy types, or one questionnaire version. It found one added placeholder payment configuration, one related admin audit event, and one changed guest draft. Read-only audit metadata placed the configuration save at 19:29:34 IST and the draft save at 19:30:09 IST on December 22. The owner did not recognize either change. Their source remains unconfirmed. The original records were left in place, and the preservation gate did not pass. `owner-inventory-before.json`, `owner-inventory-after.json`, `owner-drift-audit.json`

The approved autonomous database began empty and retained every test-created record. The final inventory includes four catalog features, two snapshots, five synthetic development clients, four drafts, one request and one request version. The request records were present after a timeout, but the test did not capture the successful submit response or verify the browser confirmation. No quotation, payment evidence, receipt, released document or project was present in that final inventory. The fixture cleanup artifact is a dry run only. `fixture-cleanup-dry-run.json`

## Defects and decisions

| Severity | Finding | Evidence and disposition |
|---|---|---|
| P2 | Missing portfolio fallback image | The existing `/placeholder-profile.svg` reference returned `404`. The restored [fallback SVG](../../public/placeholder-profile.svg) returned `200` with `image/svg+xml` in the isolated run. |
| P2 | Continue advanced after a failed draft save | The browser intercepted a draft POST and returned `503`. The old form navigated to Business Discovery. The [intake handler](../../src/components/onboarding/DynamicOnboardingForm.tsx#L447) now waits for a successful save. The same test retained Contact Information and the entered values. Neither attempt forwarded a write. |
| P2 | Concurrent initialization produced duplicate default settings | The isolated namespace was empty at startup and contained two default Settings documents after read traffic. [The Settings initializer](../../src/actions/settings.ts#L7) reads before creating. Both autonomous records were retained. A data and indexing decision is required before changing singleton initialization. |
| P1 candidate | Explicit consent was absent from the observed contact screen | The supplied P01 design shows a privacy-consent control. The application screenshot did not show it, and the [submission path](../../src/app/api/onboarding/requests/[id]/submit/route.ts) sets a legacy acceptance flag while constructing the request. The required consent semantics need owner review. |
| P0 candidate | Empty-database admin bootstrap | [Credentials provider source](../../src/lib/auth.ts#L19) creates a predefined administrator when the users collection is empty. The isolated runner pre-created its synthetic administrator and signed in normally. Release review needs an explicit bootstrap policy. |
| UAT harness | Initial sign-in check timed out during cold route compilation | The provider returned `200` before the `/admin` route finished compiling. The retry measured the normal credentials callback and independently verified the session against the guarded UAT endpoint. |

## Repeat the checks

Use the existing local configuration and an explicitly approved empty `portfolio_uat_autonomous` database. Each new run requires a unique `AU-YYYYMMDD-suffix` identifier. The harness refuses an occupied port, an unexpected branch or database, and a nonempty database unless resuming its own failed bootstrap. It retains fixture data and never clears a database.

```powershell
node --env-file=.env.local tests/e2e/onboarding/inventory.mjs AU-YYYYMMDD-suffix before
npm run test:uat -- AU-YYYYMMDD-suffix
node --env-file=.env.local tests/e2e/onboarding/local-build.mjs AU-YYYYMMDD-suffix
node --env-file=.env.local tests/e2e/onboarding/inventory.mjs AU-YYYYMMDD-suffix fixtures
node --env-file=.env.local tests/e2e/onboarding/inventory.mjs AU-YYYYMMDD-suffix after
node_modules\.bin\next.cmd typegen
node_modules\.bin\tsc.cmd --noEmit
npm test -- --maxWorkers=1
```

The case evidence is written under `artifacts/onboarding-uat/AU-20261222-a01/`. The directory is ignored by Git. Credentials, session state, and raw response bodies are excluded from the exported results. The final case matrix and run status appear below.

## Verification coverage

The [machine-readable report](AUTONOMOUS_UAT_RESULTS.json) lists the exact attempts, times, observed HTTP statuses, assertions, and artifacts. A repeated case is counted once by its latest outcome. Setup retries and initial failures remain in the attempts history. The 21 original `T01`–`T21` scenarios in the UI master correspond in order to `AU01`–`AU21`. The live manual identifiers remain separate. Manual T02.2 maps to AU03, manual T03 maps to AU04, and manual T04.1–T04.4 map to AU05 and the Step 4 portion of AU06.

| Scenario | Verified evidence or remaining scope |
|---|---|
| AU01 Startup and routes | The isolated runtime served all 13 tested admin GET routes as `200` for an authenticated admin and returned `401` for a logged-out actor. Bulk import's authenticated surface is POST-only. The public selector and placeholder asset loaded. Compatibility route timeouts appear in the attempt log. |
| AU02 UAT Lab | Runtime database, local adapters, isolation badge, and checklist persistence passed. An unregistered reset preview returned `404`. Full seed replay, scoped reset, and export sanitization coverage remain. |
| AU03 Taxonomy | Synthetic category/type creation, blank descriptions, duplicate and invalid input, and publication visibility passed. Full browser taxonomy authoring, ordering, and archived-history coverage remain. |
| AU04 Questionnaire | A bad section reference returned `400`, a draft was hidden, and the published localized questionnaire resolved for the correct type. Unknown valid ObjectId returned `404`. Branch/option permutations and historical version pinning remain. |
| AU05 Catalog and rules | A synthetic feature was created through the editor and persisted after refresh. Duplicate `409`, unknown dependency `400`, draft invisibility, public publication, and snapshot creation passed. A separate fixture was edited and archived. Its prior snapshot retained it while the live catalog hid it. The owner's six features were excluded. Step 4 browser visibility, pricing mode, precedence, and dependency permutations remain. |
| AU06 Intake | Empty-input validation passed in Chromium. Guest Continue created a draft with HTTP `201` and reached Business Discovery. The complete seven-step journey timed out and remains unverified. |
| AU07 Draft ownership | Two guest contexts were used. The owner could save/reload and saw its new revision. Stale revision returned `409`; foreign GET/PATCH returned `403`. Cross-device and competing-transaction coverage remain. |
| AU08 Identity | Three synthetic clients registered and verified through the test sink, signed in, reached the portal, and were denied admin access. Two subsequent workflow accounts registered and verified but did not complete the browser sign-in assertion in time. Claim, replay, expiry and resend coverage remain incomplete. |
| AU09 Disclosure | Public preview redaction passed. Client approval, rejection and revocation require evidence from the downstream journey. |
| AU10 Coupons and arithmetic | A synthetic 120,000-paise fixed price less 10% produced 108,000 paise. Invalid decimal price, excess percentage, and unpublished coupon were denied. The preview created no redemption. Caps, date boundaries, last-use contention and other price modes remain. |
| AU11 Quote lifecycle | Browser submission and the alternate API path timed out before a success response could be verified. A synthetic request and version exist. Quote issue, acceptance, expiry and supersession remain open. |
| AU12 Test evidence | The synthetic configuration was saved and read back with no QR. Quote acceptance and subsequent private upload checks could not run. |
| AU13 Reconciliation | The verified payment prerequisite was unavailable. Receipt replay, partial-payment, rejection and reversal remain open. |
| AU14 Documents | The Chromium PDF benchmark passed on both final full-suite runs. This benchmark is separate from signed-in document generation, release, PDF review and approval. |
| AU15 Activation | The downstream sequence records actual project and milestone postconditions if reached. Full prerequisite isolation, concurrency and reversal are separate requirements. |
| AU16 Portal/admin operations | Verified client portals returned `200`. Full request and project surface interactions, profile/update preferences, and support workflows remain. |
| AU17 Role/privacy | Logged-out, admin, independent guests, and verified dev clients were exercised through normal routes. Complete creative-role and owner/resource/method coverage remains. |
| AU18 Failure recovery | The reversible browser `503` simulation reproduced progression after a failed save and verified the fix. Pagination, search, filters and other failure states remain. |
| AU19 Responsive/localized | Desktop and 375px Chromium captures exist for the exercised views. Telugu text rendered and the mobile document did not overflow horizontally. The remaining viewport, theme, keyboard and screen-reader matrix remains. |
| AU20 Compatibility and build | The isolated `next build --webpack` generated 50 static pages. At `127.0.0.1:3101`, all seven built compatibility routes passed in Chromium with V2 disabled. Development-route stability and the full dual-portfolio interaction matrix remain open. |
| AU21 Storage/transactions/readiness | The isolated replica-set aborted a real test transaction without persisting its sentinel. Private adapter and sink were confirmed. Full live app rollback/contending writes, Cloudinary and Netlify staging were outside the completed evidence. |

### Bulk import

| Group | Evidence | Coverage still required |
|---|---|---|
| BI01 Questionnaire | Multipart CSV preview wrote nothing. The explicit commit stored a draft questionnaire. | JSON, TXT, MD, PDF, UI editing and format-specific edge cases |
| BI02 Taxonomy | Multipart CSV preview wrote nothing. The explicit commit stored a draft category and type. | JSON, TXT, PDF, parent/reference edge cases and UI editing |
| BI03 Catalog | Multipart CSV preview wrote nothing and commit created a draft. The real upload control previewed a file based on the downloaded sample in the earlier run, and its repeat attempt timed out. | JSON, TXT, PDF, paste/file precedence, and repeat/duplicate semantics |
| BI04 Pricing | Multipart CSV preview changed no records; commit stored the 925-paise draft rule. | JSON, unsupported formats, references, duplicate and overlap behavior |

### Screen matrix

The matrix records observed subcases. “Partial” means at least one relevant interaction was exercised. It does not represent owner approval or a full pass of that screen. “Open” means no direct functional browser result has been established for that surface.

| ID | Surface | Evidence |
|---|---|---|
| P01 | Client Information | Partial, required fields and recovery in `AU06-01` and `AU18-save-failure` |
| P02 | Business Discovery | Partial, guest browser progression in `AU06-guest-browser-start` |
| P03 | Dynamic Requirements | Public schema verified in `AU04-01`; browser journey outcome is separate |
| P04 | Website & Features | The isolated publication and snapshot passed; Step 4 is covered only if the journey recorded its capture |
| P05 | Design & Planning | Open outside the main browser journey |
| P06 | Quotation & Discount | Quote arithmetic and redaction verified through `AU10-01`; browser workflow is separate |
| P07 | Submission Confirmation | Browser submission result is in `AU06-02` |
| P08 | Email Verification | Partial, real local registration/verification and browser sign-in |
| P09 | Quote Review & Acceptance | Open outside downstream workflow cases |
| P10 | Advance State | Open outside downstream workflow cases |
| A01 | Onboarding Overview | Partial, loading the onboarding workspace and backing GETs |
| A02 | Business Taxonomy | API lifecycle evidence in `AU03`; browser lifecycle open |
| A03 | Taxonomy Editor | API field validation verified; editor interaction open |
| A04 | Questionnaire Builder | Draft and publication API evidence; builder interaction open |
| A05 | Questionnaire Preview | Published schema checked; interactive preview open |
| A06 | Feature Catalog | Partial, create, reload and public publication in `AU05` |
| A07 | Feature Editor | Partial, bilingual fixture submitted through the real form |
| A08 | Pricing Rules | Admin listing and price lifecycle API evidence in `AU01`/`AU10` |
| A09 | Pricing Editor | API paise boundary tested; direct editor flow open |
| A10 | Coupon Management | API draft/published lifecycle verified |
| A11 | Coupon Editor | API percentage bound verified; browser editor open |
| A12 | Disclosures | Public redaction verified; signed-in outcomes in downstream cases |
| A13 | Website Requests | Authorized GET checked; browser review open |
| A14 | Quotation Editor | API outcomes in downstream cases; browser editor open |
| A15 | Payment Verification | API outcomes in downstream cases; browser review open |
| A16 | Payment Settings | Authorized GET checked; synthetic configuration result reported separately |
| A17 | Document Templates | Authorized GET checked; browser editing open |
| A18 | Document Release | API results if reached; browser release flow open |
| A19 | Projects & Activation | Activation result if reached; browser readiness matrix open |
| A20 | Project Management | Open |
| A21 | Client Management | Open |
| A22 | Notifications & Audit | Local adapter confirmed; UI workflows open |
| A23 | Onboarding Settings | UAT Lab isolation passed; settings persistence open |
| C01 | Client Dashboard | Partial, verified client sessions reached dashboard and loaded portal API |
| C02 | Requests & Drafts | Partial, draft ownership and persistence tested; browser filter/delete open |
| C03 | Request Detail | Open outside downstream submission evidence |
| C04 | Quotation Review | API outcomes in downstream cases; browser flow open |
| C05 | Payment Status | API outcomes in downstream cases; browser flow open |
| C06 | Document Review | API outcomes in downstream cases; browser flow open |
| C07 | Project Dashboard | Open |
| C08 | Change Requests | Open |
| C09 | Support & Alerts | Open |
| C10 | Profile & Settings | Open |
| V01 | Mobile Intake | Partial, verified 375px render and a reachable language control |
| V02 | Dark Client Dashboard | Open |
| V03 | Telugu Intake | Partial, translated Step 1 at 375px, with no horizontal overflow |

### Change summary

The run added the [browser/API harness](../../tests/e2e/onboarding/), a single `test:uat` package script, the ignored artifact directory, the two application fixes listed above, and the onboarding report updates. It added no dependencies. The final `git diff --stat` for tracked files also included the pre-existing worktree changes and reported 12 files, 1,342 insertions and 37 deletions. The new harness, report and most onboarding sources were untracked and therefore outside that stat. Work stayed on `feat/dynamic-client-onboarding`. There was no merge, deployment, production enablement, database reset, external notification delivery, or real payment.

### Visual observations

- **P01**. The verification capture uses the same three-column intake structure as the reference. The actual navigation header belongs to the established developer portfolio. The screenshot shows a validation state, and the reference shows a populated draft and an explicit privacy-consent control. The visible Step 1 implementation did not show that control. The visual and consent requirements require their own review. `P01-required-fields.png`
- **A06**. The actual page places the feature list inside commercial tabs and a nested workspace sidebar. The reference shows a standalone table with search, category and status filters. The actual captured list has the authoring actions, but lacks those visible filters. `A06-catalog-draft.png`
- **V03**. Telugu Step 1 text and fields wrapped within the 375px capture, and the app document reported no horizontal scroll. The supplied reference is a desktop Step 2 state. This establishes partial localization evidence. `V01-V03-intake-telugu.png`
