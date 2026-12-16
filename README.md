# FleetVoice AI — Front-End Landing Page

A front-end-only React + TypeScript landing page for **FleetVoice AI**, a voice AI that phones drivers, customers and depots in their own language to resolve delays and breakdowns and update fleet systems.

## Setup

```bash
npm install
npm run dev
```

## Scripts

- `npm run dev` — Start local Vite dev server
- `npm run build` — Type-check with `tsc -b` and build production bundle to `dist/`
- `npm run preview` — Preview the production build locally
- `npm run lint` — Run ESLint across all TypeScript files
- `npm run format:check` — Check formatting with Prettier
- `npm test` — Run Vitest + React Testing Library tests

## What Is Simulated

All scenarios, metrics and dialogues on this page are **front-end simulations or illustrative sample data** with no live backend or telephony connection:

- **Hero Scenario Dashboard & 3D Ring** (`src/data/hero.ts`): Simulated breakdown event (`KA-01` near Salem) and scripted step progress.
- **Live Call Demo** (`src/data/liveCall.ts`, `src/i18n/locales.ts`): Scripted call transcripts in English, Tamil, Hindi and Kannada with illustrative translations and simulated system outcome checks.
- **Insights Charts & Counters** (`src/data/insights.ts`): Illustrative weekly call volumes, sample 82% AI resolution rate, and supported language count.
- **Live Fleet Map** (`src/data/map.ts`): Simulated SVG route from depot to customer, looping truck animation, and clickable `KA-01` breakdown call summary (`#SIM-402`).
- **Savings Estimator** (`src/lib/estimator.ts`): Client-side formula (`calls * minutes * aiShare / 60 * 26 working days`) providing an illustrative estimate.
- **Pricing & Demo CTA** (`src/data/pricing.ts`): All plans display `Custom`; booking opens a `mailto:` link.
# Fleetvoice-ai-
