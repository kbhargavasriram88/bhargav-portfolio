# Kadali Bhargava Sri Ram

Personal developer portfolio and printable resume for Kadali Bhargava Sri Ram, a full-stack developer and B.Tech CSE (AI & ML) student.

## Run locally

```sh
npm ci
npm run dev
```

The portfolio and resume use built-in content when MongoDB is unavailable. For portfolio editing, the admin sign-in, and contact submissions, copy `.env.example` to `.env.local` and configure MongoDB and NextAuth. Set `NEXT_PUBLIC_SITE_URL` to the portfolio's public origin for canonical URLs and the sitemap. Set both `RESEND_API_KEY` and `ADMIN_EMAIL` if you want contact notifications.

To provision an administrator, set `PORTFOLIO_ADMIN_EMAIL` and `PORTFOLIO_ADMIN_PASSWORD` for the following command. It creates the account or updates the named account's credentials.

```sh
node --env-file=.env.local src/scripts/create-admin.js
```

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Portfolio with projects, education, skills, experience, and contact |
| `/resume` | Printable resume with an optional document link from Settings |
| `/certificates` | Published credentials, controlled by Settings |
| `/portfolio`, `/portfolio/certificates` | Permanent redirects to the portfolio and certificates |
| `/login`, `/api/auth/[...nextauth]` | Administrator sign-in and session handling |
| `/admin` | Portfolio admin overview |
| `/admin/projects`, `/admin/skills`, `/admin/experience` | Engineering content management |
| `/admin/certificates`, `/admin/messages`, `/admin/settings` | Credentials, inbox, and site settings |
| `/admin/development` | Permanent redirect to the admin overview |
| `/robots.txt`, `/sitemap.xml` | Search engine metadata |

## Production

Run `npm run build` to compile with Turbopack and check TypeScript. Start the built site with `npm run start`. The existing Netlify configuration builds and serves the Next.js app.
