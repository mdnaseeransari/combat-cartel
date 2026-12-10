# Combat Cartel

Website and admin platform for **Combat Cartel** (MMA / fighting gym, India).

> **Note:** Task 2 adds the Prisma PostgreSQL schema, initial migration with SQL `CHECK` constraints, placeholder seed, and CLI admin creation script. Public pages, API routes, and authentication middleware come in later tasks.

---

## Project Layout

```text
Combat Cartel/
├── client/          # React + Vite + TypeScript + Tailwind CSS frontend
├── server/          # Express + TypeScript backend API
├── .gitignore
├── .nvmrc           # Node 20+
├── package.json     # Root delegation scripts (no root dependencies)
└── README.md
```

---

## Prerequisites

- **Node.js `>=24.0.0 <25.0.0`** (Node.js 24 LTS; see `.nvmrc`)
- **PostgreSQL** installed locally (used starting in Task 2)
- **`pg_dump` / `pg_restore`** CLI tools (bundled with PostgreSQL) for encrypted manual backups

> **Production Deployment:** Follow the complete step-by-step launch, hardening, domain DNS, backup/restore, and troubleshooting guide in [DEPLOY.md](DEPLOY.md). Blueprinted in [render.yaml](render.yaml) and [server/prisma/manual/supabase-hardening.sql](server/prisma/manual/supabase-hardening.sql).

---

## Local Setup

### 1. Local Database (for Task 2+)

Install PostgreSQL locally and create a development database, for example:

```sql
CREATE DATABASE combat_cartel_dev;
```

- **Local development NEVER uses production credentials.**
- **Supabase is used ONLY in production** (as a plain PostgreSQL server over the Session pooler on port `5432`, never the transaction pooler on `6543` and never with a Supabase client library).

### 2. Environment Files

Copy the example environment files and fill in local development values (never commit `.env` files):

- `client/.env.example` → `client/.env`
- `server/.env.example` → `server/.env` (requires `HASH_PEPPER`, at least 32 characters; generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)

### 3. Install Dependencies

Install using lockfiles in each workspace:

```bash
npm --prefix server ci
npm --prefix client ci
```

*(During initial development when updating dependencies, `npm install` updates the lockfile in that directory.)*

### 4. Local Database Migrate, Seed, and Admin Creation

Once local PostgreSQL is running and `server/.env` points to your local `DATABASE_URL`:

```bash
# 1. Apply migrations and generate Prisma client
npm --prefix server run db:migrate

# 2. Seed [PLACEHOLDER] content (refuses non-localhost unless --allow-remote-db is passed)
npm --prefix server run db:seed

# 2b. Minimal production bootstrap (idempotent; inserts baseline SiteSetting + 2 real pricing plans only)
# IMPORTANT: Replace the generic placeholder contact info & copy in Admin -> Site Settings immediately after first login.
npm --prefix server run db:bootstrap

# 3. Create the single admin user interactively (hidden password input; never pass via CLI/env)
npm --prefix server run db:create-admin

# 4. Encrypted backup & empty-DB restore (reads BACKUP_DATABASE_URL / RESTORE_DATABASE_URL from shell env only, never .env)
npm --prefix server run db:backup
npm --prefix server run db:restore -- /path/outside/repo/combat-cartel-YYYYMMDD-HHMMSSZ.dump.enc
```

- `npm --prefix server run build` runs `prisma generate && tsc`, so clean checkouts (including Render builds) regenerate `server/src/generated/prisma` automatically.
- **Database Pool & TLS:** `server/src/lib/dbConfig.ts` enforces a pool size of `5`, `5000ms` connect timeout, and `30000ms` idle timeout (plus URL query defaults). With `DATABASE_SSL=auto` (default), TLS is disabled for `localhost`/`127.0.0.1` and enabled with certificate verification (`DATABASE_SSL_REJECT_UNAUTHORIZED=true`) in production/remote environments.
- **Admin-Editable Content (upcoming tasks):** `SiteSetting` (gym name, tagline, hero/about copy, phone, WhatsApp digits, email, address, map embed URL, social links, opening hours, stats, hero image), `Highlight`, `ClassType`, `Trainer`, `ScheduleSlot`, `PricingPlan`, `GalleryImage`, `GearItem`, plus status/retention management for `TrialBooking` and `Enquiry`.
- **Logo Image Switching:** Currently `client/src/components/Logo.tsx` renders the `"COMBAT CARTEL"` text wordmark (`LOGO_IMAGE_PATH = null`). To switch to an image logo later, add a transparent PNG or SVG file (for example `client/public/logo.png` or `client/public/logo.svg`) and update the single `LOGO_IMAGE_PATH` constant in `client/src/components/Logo.tsx` to `'/logo.png'` (or `'/logo.svg'`).

### 5. Run Client and Server (Two Terminals)

Run the backend and frontend in two separate terminals from the repository root:

**Terminal 1 — Backend API (`http://localhost:4000`):**

```bash
npm run dev:server
```

**Terminal 2 — Frontend Vite Dev Server (`http://localhost:5173`):**

```bash
npm run dev:client
```

In development, Vite proxies `/api/*` requests to `http://localhost:4000`, so the browser only talks to one origin (`http://localhost:5173`) and the frontend always uses relative `/api/...` paths.

---

## Root Scripts

All root scripts delegate to `/client` or `/server` with `npm --prefix`:

- `npm run dev:server` — start Express dev server (`tsx watch`)
- `npm run dev:client` — start Vite dev server
- `npm run typecheck` — run TypeScript checks in server and client
- `npm run lint` — run ESLint in server and client
- `npm --prefix server test` — run server unit/API tests (Vitest + Supertest)
- `npm run build` — build server and client for production
- `npm run start:server` — run compiled server (`node dist/index.js` only)

---

## Architecture & Security Notes

- **Single-Origin Architecture:** In production, the Render static site rewrites `/api/*` to `https://<backend>.onrender.com/api/*`. Cookies are first-party and CORS strictly allows only `CLIENT_ORIGIN` (no wildcards).
- **`ALLOWED_HOSTS` in Production:** In production, `ALLOWED_HOSTS` **must include BOTH** the public `www` domain (e.g., `www.example.com`) **and** the backend's own `onrender.com` hostname (e.g., `combat-cartel-api.onrender.com`). External keep-alive health pings and Render's own health checks arrive via the backend hostname, while rewritten `/api/*` requests may carry either hostname depending on Render's proxy behavior.
  - **Safe Post-Deploy Host Verification:** After deploying, verify which `Host` header Render delivers by checking that `GET https://<backend>.onrender.com/api/health` and `GET https://www.<domain>/api/health` both return `200 { "ok": true }` (rather than `421`), and if needed temporarily inspect `req.hostname` in a non-sensitive diagnostic without logging cookies, headers, or secrets.
- **`TRUST_PROXY_HOPS`:** Express sits behind two proxies in production on Render (`TRUST_PROXY_HOPS=2`). Per-IP form rate limiters (`5` requests per `15` minutes per IP per form endpoint) rely on Express's `req.ip` resolved from `X-Forwarded-For` using `TRUST_PROXY_HOPS`.
- **Production Content-Security-Policy (`img-src`):** In addition to public directives (`'self'`, Turnstile, Google Maps embeds, etc.), production CSP must allow `img-src` for `blob:` (local image previews in the admin uploader) and for the Cloudinary CDN host (`https://res.cloudinary.com`). Full static and API headers are documented in `docs/security-headers.md`.
- **Testing CSP Locally with Vite Preview:**
  ```bash
  npm --prefix client run build
  npm --prefix client run preview
  ```
  `client/vite.config.ts` (`preview.headers`) applies the production static-site CSP and security headers locally (omitting `Strict-Transport-Security` and `upgrade-insecure-requests`, which are production-only) so you can inspect the browser DevTools console for CSP violations before deploying.
- **Public Site URL (`VITE_SITE_URL`) & Sitemap Replacement:** Set `VITE_SITE_URL=https://www.yourdomain.com` in your deployment build environment. After `vite build`, `client/scripts/postbuild-seo.mjs` replaces `__SITE_URL__` in `dist/robots.txt` and `dist/sitemap.xml`. When `RENDER` or `CI` is set, missing or malformed `VITE_SITE_URL` fails the build so unreplaced placeholders cannot be deployed.
- **Assets Required Before Launch:** Provide clean brand assets in `client/public/` and wire them in `client/index.html` / `client/public/site.webmanifest`:
  - `favicon.svg` (currently a placeholder `"CC"` monogram SVG in `client/public/favicon.svg` — owner will replace with the final `favicon.ico` / `favicon.svg`)
  - `apple-touch-icon.png` (`180x180` PNG)
  - `og-image.png` (`1200x630` PNG/JPEG social share preview image)
  - Optional PWA `icon-192.png` / `icon-512.png` if adding `site.webmanifest`
- **Cloudinary Upload Cleanup Limitation:** Replacing or deleting a saved record deletes the previous asset in Cloudinary on the server. However, if an admin uploads an image via `POST /api/admin/uploads` and discards or leaves the form without saving, that abandoned upload remains unused in Cloudinary as a known minor limitation.
  - **Safe Post-Deploy Visitor IP Verification:** After deploying, trigger `6` rapid `POST` requests to `/api/public/trial-bookings` (or `/api/public/enquiries`) from your own network and confirm the 6th returns `429` (proving your visitor IP is isolated properly). Then test from a second separate IP (e.g. mobile data) and confirm it is **not** blocked by your first IP's limit (proving Render's proxy IP is not being shared across all visitors). Do not log full visitor IPs or form bodies. If Cloudflare is added in front later, revisit both `TRUST_PROXY_HOPS` and `ALLOWED_HOSTS`.
- **Database Role & Migrations:** A restricted runtime PostgreSQL role (`app_runtime`) is configured via `server/prisma/manual/supabase-hardening.sql` (initial setup) and updated ONLY for new tables via `server/prisma/manual/supabase-new-tables.sql`. Never put production `DATABASE_URL` in local files.
- **Updating the Live Database:**
  1. Take an encrypted backup first (`npm --prefix server run db:backup` with temporary owner `BACKUP_DATABASE_URL`, stored outside the repo).
  2. Set temporary session owner `DATABASE_URL` and run `npx --prefix server prisma migrate deploy`, then clear `DATABASE_URL` immediately.
  3. Run `server/prisma/manual/supabase-new-tables.sql` in the **Supabase SQL Editor** (never rerun `supabase-hardening.sql` over a live DB unless rotating `app_runtime`'s password) and verify `V1`–`V4`.
  4. Deploy the **API service** first (`/api/health` green), then deploy the **static web site** second. Render's start command must ONLY start the server (`npm start`).
- **Remote DB Safety Guard:** `db:seed`, `db:bootstrap`, `db:create-admin`, and remote `db:restore` print the target host and refuse non-`localhost`/`127.0.0.1` hosts unless you explicitly pass `--allow-remote-db`.
- **Supply Chain:** Keep `package-lock.json` committed, install with `npm ci`, and enable GitHub **Dependabot security alerts**.

---

## Environment Variables Reference

Never commit real secrets or `.env` files. Example formats below contain dummy placeholders only:

### Backend API (`combat-cartel-api` / `/server`)

| Variable | Secret? | Example Format |
| :--- | :--- | :--- |
| `NODE_VERSION` | No | `24` *(Render build runtime)* |
| `NODE_ENV` | No | `production` |
| `PORT` | No | `4000` *(Render sets automatically)* |
| `DATABASE_URL` | **Yes** | `postgresql://app_runtime.<project-ref>:<PASSWORD>@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres` |
| `DATABASE_SSL` | No | `auto` *(local)* / `require` *(prod)* |
| `DATABASE_SSL_REJECT_UNAUTHORIZED` | No | `true` |
| `DATABASE_SSL_CA` | **Optional CA PEM** | Base64 of Supabase Root CA certificate (`MII...`) |
| `CLIENT_ORIGIN` | No | `https://www.example.com` |
| `ALLOWED_HOSTS` | No | `www.example.com,combat-cartel-api.onrender.com` |
| `TRUST_PROXY_HOPS` | No | `0` *(local)* / `2` *(Render)* |
| `HASH_PEPPER` | **Yes** | 64-char hex (`crypto.randomBytes(32).toString('hex')`) |
| `ADMIN_SESSION_IDLE_MINUTES` | No | `60` |
| `ADMIN_SESSION_ABSOLUTE_HOURS` | No | `8` |
| `TURNSTILE_SECRET_KEY` | **Yes** | `0x4AAAAAAA...` *(dummy dev test key in `.env.example`)* |
| `CLOUDINARY_CLOUD_NAME` | No | `your-cloud-name` |
| `CLOUDINARY_API_KEY` | No / Key | `123456789012345` |
| `CLOUDINARY_API_SECRET` | **Yes** | `AbCdEfGh...` |
| `CLOUDINARY_FOLDER` | No | `combat-cartel-dev` *(local)* / `combat-cartel` *(prod)* |

### Static Frontend (`combat-cartel-web` / `/client` — Build Time Only)

| Variable | Secret? | Example Format |
| :--- | :--- | :--- |
| `NODE_VERSION` | No | `24` *(Render build runtime)* |
| `VITE_SITE_URL` | No | `https://www.example.com` |
| `VITE_TURNSTILE_SITE_KEY` | No *(public)* | `0x4AAAAAAA...` *(dummy test sitekey in `.env.example`)* |
| `VITE_ADMIN_PATH` | No | `admin` |
| `VITE_SHOW_ADMIN_LINK` | No | `false` |

### Manual Backup & Restore Scripts (`server/scripts/backup.ts`, `restore.ts` — Terminal Session Only)

| Variable | Secret? | Example Format |
| :--- | :--- | :--- |
| `BACKUP_DATABASE_URL` | **Yes** | `postgresql://postgres.<project-ref>:<OWNER_PW>@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=verify-full` |
| `RESTORE_DATABASE_URL` | **Yes** | `postgresql://postgres:CHANGE_ME@localhost:5432/combat_cartel_restore_test` |
| `BACKUP_DIR` | No | `C:\Backups\combat-cartel` *(must be outside repo)* |
