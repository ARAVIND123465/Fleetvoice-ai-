# FleetVoice AI — Enterprise Logistics Voice AI Frontend (Phase 1)

**FleetVoice AI** is a frontend SaaS application for multilingual logistics voice automation, fleet operations coordination, intelligent incident recovery, workflow studio authoring, knowledge base management, workspace RBAC governance, append-only audit logs, and an isolated platform operator console.

> **Simulation & AI Development Boundary Notice:** Core customer/operator Phase 1 SaaS modules operate deterministically in simulated browser state. The development-gated internal route **`/app/voice-ai`** (`VITE_ENABLE_LIVE_VOICE_LAB=true`) connects turn-based browser microphone capture directly to the FastAPI AI backend (**ElevenLabs STT + Gemini LLM + ElevenLabs TTS**; requires `GEMINI_API_KEY`, `ELEVENLABS_API_KEY`, and `TTS_VOICE_ID` in `backend/.env`). Public landing/demo routes remain simulated without persistent storage or live dispatch mutations.

---

## Tech Stack

- **Framework:** Vite 5 + React 18 + TypeScript 5
- **Styling & Design System:** Tailwind CSS 3 (60-30-10 tokens: Frost White `#EEF2F6`, Powder Blue `#ADC7E9`, Polar Night `#0B1426`, Coral Glow `#FF7A59`) + `Fraunces` & `Inter` typography
- **Motion & 3D:** Framer Motion (`<MotionConfig reducedMotion="user">`) + lazy-loaded React Three Fiber / Drei orbital ring (`HomePage`)
- **Routing & State:** React Router 6 + Zustand 5 + React Hook Form + Zod
- **Data Visualization & Visual Builders:** Recharts + Leaflet (procedural offline vector / canvas basemaps) + `@xyflow/react`
- **Localization:** `i18next` + `react-i18next` (English, Tamil, Hindi, Kannada fixtures)
- **Testing & Quality:** ESLint 9, Prettier 3, TypeScript strict check, Vitest + React Testing Library (`63` suites / `194` passing tests)

---

## Application Surfaces

| Surface | Base Path | Layout Shell | Purpose |
| :--- | :--- | :--- | :--- |
| Public Marketing & Interactive Demo | `/`, `/product/*`, `/solutions`, `/integrations`, `/pricing`, `/demo`, `/login` | `PublicLayout` | Landing page with 3D hero, animated call/map demos, savings calculator, and solution showcases |
| Onboarding Flow | `/onboarding/*` | `OnboardingLayout` | 7-step company profile, fleet capacity, multilingual voice config, team invites, and review |
| Customer Operations SaaS | `/app/*` | `AppLayout` | Control Tower, Voice Agent Studio, Live Voice Lab (`/app/voice-ai` dev-gated), Live Calls, Fleet/Drivers/Shipments/Tracking, Incidents/Approvals, Workflows, Knowledge Base, Integrations & MCP, Analytics/Predictions, Billing, Team/Settings, and Audit Logs |
| Internal Operator Portal | `/superadmin/*` | `SuperAdminLayout` | Isolated SaaS Super Admin portal for tenant lifecycle, plan versioning, revenue contribution estimates, feature flags, platform health, incidents, support desk, and platform audit logs |

---

## Local Development Commands

```bash
npm install
npm run dev
```

### Verification & Quality Commands

```bash
npm run format:check
npm run lint
npx tsc -p tsconfig.app.json --noEmit
npm test
npm run build
npm run preview
```

---

## Production Deployment (Vercel)

Configured cleanly via [`vercel.json`](./vercel.json):

- Build Command: `npm run build`
- Output Directory: `dist`
- Install Command: `npm ci`
- SPA rewrite routes all application paths cleanly to `/index.html` while preserving `public/robots.txt` (blocking crawlers from `/app`, `/onboarding`, `/login`, `/superadmin`), `public/sitemap.xml`, immutable asset cache headers, and browser security headers.

See [`docs/deployment-guide.md`](./docs/deployment-guide.md), [`docs/backend-handoff.md`](./docs/backend-handoff.md), and [`docs/browser-voice-integration.md`](./docs/browser-voice-integration.md) for FastAPI REST and browser microphone/audio integration details.
