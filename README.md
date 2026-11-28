# Combat Cartel

Website and admin platform for **Combat Cartel** (MMA / fighting gym, India).

> **Note:** This project is in early scaffolding (Task 1). No database models, pages, or admin flows have been built yet.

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

- **Node.js `>=20`** (see `.nvmrc`)
- **PostgreSQL** installed locally (used starting in Task 2)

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
- `server/.env.example` → `server/.env`

### 3. Install Dependencies

Install using lockfiles in each workspace:

```bash
npm --prefix server ci
npm --prefix client ci
```

*(During initial development when updating dependencies, `npm install` updates the lockfile in that directory.)*

### 4. Run Client and Server (Two Terminals)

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
- `npm run build` — build server and client for production
- `npm run start:server` — run compiled server (`node dist/index.js` only)

---

## Architecture & Security Notes

- **Single-Origin Architecture:** In production, the Render static site rewrites `/api/*` to `https://<backend>.onrender.com/api/*`. Cookies are first-party and CORS strictly allows only `CLIENT_ORIGIN` (no wildcards).
- **`ALLOWED_HOSTS` in Production:** In production, `ALLOWED_HOSTS` **must include BOTH** the public `www` domain (e.g., `www.example.com`) **and** the backend's own `onrender.com` hostname (e.g., `combat-cartel-api.onrender.com`). External keep-alive health pings and Render's own health checks arrive via the backend hostname, while rewritten `/api/*` requests may carry either hostname depending on Render's proxy behavior.
  - **Safe Post-Deploy Host Verification:** After deploying, verify which `Host` header Render delivers by checking that `GET https://<backend>.onrender.com/api/health` and `GET https://www.<domain>/api/health` both return `200 { "ok": true }` (rather than `421`), and if needed temporarily inspect `req.hostname` in a non-sensitive diagnostic without logging cookies, headers, or secrets.
- **`TRUST_PROXY_HOPS`:** Express sits behind two proxies in production on Render (`TRUST_PROXY_HOPS=2`). Verify `req.ip` matches your real visitor IP (not an internal proxy IP) via `/api/health` or rate-limit behavior after deploy. If Cloudflare is added in front later, revisit both `TRUST_PROXY_HOPS` and `ALLOWED_HOSTS`.
- **Database Role & Migrations:** A restricted runtime PostgreSQL role is postponed until before launch and will be enabled by updating only `DATABASE_URL` in the Render dashboard. Never put production `DATABASE_URL` in local files. Render's start command must ONLY start the server (`npm run start`)—never run migrations or seeds automatically on deploy.
- **Supply Chain:** Keep `package-lock.json` committed, install with `npm ci`, and enable GitHub **Dependabot security alerts**.
