# FleetVoice AI — System Context & Engineering Standards

## 1. Visual & Design Token Rules (Strict Preservation)

All public, onboarding, internal workspace, and Super Admin screens use semantic Tailwind tokens defined in `tailwind.config.js` and `src/styles/index.css`:

- **Frost White (`#EEF2F6` / `bg-frost`)**: Main application canvas (~60% surface budget)
- **Powder Blue (`#ADC7E9` / `bg-powder`, `bg-powder-soft`)**: Secondary accents, selected sidebar states (~30% surface budget)
- **Polar Night (`#0B1426` / `bg-navy`, `text-navy`)**: Primary typography, dark showcase blocks, internal sidebars, primary buttons
- **Coral Glow (`#FF7A59` / `text-coral-deep`, `bg-coral-soft`)**: High-emphasis accents, active highlights, urgent incident badges (~10% accent budget)
- **Typography**: `Fraunces` (`font-display`) for display headings with single italic gradient accent word per section; `Inter` (`font-sans`) for body text and dense SaaS controls.
- **Accessibility**: `@media (prefers-reduced-motion: reduce)` + Framer Motion `<MotionConfig reducedMotion="user">` disable motion transitions when requested; `:focus-visible` maintains crisp 3px Coral/Surface focus rings; interactive landmarks include skip links.

## 2. Phase 1 Frontend Boundaries (Simulated vs. Future Phase 2)

- **Zero backend execution**: All stores inside `src/stores/*.ts` mutate client-side state initialized from `src/data/*.mock.ts`.
- **Workspace & Portal Isolation Disclosure**:
  - Filtering `useAuditStore`, `useFleetStore`, `useTeamStore`, etc., by `workspaceId` demonstrates UI tenancy scoping in browser memory and is **not** backend tenant isolation.
  - `/superadmin/*` uses dedicated `useSuperAdminStore` and `SuperAdminLayout`. Signing into customer `/app/*` (`useAuthStore`) **never** grants `/superadmin/*` access.
  - Support tickets and Organization summaries in Super Admin display redacted counts/summaries without exposing customer call recordings, transcripts, or PII (`customerDataAccessGranted: false`).
  - Human approval decisions in `useApprovalsStore` emit distinct `Approved` audit events and **never** falsely mark downstream tool execution completed until the simulated execution step runs.
- **Pricing & Financial Ethics**: Commercial plans display `Custom` pricing placeholders. Platform Contribution Margin views explicitly disclose `(Active Subscription Revenue - Direct Infra Cost)` and distinguish it from audited GAAP net profit.

## 3. Code Quality Requirements

- Strict TypeScript (`noImplicitAny`, `strict: true`) — zero `: any`, `as any`, `@ts-ignore`, or inline hex styles in components.
- Shared backend-ready contracts reside in `src/services/contracts/backend.contracts.ts`.
- Automated CI (`format:check`, `lint`, `tsc`, `npm test`, `npm run build`) must pass before any merge.
