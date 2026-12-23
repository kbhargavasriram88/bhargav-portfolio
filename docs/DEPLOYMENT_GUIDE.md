# Deployment, Database & Rollback Guide

## 1. Netlify Deployment Configuration

The repository includes `netlify.toml` and `@netlify/plugin-nextjs` (`^5.15.13`) in `package.json`:

- **Build command:** `npm run build` (note: if Turbopack encounters Windows junction issues locally, `npx next build --webpack` is verified; on Netlify Linux containers, `npm run build` runs Next.js `16.2.9`).
- **Publish directory:** `.next`
- **Node.js runtime:** Node.js `20.x` or `22.x` recommended (local verification used Node `v25.7.0`).
- **Next.js Features Used:**
  - App Router (`src/app/`)
  - Server Actions (`src/actions/*.ts`)
  - Middleware / Proxy (`src/proxy.ts` matching `/admin/:path*`)
  - Dynamic routes (`/video-editor/work/[slug]`, `/video-editor/client-portal/projects/[id]`, `/video-editor/client-portal/review/[id]`)
  - `next/font/google` (`Inter` in `src/app/layout.tsx`) — requires outbound internet access during build (`fonts.googleapis.com`).
  - `images: { unoptimized: true }` in `next.config.ts`.

### Staging / Preview Deployment Checklist
1. Use a **separate MongoDB Atlas database** for staging (never point staging at production `MONGODB_URI`).
2. Set `NEXTAUTH_URL` to the exact staging URL and generate a unique `NEXTAUTH_SECRET` (`openssl rand -base64 32`).
3. Configure `RESEND_API_KEY`, `ADMIN_EMAIL`, and `CLOUDINARY_*` using non-production/test credentials.
4. Verify `/`, `/portfolio`, `/video-editor`, `/robots.txt`, `/sitemap.xml`, `/admin` (redirect to `/login`), and `/video-editor/client-portal/dashboard` (redirect to `/video-editor/client-portal/login`).

---

## 2. Database Initialization & Safety

### Creative Content Initialization (`src/scripts/seed-creative.ts`)
- **Purpose:** Idempotently initializes `CreativeSettings` (`key: "default"`), 8 `CreativeService` docs, 4 `CreativePackage` docs (all `CUSTOM_QUOTE`, no unapproved prices), and 10 `CreativeFaq` docs using `$setOnInsert` so existing edited records are never overwritten.
- **Production Safety Guard:** Refuses to run when `NODE_ENV=production` unless `--allow-prod` is explicitly passed.
- **Dry-Run Verification (No DB Writes):**
  Because `seed-creative.ts` imports TypeScript modules, compile it to a temporary folder with `tsc` and execute with Node:
  ```powershell
  npx tsc src/scripts/seed-creative.ts --outDir .tmp-seed --module commonjs --moduleResolution node --target es2022 --esModuleInterop --skipLibCheck
  node .tmp-seed/scripts/seed-creative.js --dry-run
  ```
  *(Ensure `MONGODB_URI` is set in the shell environment when running without `--dry-run`.)*

---

## 3. Backup & Rollback Strategy

### Before Any Production Release
1. **Record Current Git Commit & Netlify Deploy ID:** Note the active `main` commit SHA and current stable Netlify deploy in the Netlify Dashboard.
2. **Export MongoDB Atlas Snapshot:** Trigger an on-demand Atlas backup or `mongodump` of all collections before running any schema or seed changes.
3. **Additive-Only Database Changes:** Creative collections (`creative*`, `projectmemberships`, `servicememberships`, `passwordresettokens`) are additive and do not alter existing developer collections (`projects`, `services`, `skills`, `experiences`, `certificates`, `testimonials`, `settings`, `websiterequests`, `contactmessages`).

### Rollback Procedure
1. **Application Rollback:** In Netlify Dashboard -> **Deploys**, select the previous known-good deploy and click **Publish deploy** (or `git revert` on a branch).
2. **Environment Rollback:** Restore any changed Netlify environment variables (`NEXTAUTH_URL`, `NEXTAUTH_SECRET`, etc.).
3. **Database Rollback:** Note that rolling back app code does **not** roll back database writes. Because all Phase 1–9 schema additions are additive, the previous developer portfolio release remains compatible with existing developer collections; if a full point-in-time restore is needed, restore the MongoDB Atlas snapshot taken prior to release.
4. **Post-Rollback Verification:** Verify `/`, `/portfolio`, `/login`, and `/admin` load and return expected HTTP status codes.

---

## 4. Monitoring & Error Handling
- **Server Actions & Auth:** Protected actions log sanitized errors server-side without returning stack traces, tokens, or secrets to clients.
- **Rate Limiting:** `CreativeRateLimit` (`src/lib/creative/rate-limit.ts`) tracks request submissions, client logins, and password resets using hashed keys + TTL indexes.
- **Audit Trail:** `CreativeAuditLog` records administrative provisioning, draft publication, revision, approval, and deliverable release actions.
