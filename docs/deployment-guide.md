# Deployment Guide (Vercel & Static CDN)

FleetVoice AI builds to a pure static SPA output inside `dist/`.

## Vercel Configuration (`vercel.json`)

- **SPA Rewrite**: All non-asset paths (excluding `/assets/*`, `/robots.txt`, `/sitemap.xml`, `/favicon.ico`) rewrite to `/index.html` so deep links inside `/app/*`, `/onboarding/*`, `/product/*`, and `/superadmin/*` load reliably.
- **Security Headers**: Applies `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
- **Asset Caching**: `/assets/(.*)` serves long-lived immutable cache headers (`public, max-age=31536000, immutable`).
- **Crawler Rules (`public/robots.txt`, `public/sitemap.xml`)**: Indexes public marketing/product routes while disallowing `/app`, `/onboarding`, `/login`, `/superadmin`, and `/workspace-preview`.

## Environment Variables (`.env.example`)

Copy `.env.example` to `.env` cleanly if overriding defaults:

```bash
VITE_APP_NAME="FleetVoice AI"
VITE_SIMULATION_MODE=true
VITE_PUBLIC_SITE_URL="https://fleetvoice.example.com"
VITE_API_BASE_URL=""
```

Never place secret keys inside `VITE_*` variables, as Vite embeds all `VITE_*` env vars into public client bundles.

## Local Preview Verification

```bash
npm ci
npm run build
npx vite preview --host 127.0.0.1 --port 4173
```
