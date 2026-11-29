# Security Headers Reference

This document records the exact production HTTP security headers for **(a) the static site** (hosted on Render Static Sites or compatible CDN/edge config) and **(b) the Express JSON/upload API**.

---

## (a) Static Site Headers (Production)

Configure these response headers for all static site routes (`/*`).

> **Local Testing Note:** `client/vite.config.ts` (`preview.headers`) sends all headers below **except** `upgrade-insecure-requests` and `Strict-Transport-Security`, because those two force HTTPS upgrades and would break local `http://localhost:4173` testing. Keep both enabled in production only.

### Production Header Values

```text
Content-Security-Policy: default-src 'self'; script-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com https://www.google.com; img-src 'self' data: blob: https://res.cloudinary.com; style-src 'self'; font-src 'self'; connect-src 'self' https://challenges.cloudflare.com; base-uri 'self'; form-action 'self'; object-src 'none'; frame-ancestors 'none'; upgrade-insecure-requests
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
Cross-Origin-Opener-Policy: same-origin
X-Frame-Options: DENY
```

### Static Site Directive Explanations

- `default-src 'self'`: Blocks any resource type not explicitly covered below unless loaded from the site's own origin.
- `script-src 'self' https://challenges.cloudflare.com`: Allows bundled app scripts from `'self'` and Cloudflare Turnstile's script origin (`api.js`); blocks inline `<script>` tags (`unsafe-inline`) and `eval`.
- `frame-src https://challenges.cloudflare.com https://www.google.com`: Permits embedded iframes strictly from Cloudflare Turnstile challenges and validated Google Maps embeds (`https://www.google.com/maps/embed*`).
- `img-src 'self' data: blob: https://res.cloudinary.com`: Allows same-origin SVGs/assets, small `data:` URIs, local `blob:` object-URL previews in the admin uploader, and responsive Cloudinary CDN images (`https://res.cloudinary.com`).
- `style-src 'self'`: Allows only compiled stylesheet files from `'self'` (our React/Tailwind CSS source emits zero inline `style=` attributes and requires no `'unsafe-inline'`; verify Turnstile widget rendering in `npm --prefix client run preview` before deploy).
- `font-src 'self'`: Allows only self-hosted `@fontsource` `.woff`/`.woff2` files from `'self'`.
- `connect-src 'self' https://challenges.cloudflare.com`: Permits same-origin `/api/*` `fetch` calls plus Cloudflare Turnstile's verification/clearance connections (`https://challenges.cloudflare.com`).
- `base-uri 'self'`: Prevents injected `<base>` tags from hijacking relative URL resolution.
- `form-action 'self'`: Restricts native form submissions to the same origin.
- `object-src 'none'`: Disables legacy plugins (`<object>`, `<embed>`, `<applet>`).
- `frame-ancestors 'none'`: Prevents clickjacking by disallowing any site from framing this site.
- `upgrade-insecure-requests` *(production-only)*: Automatically upgrades accidental subresource `http://` requests to `https://`.
- `Strict-Transport-Security: max-age=31536000; includeSubDomains` *(production-only)*: Enforces HTTPS connections for 1 year without `preload` yet.
- `X-Content-Type-Options: nosniff`: Prevents MIME-type sniffing.
- `Referrer-Policy: strict-origin-when-cross-origin`: Sends full referrer on same-origin requests, origin-only on cross-origin HTTPS requests, and omits on downgrades.
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`: Disables powerful hardware/browser capabilities that this gym site does not use.
- `Cross-Origin-Opener-Policy: same-origin`: Isolates the browsing context from cross-origin popups.
- `X-Frame-Options: DENY`: Defense-in-depth clickjacking protection alongside `frame-ancestors 'none'`.

---

## (b) Express API Headers (`server/src/app.ts` & `server/src/middleware/adminHeaders.ts`)

Every response from `/api/*` sends:

```text
Content-Security-Policy: default-src 'none'; frame-ancestors 'none'
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
Cross-Origin-Opener-Policy: same-origin
X-Frame-Options: DENY
```

Additionally, all `/api/admin/*` routes apply `adminHeaders`:

```text
Cache-Control: no-store
X-Robots-Tag: noindex, nofollow
```

- `default-src 'none'; frame-ancestors 'none'`: Ensures API JSON responses can never execute scripts, load active content, or be framed as HTML documents.
- `Cache-Control: no-store`: Prevents browsers and intermediate proxies from caching authenticated admin data or lead lists.
- `X-Robots-Tag: noindex, nofollow`: Prevents search engines from indexing any `/api/admin/*` API endpoints.
