# State Management Architecture

FleetVoice AI uses modular Zustand 5 stores under `src/stores/*.store.ts`.

## Key Store Design Principles

1. **Workspace Filtering (`useWorkspaceStore`)**: Holds active `workspaceId` and syncs onboarding company setup cleanly without hardcoding organization names across components.
2. **Event Emission to Append-Only Audit Store (`useAuditStore`)**: Administrative mutations (`useOrganizationStore.recordAdminActivity`), approval decisions (`useApprovalsStore.decideApproval`), and governance adjustments invoke `useAuditStore.getState().recordAuditEvent(...)` with deterministic `idempotencyKey` deduplication and `Object.freeze(...)`.
3. **Portal Isolation (`useAuthStore` vs `useSuperAdminStore`)**:
   - Customer portal authentication lives inside `useAuthStore` and gates `/app/*`.
   - Internal platform operator authentication lives inside `useSuperAdminStore` (`isPlatformAuthenticated`, `platformSession`, `platformAuditEvents`) and gates `/superadmin/*`.
   - Publishing a platform announcement via `useSuperAdminStore.createAndPublishAnnouncement` pushes a non-sensitive `System` notice into `useNotificationsStore` without reading customer tenant records back.
4. **Resettable Stores for Testing**: Key stateful stores expose explicit `.reset*Store()` methods consumed cleanly by Vitest `beforeEach` hooks so test files execute deterministically without state bleed.
