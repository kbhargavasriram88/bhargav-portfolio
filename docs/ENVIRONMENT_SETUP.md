# Environment Setup Guide

This document describes all environment variables used by the **Bhargav Sri Ram Dual Portfolio & Freelance Management Platform**, including core requirements, Cloudinary private media setup, and Resend email setup.

> **Security Rule:** Never commit `.env.local` or `.env` to Git (both are excluded by `.gitignore`). Never prefix privileged credentials with `NEXT_PUBLIC_`.

---

## 1. Environment Variables Reference

| Variable | Category | Local Dev | Staging | Production | Behavior When Missing |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `MONGODB_URI` | **Core (Required)** | Required | Required (separate DB) | Required | `dbConnect()` throws; dynamic routes, auth, requests, and admin/portal fail. |
| `NEXTAUTH_SECRET` | **Core (Required)** | Recommended (dev fallback exists) | Required | Required | Falls back to dev string in `src/lib/auth.ts` (unsafe for staging/prod). |
| `NEXTAUTH_URL` | **Core (Required)** | `http://localhost:3000` | Staging URL | Production URL | Falls back to `http://localhost:3000` for invitation/reset links and `netlify.app` for `robots.ts`/`sitemap.ts`. |
| `RESEND_API_KEY` | **Email (Client/Admin)** | Optional | Required for email tests | Required for email workflows | Invitation, password reset, request acknowledgment, and admin alert emails are skipped/blocked. |
| `ADMIN_EMAIL` | **Email (Admin Alerts)** | Optional | Recommended | Required | Creative request admin alerts are skipped (`notification.adminEmailStatus: "skipped"`). |
| `CLOUDINARY_CLOUD_NAME` | **Private Media** | Optional | Required for media tests | Required for private uploads/review | Private draft uploads, client file uploads, signed playback, and deliverable downloads fail/stay disabled. |
| `CLOUDINARY_API_KEY` | **Private Media** | Optional | Required for media tests | Required for private uploads/review | Direct signed Cloudinary upload signatures cannot be generated. |
| `CLOUDINARY_API_SECRET` | **Private Media** | Optional | Required for media tests | Required for private uploads/review | Server-side SHA-1/SHA-256 signature generation and signed playback URLs fail. |

---

## 2. Cloudinary Configuration Guide (Private Media & Video Review)

The platform's storage adapter (`src/lib/creative/storage-adapter.ts`) and review actions (`src/actions/creative-review.ts`, `src/actions/creative-portal.ts`) use **server-signed authenticated uploads** (`type=authenticated`) so raw client footage, draft cuts, and deliverables are never exposed via guessable public URLs.

### Step-by-Step Setup
1. Create or sign in to a **Cloudinary** account.
2. Open **Dashboard -> Programmable Media -> API Keys** and copy:
   - `Cloud Name` -> `CLOUDINARY_CLOUD_NAME`
   - `API Key` -> `CLOUDINARY_API_KEY`
   - `API Secret` -> `CLOUDINARY_API_SECRET` (keep strictly server-side).
3. In Cloudinary **Settings -> Security**:
   - Ensure **Strict Transformations** / **Authenticated Delivery** is enabled if you restrict derived transformations.
   - Verify `authenticated` upload type is enabled for your account.
4. Add the three variables to `.env.local` (for local testing) and your Netlify environment settings (for staging/production).

### How the Implemented Workflow Works
1. **Signed Upload Request:** Admin (`initiateDraftVersionUploadAdmin`) or authorized client (`requestCreativeFileUpload`) requests a short-lived server-generated Cloudinary signature with `type=authenticated` and a scoped `public_id`.
2. **Direct Browser-to-Cloudinary Upload:** The browser uploads directly to `https://api.cloudinary.com/v1_1/<cloud_name>/<resource_type>/upload`, avoiding Next.js serverless body size limits.
3. **Upload Completion Verification:** The client/admin confirms the upload (`confirmCreativeFileUpload` / `publishDraftVersionForReviewAdmin`), and the server validates safe HTTPS/Cloudinary URLs via `validateSafeMediaUrl` (`src/lib/creative/media-security.ts`).
4. **Authorized Playback & Downloads:** Every playback or download request checks session + `ProjectMembership` (or admin role) and returns a **time-limited signed URL** (default TTL: `3600s` for playback, short-lived download signature).
5. **Failure Handling:** When any `CLOUDINARY_*` variable is missing, `isCloudinaryConfigured()` returns `false` and the platform refuses private uploads rather than falling back to public URLs.

### Plan & Limit Notes
- Cloudinary Free plans enforce monthly credit/storage/bandwidth caps and per-file video upload size limits (typically 100 MB on Free tier for video uploads).
- Do not upload real client footage into a shared/dev account during testing; use small synthetic test clips.

---

## 3. Resend Configuration Guide (Emails & Account Provisioning)

Resend is used for creative request acknowledgments, admin alerts, client portal invitations, and password-reset links (`src/actions/creative-requests.ts`, `src/actions/creative-provisioning.ts`, `src/actions/contact.ts`, `src/actions/websiteRequest.ts`).

### Step-by-Step Setup
1. Sign in to **Resend** and create an API key under **API Keys**.
2. Add `RESEND_API_KEY=re_...` and `ADMIN_EMAIL=<your-admin-email>` to `.env.local` and Netlify environment variables.
3. Under **Domains** in Resend, add and verify your sending domain (DNS TXT/MX/CNAME records) so emails are not restricted to Resend's sandbox test recipient.

### Email Workflows & Security Guarantees
- **Editing Request Acknowledgment & Admin Alert:** Sends a reference ID (`CR-...`) to the requester and an alert to `ADMIN_EMAIL` (if set).
- **Client Invitation (`createCreativeInvitationAdmin`):** Generates a high-entropy 32-byte token, stores **only its SHA-256 hash** in MongoDB (`CreativeInvitation`), and emails the setup link (72-hour expiration). Plaintext tokens and passwords are never logged or stored.
- **Password Reset (`requestCreativePasswordReset`):** Generates a hashed reset token with 1-hour expiration and invalidates active sessions (`sessionVersion` increment) upon reset completion.
- **When Unconfigured:** Missing `RESEND_API_KEY` marks email delivery as skipped/blocked without crashing public request submission; admin-triggered invites/resets report the missing email configuration.
