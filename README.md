<p align="center">
  <img src="public/icon-192.png" width="96" height="96" alt="Equa logo" />
</p>

<h1 align="center">Equa</h1>

<p align="center"><strong>Beautiful math, typed fast.</strong></p>

<p align="center">
  <a href="https://github.com/VJnCode/Latex_editor/actions/workflows/ci.yml"><img src="https://github.com/VJnCode/Latex_editor/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FVJnCode%2FLatex_editor&env=BETTER_AUTH_SECRET&envDescription=Session%20signing%20secret%20(min%2032%20chars)&stores=%5B%7B%22type%22%3A%22integration%22%2C%22integrationSlug%22%3A%22neon%22%2C%22productSlug%22%3A%22neon%22%7D%5D"><img src="https://vercel.com/button" alt="Deploy with Vercel" /></a>
</p>

Equa is a LaTeX equation editor. Pick symbols from a visual palette or type LaTeX,
see a live KaTeX preview, export to **PNG / SVG / MathML**, and save equations to a cloud
library with shareable public pages.

## Features

- **Editor** — CodeMirror 6 with LaTeX syntax highlighting, bracket matching and search.
- **Symbol palette** — 250+ symbols in 12 categories (Greek, operators, relations, arrows,
  fractions, scripts & accents, calculus, big operators, brackets, matrices & cases, logic &
  sets, functions), rendered live with KaTeX and searchable (`/`). Templates like `\frac{}{}`
  place the cursor in the first slot and wrap any selected text.
- **Live preview** — display/inline mode, zoom, inline parse errors that keep the last valid render.
- **Export** — PNG (white or transparent), SVG, copy as image, copy MathML (pastes into Word /
  Google Docs), copy LaTeX.
- **Sharing** — account-free share links (equation encoded in the URL fragment) and public pages
  with Open Graph preview images for saved equations.
- **Accounts & library** — email/password plus optional GitHub/Google sign-in; private by
  default; search and pagination.
- **History** — every save of a library equation is kept as a version you can open or restore
  (last 100 per equation), plus a device-local "Recent" list that works without an account
  (`Ctrl/⌘ ⇧ H`).
- **Works offline-first** — unsaved drafts autosave to the browser.
- **Keyboard shortcuts** — `Ctrl/⌘ S` save · `Ctrl/⌘ ⇧ C` copy LaTeX · `Ctrl/⌘ ⇧ E` export PNG · `/` search symbols.
- **Accessible** — semantic landmarks, labelled controls, keyboard navigation, reduced-motion support,
  light/dark/system themes.

## Tech stack

| Layer      | Choice                                                                                                                         |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Framework  | [Next.js 16](https://nextjs.org) (App Router, Cache Components / PPR), React 19, TypeScript (strict)                           |
| UI         | Tailwind CSS v4, [shadcn/ui](https://ui.shadcn.com) (Radix), [Motion](https://motion.dev), lucide icons                        |
| Math       | [KaTeX](https://katex.org) (rendered on the server and client)                                                                 |
| Database   | PostgreSQL via [Drizzle ORM](https://orm.drizzle.team); [PGlite](https://pglite.dev) (embedded Postgres) for local dev & tests |
| Auth       | [Better Auth](https://better-auth.com) — sessions in Postgres, rate-limited, CSRF-protected                                    |
| Validation | Zod (shared by server actions, REST API and forms)                                                                             |
| Testing    | Vitest (unit + DB integration), Playwright (E2E, desktop + mobile)                                                             |
| Delivery   | [Vercel](https://vercel.com) (Fluid compute, Analytics, Speed Insights), GitHub Actions CI, Docker as an alternative           |

## Quick start

Requires **Node.js 26 LTS** (see `.nvmrc`; `nvm use` picks it up).

```bash
npm install
cp .env.example .env.local   # optional — defaults work out of the box
npm run dev                  # migrates the local DB, then starts http://localhost:3000
```

No database setup is needed: without `DATABASE_URL`, the app uses an embedded Postgres
(PGlite) stored in `./.data`. To develop against real Postgres instead:

```bash
docker compose up -d db
echo "DATABASE_URL=postgres://postgres:postgres@localhost:5432/equa" >> .env.local
npm run dev
```

## Scripts

| Script                    | What it does                                                      |
| ------------------------- | ----------------------------------------------------------------- |
| `npm run dev`             | Apply migrations, start the dev server                            |
| `npm run build` / `start` | Production build / serve                                          |
| `npm run check`           | Typecheck + lint + format check + unit tests (run before pushing) |
| `npm test`                | Unit & integration tests (Vitest, in-memory Postgres)             |
| `npm run test:e2e`        | End-to-end tests (Playwright; starts the dev server)              |
| `npm run db:generate`     | Create a SQL migration after editing `src/server/db/schema.ts`    |
| `npm run db:migrate`      | Apply pending migrations                                          |
| `npm run db:studio`       | Browse the database (Drizzle Studio)                              |
| `npm run icons`           | Regenerate favicon / app icons from `src/app/icon.svg`            |

## Project structure

```
src/
  app/                    Routes (App Router)
    page.tsx              Editor (static shell)
    edit/[id]/            Edit a saved equation (auth)
    library/              Your saved equations (auth)
    e/[id]/               Public equation page + Open Graph image
    (auth)/               Sign in / sign up
    actions/              Server Actions (mutations used by the UI)
    api/auth/[...all]     Better Auth handler
    api/v1/equations      REST API
    api/health            Liveness/readiness probe
  components/
    editor/               Workspace, CodeMirror editor, palette, preview, save dialog
    library/, auth/       Feature components
    ui/                   shadcn/ui primitives
  lib/                    Framework-agnostic logic (shared client + server)
    latex/                Symbol catalog, snippet insertion, safe KaTeX rendering
    validation.ts         Zod schemas — single source of truth for input rules
    share.ts, export.ts   Share links, image/MathML export
  server/                 Server-only code
    db/                   Drizzle schema, client factory (Postgres | PGlite), migrator
    auth.ts, session.ts   Better Auth config, Data Access Layer (getCurrentUser)
    equations.ts          Repository: every query is scoped to the authenticated owner
    http.ts, rate-limit.ts  REST helpers (problem+json errors, Postgres-backed rate limiting)
drizzle/                  Generated SQL migrations (committed)
e2e/                      Playwright tests
```

## REST API

All endpoints require a signed-in session cookie and return JSON. Errors use
[RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) `application/problem+json`. Responses carry
`X-Request-Id` and `RateLimit-*` headers (120 req/min per user; 30/min for creates).

| Method   | Path                                               | Description                                                  |
| -------- | -------------------------------------------------- | ------------------------------------------------------------ |
| `GET`    | `/api/v1/equations?q=&limit=&cursor=`              | List your equations (newest first, keyset-paginated)         |
| `POST`   | `/api/v1/equations`                                | Create `{ title, latex, displayMode?, visibility? }` → `201` |
| `GET`    | `/api/v1/equations/:id`                            | Fetch one                                                    |
| `PATCH`  | `/api/v1/equations/:id`                            | Partial update (unknown fields are rejected)                 |
| `DELETE` | `/api/v1/equations/:id`                            | Delete → `204`                                               |
| `GET`    | `/api/v1/equations/:id/revisions`                  | Version history, newest first                                |
| `POST`   | `/api/v1/equations/:id/revisions/:version/restore` | Restore a version (recorded as a new version)                |
| `GET`    | `/api/health`                                      | `200 {status:"ok"}` or `503` if the database is down         |

## Deployment (Vercel)

Equa is built for [Vercel](https://vercel.com). Everything Vercel needs is in `vercel.json`:
the build runs `npm run db:migrate && npm run build`, so every deployment applies pending SQL
migrations from `drizzle/` before going live.

**One-click:** use the **Deploy with Vercel** button above. It clones the repo, provisions a
Neon Postgres database (which sets `DATABASE_URL`) and asks for `BETTER_AUTH_SECRET`.

**Manually:**

1. Push this repo to GitHub and click **Add New → Project** in Vercel, then import it.
2. **Storage → Create Database → Neon** (or paste any Postgres URL as `DATABASE_URL`).
   With the Neon integration, every preview deployment gets its own database branch.
3. **Settings → Environment Variables**:

   | Variable               | Required | Notes                                                                                                 |
   | ---------------------- | -------- | ----------------------------------------------------------------------------------------------------- |
   | `DATABASE_URL`         | yes      | Set automatically by the Neon integration. Use the **pooled** connection string.                      |
   | `BETTER_AUTH_SECRET`   | yes      | ≥ 32 chars: `openssl rand -base64 32`                                                                 |
   | `NEXT_PUBLIC_APP_URL`  | no       | Only for a custom domain. Otherwise it's derived from `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL`. |
   | `GITHUB_*`, `GOOGLE_*` | no       | OAuth credentials (callback: `<APP_URL>/api/auth/callback/<provider>`)                                |

4. Deploy. Pushes to `main` go to production; pull requests get preview URLs automatically.
5. Optional: enable **Analytics** and **Speed Insights** in the project dashboard. The
   components are already wired in and only load on Vercel.

Vercel-specific behaviour built in:

- The public URL, auth base URL and trusted origins resolve from Vercel's system environment
  variables, so sign-in works on production, branch and preview URLs without extra config.
- Postgres pools are small per instance and are attached to
  [`attachDatabasePool`](https://vercel.com/docs/functions/functions-api-reference/vercel-functions-package#database-connection-pool-management),
  which closes idle connections before Fluid compute suspends an instance.
- The CSP allows the Vercel preview toolbar on preview deployments only.
- Pick the same region for your functions (**Settings → Functions**) and your database.

The server refuses to serve requests if required production config is missing.

### Docker (any other host)

```bash
docker build --build-arg NEXT_PUBLIC_APP_URL=https://equa.example.com -t equa .
docker run -p 3000:3000 \
  -e DATABASE_URL=postgres://… -e BETTER_AUTH_SECRET=… -e NEXT_PUBLIC_APP_URL=https://equa.example.com \
  equa
```

The container applies migrations on start (set `RUN_MIGRATIONS=false` with multiple replicas and run
`node migrate.mjs` once as a release step), runs as a non-root user, and exposes a `HEALTHCHECK`.
`docker compose up --build` starts the full stack (app + Postgres) locally.

## Security

- All mutations re-authenticate and scope queries to the session's user (no IDOR); inputs are
  validated with strict Zod schemas.
- KaTeX runs with `trust: false` and bounded macro expansion, so user LaTeX can't inject links,
  HTML or exhaust the server.
- Auth endpoints are rate-limited (5 sign-ins/min) with storage in Postgres; cookies are
  `HttpOnly`, `SameSite=Lax` and `Secure` over HTTPS; cross-origin auth requests are rejected.
- Security headers: CSP, `X-Frame-Options: DENY`, `nosniff`, strict referrer policy, HSTS (HTTPS).
- Post-login redirects are restricted to same-origin paths.

## Roadmap ideas

- Email verification & password reset (plug an email provider into Better Auth)
- Personal API keys for the REST API
- Folders/tags and full-text search
- Error monitoring (Sentry) and analytics

See [CONTRIBUTING.md](CONTRIBUTING.md) for the development workflow.
