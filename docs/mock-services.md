# Mock Services & Frontend Simulation Scope

All backend, AI inference, telephony, GPS mapping, billing, and security workflows in Phase 1 operate via deterministic pure-TypeScript simulation modules under `src/services/`:

- `audit.service.ts`: `redactAuditText` (masks emails, `Bearer`/`sk-` tokens, PANs), `sanitizeAuditMetadata`, `createAppendOnlyAuditEvent` (enforces per-workspace `idempotencyKey` uniqueness and `Object.freeze`), `computeFieldDiff`, `groupCorrelatedEvents`, and `exportAuditEventsToSanitizedCsv` (neutralizes `=`, `+`, `-`, `@`, `\t`, `\r` spreadsheet formula triggers).
- `platformAuth.service.ts` & `platformAnalytics.service.ts`: Least-privilege platform operator role matrix, isolated Super Admin route access checks, recurring MRR summation (`Active` subscriptions only), and explicitly disclosed Estimated Gross Contribution Margin calculations.
- `permission.service.ts`: Evaluates customer workspace permissions (`audit.view`, `audit.export`, `audit.security.view`, `audit.review`, `audit.governance.manage`, etc.) and regional/branch record filtering cleanly.
- `mockCallSimulation.service.ts`, `mockWorkflowSimulation`, `mockRetrieval.service.ts`, `mockDelivery.service.ts`: Deterministic interactive simulations for calls, node step-debugging, RAG chunk retrieval, and operational timelines.
- `contracts/backend.contracts.ts`: Interfaces ready to swap mock implementations for Phase 2 REST clients cleanly without modifying React UI components.
