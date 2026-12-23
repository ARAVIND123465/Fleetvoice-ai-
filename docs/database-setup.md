# FleetVoice AI — PostgreSQL Database Setup (Phase 3, Task 01)

## 1. Architecture
- **PostgreSQL 16** via root `docker-compose.yml` with persistent named volume `fleetvoice_postgres_data`, `localhost`-only binding (`127.0.0.1:${POSTGRES_PORT:-5433}:5432`), and isolated bridge network `fleetvoice-network`.
- **SQLAlchemy 2.x** supporting both:
  - Async (`AsyncPG` via `backend/app/db/async_session.py`, `backend/app/db/health.py`, `DATABASE_ENABLED=false` default).
  - Existing sync (`Psycopg 3` via `backend/app/db/session.py`) preserved for backward compatibility.
- **Alembic** configured for async SQLAlchemy (`backend/alembic/env.py`). No business tables are added in Task 01.

## 2. macOS Prerequisites
- Docker Desktop for Mac (must be running before starting PostgreSQL).
- Python 3.12 virtualenv at `backend/.venv`.

## 3. Environment Configuration
Add to your ignored local `backend/.env` (and root `.env` for Docker Compose):
```env
POSTGRES_DB=fleetvoice_db
POSTGRES_USER=fleetvoice_user
POSTGRES_PASSWORD=<choose-a-strong-local-password>
POSTGRES_HOST=localhost
POSTGRES_PORT=5433

DATABASE_ENABLED=false
DATABASE_URL=
DATABASE_POOL_SIZE=5
DATABASE_MAX_OVERFLOW=10
DATABASE_POOL_TIMEOUT=30
DATABASE_ECHO=false
```
Never commit real credentials. Keep existing `GEMINI_API_KEY` and `ELEVENLABS_API_KEY` untouched.

## 4. Start & Stop PostgreSQL (Safe Commands)
```bash
# Start PostgreSQL 16
docker compose up -d postgres

# Check health status
docker compose ps

# Safe verification queries
docker exec -it fleetvoice-postgres psql -U fleetvoice_user -d fleetvoice_db -c "SELECT 1;"
docker exec -it fleetvoice-postgres psql -U fleetvoice_user -d fleetvoice_db -c "SELECT current_database(), current_user, version();"

# Stop without deleting data (NEVER run docker compose down -v)
docker compose stop postgres
```

## 5. Health Endpoint
- `GET /api/v1/health/database`
  - `DATABASE_ENABLED=false` → HTTP `200`, `status: "disabled"`, `connected: false`, `latency_ms: null`
  - `DATABASE_ENABLED=true` & reachable → HTTP `200`, `status: "healthy"`, `connected: true`, `latency_ms: <float>`
  - `DATABASE_ENABLED=true` & unreachable → HTTP `503`, `status: "unavailable"`, `connected: false`
- Existing endpoints `/api/v1/health`, `/api/v1/health/live`, `/api/v1/health/db`, and `/api/v1/health/ready` remain preserved.

## 6. Alembic Commands
```bash
cd backend
.venv/bin/alembic history
.venv/bin/alembic current
.venv/bin/alembic upgrade head
.venv/bin/alembic downgrade -1
```

## 7. Backup & Recovery
```bash
# Backup (non-destructive)
docker exec fleetvoice-postgres pg_dump -U fleetvoice_user -d fleetvoice_db > backup_fleetvoice.sql

# Restore into an isolated target database
docker exec -i fleetvoice-postgres psql -U fleetvoice_user -d fleetvoice_db < backup_fleetvoice.sql
```

## 8. Common Issues
- **`failed to connect to the docker API ... docker.sock`**: Open **Docker Desktop** on macOS and wait until the engine reports running.
- **Port conflict**: Change `POSTGRES_PORT` in root `.env` and `backend/.env` (default `5433` avoids conflict with local `5432`).
