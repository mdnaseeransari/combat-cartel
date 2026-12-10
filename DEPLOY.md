# Combat Cartel — Production Deployment Guide

This guide walks step by step through deploying **Combat Cartel** using:
- **GitHub** (private source repository)
- **Supabase PostgreSQL** (Singapore, free tier, Session Pooler `:5432`)
- **Render** (free Node Web Service in Singapore + Static Site on global CDN)
- **Cloudinary** (image storage)
- **Cloudflare Turnstile** (spam protection)
- **GoDaddy** (custom domain DNS & bare-domain redirect)

> **Security rule:** Never save real passwords, API secrets, database URLs, or `.env` files inside the repository. Keep secrets only inside the hosting dashboards or entered interactively in your terminal session.

---

## Step 1 — Accounts, Email Ownership & 2FA

- [ ] Register or transfer ownership of **GitHub**, **Render**, **Supabase**, **Cloudinary**, **Cloudflare**, and **GoDaddy** under the client/owner email address.
- [ ] Turn on **Two-Factor Authentication (2FA)** on every account (authenticator app or hardware key preferred; avoid SMS-only where possible).
- [ ] Set the GitHub repository visibility to **Private**.
  *Why:* A private repo under client ownership keeps admin paths, deployment settings, and infrastructure files confidential while letting you rotate collaborators safely.

---

## Step 2 — Create the Supabase PostgreSQL Project (Singapore)

1. [ ] In Supabase, create a **New Project** in the **Singapore (`ap-southeast-1`)** region and save the generated database owner password in a password manager.
   *Why:* Co-locating the database in Singapore alongside Render's Singapore backend minimizes round-trip query latency.
2. [ ] **Disable the Data API** (under **Advanced Options** during project creation, or afterwards in **Project Settings -> Data API / API Settings**).
   *Why:* Combat Cartel connects strictly from the Express backend over PostgreSQL (`pg`). Turning off the Data API closes public `/rest/v1/` and `/graphql/v1/` endpoints completely.
3. [ ] Open **Connect** (or **Database Settings**) and copy the **Session Pooler** URI on **port `5432`** (for example: `postgresql://postgres.<project-ref>:<PASSWORD>@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres`).
   *Why:* **Never** use the Transaction pooler (`port 6543`) for Prisma migrations/prepared statements, and Supabase's direct `db.<project-ref>.supabase.co` host defaults to IPv6. The Session Pooler on port `5432` works cleanly over IPv4 and supports prepared statements.
4. [ ] Locate **Project Settings -> Database -> SSL Configuration**:
   - Note where **Download SSL Certificate** is in case strict TLS validation reports a self-signed/unknown CA error in Node (`SELF_SIGNED_CERT_IN_CHAIN` or `unable to get local issuer certificate`).
   - If needed later, convert that `.crt`/`.pem` file to base64 and paste it into Render's `DATABASE_SSL_CA` secret without ever disabling certificate verification (`DATABASE_SSL_REJECT_UNAUTHORIZED=true` stays enforced):
     - **PowerShell:** `[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\path\to\prod-ca-2021.crt"))`
     - **macOS/Linux/Git Bash:** `base64 -w 0 /path/to/prod-ca-2021.crt`

---

## Step 3 — Run Database Migrations Manually (Temporary Terminal Session URL)

> **Important:** Do **not** store the production `DATABASE_URL` in `server/.env`. Set it temporarily in your shell ONLY for this command, then clear it immediately.

1. [ ] **Take a backup before schema changes** (on an empty brand-new project there is nothing yet; on any existing database, always run Step 13's encrypted backup first because **free Supabase projects have NO managed backups**).
2. [ ] In your terminal inside the repo root, set a **temporary** owner `DATABASE_URL` (Session Pooler `:5432` using `postgres.<project-ref>`):
   - **PowerShell:**
     ```powershell
     $env:DATABASE_URL="postgresql://postgres.<project-ref>:<OWNER_PASSWORD>@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=verify-full"
     ```
   - **Command Prompt (`cmd.exe`):**
     ```cmd
     set "DATABASE_URL=postgresql://postgres.<project-ref>:<OWNER_PASSWORD>@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=verify-full"
     ```
   *(If TLS verification fails against Supabase's root CA in Node, download the CA cert from Step 2 and also set `PGSSLROOTCERT` or `DATABASE_SSL_CA`.)*
3. [ ] Generate Prisma client and deploy migrations cleanly:
   ```bash
   npm --prefix server run db:generate
   npx --prefix server prisma migrate deploy
   ```
4. [ ] **Clear the temporary variable immediately:**
   - **PowerShell:** `Remove-Item Env:DATABASE_URL`
   - **Command Prompt (`cmd.exe`):** `set "DATABASE_URL="`
   *Why:* Keeping owner credentials out of files and clearing shell history/state prevents accidental writes against production later.

---

## Step 4 — Apply Hardening SQL & Create Restricted Runtime Role

1. [ ] Generate a dedicated strong random password for the restricted runtime role `app_runtime` (different from your `postgres` owner password) in your password manager.
2. [ ] Open [server/prisma/manual/supabase-hardening.sql](server/prisma/manual/supabase-hardening.sql), copy its contents into the **Supabase SQL Editor**, replace `'CHANGE_ME_BEFORE_RUNNING'` inside the SQL Editor ONLY (do **not** save the real password back into Git or disk), and run the script.
   *Why:* Enables Row Level Security on all 15 application tables plus `_prisma_migrations`, revokes all access (including `TRUNCATE` and default privileges) from `anon`, `authenticated`, and `PUBLIC`, and grants `app_runtime` least-privilege `SELECT/INSERT/UPDATE/DELETE` on the 15 app tables only (no DDL, no `_prisma_migrations`, and explicit `app_runtime` RLS policies).
3. [ ] Run the four verification queries (`V1`–`V4`) at the bottom of `supabase-hardening.sql` and verify:
   - `V1`: All `16` tables (`15` app tables + `_prisma_migrations`) show `rls_enabled = true`.
   - `V2`: `0` rows returned for `anon`, `authenticated`, or `PUBLIC`.
   - `V3`: `app_runtime` has `DELETE, INSERT, SELECT, UPDATE` on the `15` application tables only (never `TRUNCATE`, never `_prisma_migrations`).
   - `V4`: `app_runtime_full_access` policy appears only on the `15` app tables for `{app_runtime}` (never on `_prisma_migrations`).
4. [ ] Construct the runtime **Session Pooler** URL for Render using `app_runtime.<project-ref>`:
   ```text
   postgresql://app_runtime.<project-ref>:<APP_RUNTIME_PASSWORD>@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres
   ```

---

## Step 5 — Prepare Cloudflare Turnstile, Cloudinary & Production `HASH_PEPPER`

1. [ ] **Cloudflare Turnstile:**
   - Create a Turnstile widget in Cloudflare Dashboard -> Turnstile.
   - Add allowed hostnames: `www.<YOUR_DOMAIN>` and your Render static site preview hostname (`combat-cartel-web.onrender.com`, removable after DNS verification if desired).
   - **Site Key (`VITE_TURNSTILE_SITE_KEY`):** public -> goes on the **Static Site** (`combat-cartel-web`).
   - **Secret Key (`TURNSTILE_SECRET_KEY`):** **SECRET** -> goes **only** on the **Backend API** (`combat-cartel-api`).
2. [ ] **Cloudinary:**
   - Copy `Cloud Name` (`CLOUDINARY_CLOUD_NAME`), `API Key` (`CLOUDINARY_API_KEY`), and `API Secret` (`CLOUDINARY_API_SECRET`) from the Cloudinary Dashboard -> put them on the **Backend API only**.
   - Use `CLOUDINARY_FOLDER=combat-cartel` in production.
3. [ ] **Generate a NEW Production `HASH_PEPPER`:**
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
   *Why:* Never reuse a local dev `HASH_PEPPER` in production; a 64-char hex secret protects `LoginThrottle` keyed HMAC hashes.

---

## Step 6 — Create the Render Services (Blueprint OR Manual Dashboard)

### Option A — Deploy via Render Blueprint (`render.yaml`)

1. [ ] In Render Dashboard, click **New + -> Blueprint** and select your private GitHub repository (`render.yaml` at repo root).
2. [ ] Before finalizing or right after Blueprint creation, set the exact domain values and fill all `sync: false` secrets in Render Dashboard -> Environment:
   - On **`combat-cartel-api`**:
     - `DATABASE_URL` = the `app_runtime.<project-ref>` Session Pooler URL from Step 4
     - `HASH_PEPPER` = newly generated 64-char hex secret from Step 5
     - `TURNSTILE_SECRET_KEY` = Cloudflare Turnstile secret key
     - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
     - `DATABASE_SSL_CA` = optional base64 PEM cert from Step 2 (leave unset unless needed)
     - `CLIENT_ORIGIN` = `https://www.<YOUR_DOMAIN>`
     - `ALLOWED_HOSTS` = `www.<YOUR_DOMAIN>,<YOUR_API_SERVICE>.onrender.com`
   - On **`combat-cartel-web`**:
     - `VITE_SITE_URL` = `https://www.<YOUR_DOMAIN>`
     - `VITE_TURNSTILE_SITE_KEY` = Cloudflare Turnstile public site key
     - Confirm rewrite `/api/*` points to `https://<YOUR_API_SERVICE>.onrender.com/api/*` (matches your actual Render web service URL).

### Option B — Manual Dashboard Creation (If Not Using Blueprint)

Create both services in order (Backend first so you know its `.onrender.com` hostname):

1. [ ] **Web Service `combat-cartel-api`:**
   - **New + -> Web Service** -> Connect private GitHub repo
   - **Region:** `Singapore`
   - **Plan:** `Free`
   - **Runtime:** `Node`
   - **Root Directory:** `server`
   - **Build Command:** `npm ci --include=dev && npm run build`
   - **Start Command:** `npm start` *(MUST only start Express — no migrations, no seed)*
   - **Health Check Path:** `/api/health`
   - **Auto-Deploy:** `Off` *(Manual deploys after manual migrations)*
   - **Environment Variables:**
     - `NODE_VERSION` = `24`
     - `NODE_ENV` = `production`
     - `DATABASE_SSL` = `require`
     - `DATABASE_SSL_REJECT_UNAUTHORIZED` = `true`
     - `DATABASE_SSL_CA` = *(optional base64 PEM CA if needed)*
     - `CLIENT_ORIGIN` = `https://www.<YOUR_DOMAIN>`
     - `ALLOWED_HOSTS` = `www.<YOUR_DOMAIN>,<YOUR_API_SERVICE>.onrender.com`
     - `TRUST_PROXY_HOPS` = `2`
     - `CLOUDINARY_FOLDER` = `combat-cartel`
     - `ADMIN_SESSION_IDLE_MINUTES` = `60`
     - `ADMIN_SESSION_ABSOLUTE_HOURS` = `8`
     - Secrets: `DATABASE_URL` (`app_runtime.<project-ref>` URL), `HASH_PEPPER`, `TURNSTILE_SECRET_KEY`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

2. [ ] **Static Site `combat-cartel-web`:**
   - **New + -> Static Site** -> Connect private GitHub repo
   - **Root Directory:** `client`
   - **Build Command:** `npm ci --include=dev && npm run build`
   - **Publish Directory:** `dist`
   - **Auto-Deploy:** `Off` *(recommended so static site & API stay coordinated)*
   - **Environment Variables:**
     - `NODE_VERSION` = `24`
     - `VITE_SITE_URL` = `https://www.<YOUR_DOMAIN>`
     - `VITE_TURNSTILE_SITE_KEY` = `<Turnstile public site key>`
     - `VITE_ADMIN_PATH` = `admin`
     - `VITE_SHOW_ADMIN_LINK` = `false`
   - **Redirects/Rewrites (ORDER MATTERS):**
     1. Source: `/api/*` | Destination: `https://<YOUR_API_SERVICE>.onrender.com/api/*` | Action: **Rewrite**
     2. Source: `/*` | Destination: `/index.html` | Action: **Rewrite**
   - **Headers (Path `/*` — copy verbatim from [docs/security-headers.md](docs/security-headers.md)):**
     - `Content-Security-Policy`: `default-src 'self'; script-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com https://www.google.com; img-src 'self' data: blob: https://res.cloudinary.com; style-src 'self'; font-src 'self'; connect-src 'self' https://challenges.cloudflare.com; base-uri 'self'; form-action 'self'; object-src 'none'; frame-ancestors 'none'; upgrade-insecure-requests`
     - `Strict-Transport-Security`: `max-age=31536000; includeSubDomains`
     - `X-Content-Type-Options`: `nosniff`
     - `Referrer-Policy`: `strict-origin-when-cross-origin`
     - `Permissions-Policy`: `camera=(), microphone=(), geolocation=(), payment=(), usb=()`
     - `Cross-Origin-Opener-Policy`: `same-origin`
     - `X-Frame-Options`: `DENY`

---

## Step 7 — Bootstrap Minimal Site Data & Create Real Admin User

Use a **temporary** terminal `DATABASE_URL` (`app_runtime.<project-ref>` or owner URL, cleared immediately afterwards):

1. [ ] Set temporary `DATABASE_URL` in terminal (PowerShell or CMD, as in Step 3).
2. [ ] Run minimal production bootstrap (creates the 1 placeholder `SiteSetting` row if missing + `"Alternate-Day Coaching"` ₹3500 & `"Unlimited Training"` ₹5000 plans, idempotently):
   ```bash
   npm --prefix server run db:bootstrap -- --allow-remote-db
   ```
3. [ ] Create the single production admin interactively (strong passphrase, hidden input):
   ```bash
   npm --prefix server run db:create-admin -- --allow-remote-db
   ```
4. [ ] Clear `DATABASE_URL` from your terminal session immediately (`Remove-Item Env:DATABASE_URL` or `set "DATABASE_URL="`).
5. [ ] Remember: log into Admin right after deploy to replace the placeholder tagline, subtitle, overview, phone, WhatsApp number, email, and address in **Site Settings** (and add real classes, trainers, timetable, gallery photos, highlights, and gear).

---

## Step 8 — Connect Custom Domain in GoDaddy

1. [ ] In Render Dashboard -> **`combat-cartel-web`** -> **Settings -> Custom Domains**, add `www.<YOUR_DOMAIN>`.
2. [ ] In **GoDaddy DNS Management** for `<YOUR_DOMAIN>`:
   - Add a `CNAME` record: Host/Name = `www`, Value = `<YOUR_STATIC_SITE>.onrender.com`, TTL = `600` (or default).
   - Configure **GoDaddy Domain Forwarding** for the bare apex domain (`<YOUR_DOMAIN>` -> `https://www.<YOUR_DOMAIN>`, Permanent `301`, forward only).
   *Why:* Render custom static domains map `www` cleanly via `CNAME`, while GoDaddy forwarding sends bare-domain visitors over to `https://www.<YOUR_DOMAIN>` cleanly without needing ANAME/ALIAS records.
3. [ ] Wait for Render to verify DNS and issue the TLS certificate (`Issued`).
4. [ ] Confirm final production URL settings match verbatim across all services, then trigger a manual **Deploy latest commit** on both services (rebuilding `combat-cartel-web` so `VITE_SITE_URL` populates `robots.txt` and `sitemap.xml`):
   - `CLIENT_ORIGIN` = `https://www.<YOUR_DOMAIN>`
   - `ALLOWED_HOSTS` = `www.<YOUR_DOMAIN>,<YOUR_API_SERVICE>.onrender.com`
   - `VITE_SITE_URL` = `https://www.<YOUR_DOMAIN>`

---

## Step 9 — Verify `TRUST_PROXY_HOPS` Safely

Starting value is `TRUST_PROXY_HOPS=2` (Render edge + internal proxy routing). Verify right after deploy without logging visitor IPs or form bodies:
1. [ ] Check both health URLs return `200 {"ok":true}` (and NOT `421`):
   - `https://<YOUR_API_SERVICE>.onrender.com/api/health`
   - `https://www.<YOUR_DOMAIN>/api/health`
2. [ ] From your desktop network, send `6` rapid `POST` requests to `https://www.<YOUR_DOMAIN>/api/public/enquiries` (or trial bookings). Confirm requests 1–5 return expected validation/success and the **6th returns `429`**.
3. [ ] From a **different IP** (e.g., mobile phone cellular data), immediately submit a `POST` request and confirm it is **NOT** blocked by your desktop rate limit.
   - *Why:* If the second network gets `429`, `Express` is reading the shared Render proxy IP instead of the client IP (decrease/adjust `TRUST_PROXY_HOPS` by 1 and re-test). Never log full visitor IPs or request bodies.

---

## Step 10 — Configure 10-Minute Keep-Alive Check

- [ ] Set up a free monitor on **cron-job.org** or **UptimeRobot** calling `https://www.<YOUR_DOMAIN>/api/health` (or `https://<YOUR_API_SERVICE>.onrender.com/api/health`) every **10 minutes** (`GET`, expecting `200`).
  *Why:* Render free Web Services spin down after ~15 minutes of inactivity (causing ~30–50s cold starts), and free Supabase projects pause after 7 days without database activity. `/api/health` runs a cached `SELECT 1` ping (`TtlCache` 30s), keeping both services responsive.

---

## Step 11 — Post-Deploy Verification Checklist

- [ ] Replace `[PLACEHOLDER]` text and dummy phone/address in Admin **Site Settings**, upload real hero/class/trainer/gallery photos.
- [ ] Submit **Book Free Trial** end-to-end with test/fake lead data -> Turnstile passes -> verify entry appears in Admin Trials.
- [ ] Submit **Contact Enquiry** end-to-end with test/fake data -> verify entry appears in Admin Enquiries.
- [ ] Test **Admin Login**, **Logout**, session expiry/lockout (after repeated wrong passwords), password rules, status update, lead deletion, and **Image Upload** + replace/delete.
- [ ] Open `https://www.<YOUR_DOMAIN>/robots.txt` and `https://www.<YOUR_DOMAIN>/sitemap.xml` -> confirm both use `https://www.<YOUR_DOMAIN>` (no `__SITE_URL__`) and contain **zero** admin paths.
- [ ] Inspect HTTP response headers (`DevTools -> Network`) on both `/` and `/api/health`: confirm `HTTPS`, `Strict-Transport-Security`, `Content-Security-Policy`, `Permissions-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Cross-Origin-Opener-Policy`.
- [ ] Confirm **zero CSP or console errors** across Home, Gallery lightbox, Contact map, Trial Turnstile, and Admin pages.
- [ ] Test initial page load after backend sleep (15+ minutes idle if cron disabled) to confirm `DelayedLoadingBanner` shows helpful UX while waking.
- [ ] Run **Google PageSpeed Insights** (`https://pagespeed.web.dev/`) on `https://www.<YOUR_DOMAIN>` for mobile & desktop.

---

## Step 12 — Weekly Manual Backup & Restore Routine

> **CRITICAL:** Free-tier Supabase projects do **NOT** include automated daily backups.

### Weekly Backup (`npm --prefix server run db:backup`)
1. [ ] Create a **private folder outside the repository** (e.g. `C:\Users\<you>\Backups\combat-cartel`) — `backup.ts` **refuses** to run if `BACKUP_DIR` points inside the git repository.
2. [ ] Set temporary session env vars (never saved in `.env`, never printed):
   - **PowerShell:**
     ```powershell
     $env:BACKUP_DATABASE_URL="postgresql://postgres.<project-ref>:<OWNER_PASSWORD>@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=verify-full"
     $env:BACKUP_DIR="C:\Users\<you>\Backups\combat-cartel"
     npm --prefix server run db:backup
     Remove-Item Env:BACKUP_DATABASE_URL
     Remove-Item Env:BACKUP_DIR
     ```
3. [ ] Enter a strong encryption passphrase (`>= 12` chars) when prompted (AES-256-GCM + `scrypt`, hidden terminal prompt — never pass it as an env var or flag).
4. [ ] Copy each `.dump.enc` file to **at least one offline location** (encrypted external USB drive or private encrypted cloud vault outside this repo).

### Quarterly Restore Verification (`npm --prefix server run db:restore`)
1. [ ] Create a **brand-new empty local PostgreSQL database** (e.g., `CREATE DATABASE combat_cartel_restore_test;`).
2. [ ] Run restore with `RESTORE_DATABASE_URL` pointed strictly at that empty DB:
   ```powershell
   $env:RESTORE_DATABASE_URL="postgresql://postgres:CHANGE_ME@localhost:5432/combat_cartel_restore_test"
   npm --prefix server run db:restore -- C:\Users\<you>\Backups\combat-cartel\combat-cartel-YYYYMMDD-HHMMSSZ.dump.enc
   Remove-Item Env:RESTORE_DATABASE_URL
   ```
   *(For remote empty DBs, pass `-- --allow-remote-db`; `restore.ts` checks `pg_tables` and refuses non-empty databases.)*

---

## Safe Updates, Secret Rotation & Rollbacks

### Updating the Live Database & Deploying Changes
1. Take an encrypted database backup first (Step 12) and copy it off-machine.
2. Set a **temporary** terminal owner `DATABASE_URL` (Session Pooler `:5432` with `postgres.<project-ref>`), run `npx --prefix server prisma migrate deploy`, then immediately clear `DATABASE_URL` (`Remove-Item Env:DATABASE_URL` in PowerShell or `set "DATABASE_URL="` in CMD).
3. If the release adds new tables, open [server/prisma/manual/supabase-new-tables.sql](server/prisma/manual/supabase-new-tables.sql) in the **Supabase SQL Editor** and execute it (do **not** rerun `supabase-hardening.sql`, which resets the `app_runtime` password). Check verification queries `V1`–`V4` confirm RLS + `app_runtime`-only policies.
4. Deploy **`combat-cartel-api`** first in Render (wait for `/api/health` to return `200 {"ok":true}`), then deploy **`combat-cartel-web`** second.

### Rotating Secrets
- **`app_runtime` DB password:** Update `ALTER ROLE app_runtime ...` via Supabase SQL Editor -> update `DATABASE_URL` in Render `combat-cartel-api` -> restart/deploy.
- **`HASH_PEPPER`:** Generate new 64-char hex secret -> update in Render `combat-cartel-api` -> existing `LoginThrottle` rows reset cleanly on next failed login window.
- **Cloudinary / Turnstile:** Rotate keys in vendor dashboard -> update Render env vars -> redeploy `combat-cartel-api` (and `combat-cartel-web` + rebuild if `VITE_TURNSTILE_SITE_KEY` changed).

### Rolling Back
- In Render Dashboard -> **`combat-cartel-api`** or **`combat-cartel-web`** -> **Events / Deploys** -> select previous known-good deploy -> **Rollback / Redeploy**.
- If a bad migration altered schema/data, restore the pre-migration encrypted backup (Step 12) into a fresh database, re-run `supabase-hardening.sql`, and update `DATABASE_URL`.

---

## When Things Go Wrong

| Symptom | Likely Cause | Fix |
| :--- | :--- | :--- |
| Slow first page load (`30s+`) | Render free web service spun down after 15m idle | Normal cold start if keep-alive stopped; check cron-job.org / UptimeRobot monitor on `/api/health`. |
| `503 Service temporarily unavailable` on all DB routes | Free Supabase project paused after 7 days inactivity | Log into Supabase Dashboard -> **Restore / Unpause project**, verify keep-alive monitor hits `/api/health`. |
| `MaxClientsInSessionMode` / pool exhaustion | Multiple services or `DIRECT_URL` opening extra pools | Keep `pg` pool size `5` (enforced by `dbConfig.ts`), never use port `6543` transaction mode with Prisma prepared statements. |
| `421 Misdirected Request` | Request `Host` header missing from `ALLOWED_HOSTS` | Ensure `ALLOWED_HOSTS` contains both `www.<YOUR_DOMAIN>` and `<YOUR_API_SERVICE>.onrender.com`. |
| `403 Origin not allowed` or admin cookie won't stick | `CLIENT_ORIGIN` mismatch or non-HTTPS mixed host | Confirm `CLIENT_ORIGIN=https://www.<YOUR_DOMAIN>`, static site `/api/*` rewrite points to backend, and user accesses `https://www.<domain>`. |
| `SELF_SIGNED_CERT_IN_CHAIN` / TLS error connecting DB | Node missing Supabase custom/intermediate root CA | Download CA cert from Supabase SSL settings -> base64-encode -> set `DATABASE_SSL_CA` in Render (keep `DATABASE_SSL_REJECT_UNAUTHORIZED=true`). |
| Debugging runtime errors | — | Open Render Dashboard -> **`combat-cartel-api`** -> **Logs**; errors are structured JSON via `pino` with request IDs and redacted secrets/PII. |
