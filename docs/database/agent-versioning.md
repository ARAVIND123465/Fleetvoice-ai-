# Agent Versioning

- Editing an `ACTIVE` agent automatically creates a separate `DRAFT` version (`version_number + 1`).
- Published versions are immutable; active conversations pin their `agent_version_id`.
- Optimistic locking uses `expected_revision` (returns HTTP `409 REVISION_CONFLICT` on stale save).
- Rollback creates a **new** `PUBLISHED` version cloned from the target historical version without mutating history.
