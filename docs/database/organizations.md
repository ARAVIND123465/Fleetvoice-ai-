# Organizations & Organization Settings (Phase 3, Task 03)

## Tables
- **`organizations`** (`backend/app/models/organization.py`): Multi-tenant root entity with UUID PK, unique normalized `slug`, timezone-aware timestamps, soft deletion (`deleted_at`), `status` (`ACTIVE`, `INACTIVE`, `SUSPENDED`, `ARCHIVED`), and `onboarding_status` (`NOT_STARTED`, `IN_PROGRESS`, `COMPLETED`).
- **`organization_settings`** (`backend/app/models/organization_settings.py`): 1:1 tenant configuration created atomically inside the same transaction as `organizations`. Safe defaults: `call_recording_enabled=false`, `human_approval_required=true`, `maximum_call_duration_seconds=300`.

## Migration
- Revision: `20261223_org_foundation` (`backend/alembic/versions/organization_foundation.py`).
- Includes PostgreSQL Row Level Security (`ENABLE ROW LEVEL SECURITY` + `FORCE ROW LEVEL SECURITY`) on `organization_settings` guarded by dialect check.
- Run once Docker Desktop is running:
  ```bash
  cd backend && .venv/bin/alembic upgrade head
  ```

## Limitations
- Live PostgreSQL RLS execution tests remain **NOT TESTED** until Docker Desktop is started.
- Authentication/JWT is deferred to Phase 3, Task 04; protected routes fail closed with HTTP `401`.
