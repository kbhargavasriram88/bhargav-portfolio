# Bhargav Sri Ram — Dual Portfolio & Freelance Management Platform

**Core Philosophy:** *Learn • Build • Innovate • Create*  
**Identities:**
- **Common Selection Hub:** `/`
- **Developer Portfolio:** **Bhargav Tech 4.0** (`/portfolio`) — *Existing Production Site:* <https://bhargav-tech-solutions.netlify.app/>
- **Video Editor Portfolio:** **Bhargav Sri Ram — Video Editor** (`/video-editor`)
- **Unified Admin Panel:** **Bhargav Workspace** (`/admin`)

---

## 1. Technology Stack (Verified from `package.json`)
- **Framework:** Next.js `16.2.9` (App Router, Server Actions, `src/proxy.ts`)
- **Language:** TypeScript `^5`, React `19.2.4`
- **Styling & UI:** Tailwind CSS `^4`, Framer Motion `^12.40.0`, Lucide React, shadcn/Radix UI
- **Database:** MongoDB Atlas + Mongoose `^9.7.0` (`src/lib/mongodb.ts`)
- **Authentication:** NextAuth `^4.24.14` (JWT strategy, `bcryptjs` `^3.0.3`, `src/lib/auth.ts`)
- **Validation:** Zod `^4.4.3`
- **Media Storage (Server-Signed):** Cloudinary (`next-cloudinary` `^6.17.5`)
- **Email Delivery:** Resend (`^6.12.4`)
- **Deployment Target:** Netlify (`netlify.toml`, `@netlify/plugin-nextjs` `^5.15.13`)

---

## 2. Route Architecture

### Public Routes
- `/` — Common Portfolio Selection Page
- `/portfolio`, `/portfolio/request-website`, `/portfolio/certificates` (`/request-website`, `/certificates` aliases) — **Bhargav Tech 4.0** Developer Portfolio
- `/video-editor`, `/video-editor/work`, `/video-editor/work/[slug]`, `/video-editor/services`, `/video-editor/pricing`, `/video-editor/thumbnails`, `/video-editor/graphics` — **Bhargav Sri Ram — Video Editor** (English & Telugu, Light & Dark themes)
- `/video-editor/request-editing` — Bilingual Multi-Step Video Editing Request Form
- `/robots.txt`, `/sitemap.xml` — SEO directives (excludes private routes)

### Creative Client Portal (`/video-editor/client-portal/*`)
- Public auth views: `/login`, `/setup-account`, `/forgot-password`, `/reset-password`
- Protected views (`creative_client` role + active `ServiceMembership` + `ProjectMembership`): `/dashboard`, `/projects`, `/projects/[id]`, `/files`, `/uploads`, `/messages`, `/notifications`, `/profile`, `/settings`, `/review`, `/review/[id]`, `/revisions`, `/downloads`

### Unified Admin Panel (`/admin/*`, `admin` role)
- `/admin` — Unified Overview
- `/admin/development` (+ `/admin/projects`, `/services`, `/skills`, `/experience`, `/certificates`, `/testimonials`, `/requests`, `/freelance`, `/messages`, `/settings`)
- `/admin/creative` (+ `/requests`, `/clients`, `/projects`, `/content`)

---

## 3. Local Development Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment:** Copy `.env.example` to `.env.local` and fill in `MONGODB_URI`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, and optional `RESEND_API_KEY`, `ADMIN_EMAIL`, `CLOUDINARY_*`.
   See [docs/ENVIRONMENT_SETUP.md](./docs/ENVIRONMENT_SETUP.md).
3. **Run development server:**
   ```bash
   npm run dev
   ```
4. **Initialize creative defaults (optional, idempotent):**
   See [docs/DEPLOYMENT_GUIDE.md](./docs/DEPLOYMENT_GUIDE.md) for `seed-creative.ts` `--dry-run` and execution commands.

---

## 4. Verification & Build Commands
- `npx next typegen` — Generate App Router route types
- `npx tsc --noEmit` — TypeScript check
- `npm run lint` / `npx eslint src --quiet` — ESLint check
- `npm run build` (or `npx next build --webpack` on Windows if Turbopack hits junction issues) — Production build (requires network for `next/font/google`)
- `npm run start` — Start production server

---

## 5. Additional Documentation
- [docs/ENVIRONMENT_SETUP.md](./docs/ENVIRONMENT_SETUP.md) — Environment variables, Cloudinary & Resend setup
- [docs/DEPLOYMENT_GUIDE.md](./docs/DEPLOYMENT_GUIDE.md) — Netlify deployment, DB initialization, backup & rollback
- [docs/ADMIN_GUIDE.md](./docs/ADMIN_GUIDE.md) — Bhargav Workspace administrator operating guide
- [docs/CLIENT_PORTAL_GUIDE.md](./docs/CLIENT_PORTAL_GUIDE.md) — Creative Client Portal & Video Review guide
- [docs/QA_REPORT.md](./docs/QA_REPORT.md) — Verification results, limitations & release classification
