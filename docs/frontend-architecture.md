# Frontend Architecture

FleetVoice AI is organized as a modular feature-domain Vite + React 18 SPA under `src/`.

## Directory Structure

- `src/components/`: UI primitives (`ui/`), layout chrome (`app-shell/`, `NavBar/`, `Footer/`), landing sections (`Hero/`, `LiveCall/`, `FleetMap/`, `Insights/`, `SavingsEstimator/`, `Workflow/`, `Pricing/`, `FAQ/`), and domain feature components (`voice-agents/`, `fleet/`, `shipments/`, `tracking/`, `incidents/`, `workflows/`, `knowledge-base/`, `integrations/`, `analytics/`, `billing/`, `administration/`, `audit/`, `superadmin/`).
- `src/layouts/`: Four top-level route shells (`PublicLayout`, `OnboardingLayout`, `AppLayout`, `SuperAdminLayout`), with `AppLayout` and `SuperAdminLayout` dynamically code-split via `React.lazy`.
- `src/pages/`: Lazy-loaded route entry modules mirroring `src/App.tsx` across public pages, onboarding steps, `/app/*`, and `/superadmin/*`.
- `src/stores/`: Domain-scoped Zustand 5 state stores (customer workspace, onboarding, RBAC permissions, audit log, and isolated Super Admin store).
- `src/services/`: Pure TypeScript business validation, CSV formula sanitization, PII/secret redaction, mock simulations, RBAC resolution, and `contracts/backend.contracts.ts`.
- `src/data/`: Typed realistic South Indian logistics corridor fixtures (Bengaluru, Chennai, Coimbatore, Salem, Hosur, Hyderabad, Kochi) and multilingual templates (English, Tamil, Hindi, Kannada).
- `src/hooks/`: Reusable hooks (`useTypewriter`, `useCountUp`, `useInView`, `useReducedMotion`, `usePermissions`, `useAuditLogs`, `useDocumentTitle`, analytics/billing hooks).

## Performance & Code Splitting

- Route-level lazy imports across `224` declared `<Route>` entries in `src/App.tsx` plus lazy-loaded `AppLayout` and `SuperAdminLayout` ensure public landing visitors do not eagerly parse internal workspace shells or Super Admin modules.
- Heavy libraries are split into explicit Rollup vendor chunks in `vite.config.ts`: `react-vendor`, `ui-vendor`, `i18n-vendor`, `state-vendor`, `three-vendor`, `charts-vendor`, `motion-vendor`, `map-vendor`, and `flow-vendor`.
- Root landing entry JavaScript (`dist/assets/index-*.js`) compresses to `221.92 kB` gzip (`905.84 kB` minified raw due to cross-route Zustand store sharing).
