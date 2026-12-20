# FleetVoice AI — PostgreSQL 16 & Docker Setup (Phase 2, Task 02)

This guide covers local **PostgreSQL 16** container provisioning via Docker Compose V2 (`docker-compose.yml` at repository root), compatible with **macOS** including **Apple Silicon (`arm64`)**.

> **Current Phase Boundary:** Task 02 provisions PostgreSQL container infrastructure only. Application tables, SQLAlchemy models, Alembic migrations, Redis, Celery, and FastAPI DB connectivity checks (`GET /api/v1/health/ready`) remain intentionally deferred to Task 03+.

---

## 1. Environment Variables: Root `.env` vs. `backend/.env`

FleetVoice AI keeps Docker database environment configuration cleanly separated from FastAPI runtime settings:

| File | Read By | Variables | Purpose |
| :--- | :--- | :--- | :--- |
| Root `./.env` (from `.env.example`) | Docker Compose & Vite | `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT`, `VITE_*` | Supplies credentials to `fleetvoice-postgres` cleanly without duplicating backend app settings. Vite only bundles `VITE_*` prefixes, never `POSTGRES_*`. |
| `./backend/.env` (from `backend/.env.example`) | FastAPI (`Pydantic Settings`) | `APP_NAME`, `APP_ENV`, `APP_VERSION`, `API_V1_PREFIX`, `DEBUG`, `HOST`, `PORT`, `LOG_LEVEL`, `CORS_ORIGINS` | Controls FastAPI HTTP configuration without embedding Compose container keys. |

### Initial Setup Before Starting PostgreSQL

1. Copy the root template to a local ignored `.env`:
   ```bash
   cp .env.example .env
   ```
2. Set a strong local value for `POSTGRES_PASSWORD=` inside `.env` (leave `.env.example` empty — never commit real `.env` files or passwords).

```env
POSTGRES_DB=fleetvoice_db
POSTGRES_USER=fleetvoice_user
POSTGRES_PASSWORD=replace_with_local_dev_password
POSTGRES_PORT=5433
```

---

## 2. Container Architecture, Storage & Networking

- **Service & Container:** `postgres` (`fleetvoice-postgres`) running official multi-arch `postgres:16` (`linux/arm64` native on Apple Silicon)
- **Host Port Exposure:** Bound strictly to `127.0.0.1:${POSTGRES_PORT:-5433}:5432` — never exposed publicly on `0.0.0.0`
- **Character Set & Timezone:** UTF-8 (`--encoding=UTF8 --locale=C.UTF-8`) supporting multilingual logistics data (English, Tamil, Hindi, Kannada) and `TZ=UTC` / `PGTZ=UTC`
- **Persistent Volume (`fleetvoice_postgres_data`):** Mounted at `/var/lib/postgresql/data`. Data survives `docker compose stop`, `restart`, container recreation, and `docker compose down`.
  - **WARNING:** `docker compose down -v` **permanently deletes** `fleetvoice_postgres_data` and all local database data!
- **Dedicated Bridge Network (`fleetvoice-network`):** Prepared for future FastAPI, Redis, Celery, and Voice AI containers cleanly isolated on one Docker bridge.
- **Health Check:** `pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}` (`interval: 10s`, `timeout: 5s`, `retries: 5`, `start_period: 20s`).
- **Role Security Note:** The initial `fleetvoice_user` bootstrap role is for local development bootstrap only. Production deployments will enforce dedicated least-privilege application roles rather than bootstrap superusers.

---

## 3. Future SQLAlchemy Connection URL Formats (Task 03 Preparation)

- **From Host Machine (e.g., local Uvicorn running on macOS host):**
  ```text
  postgresql+psycopg://USER:PASSWORD@localhost:5433/fleetvoice_db
  ```
- **From Future Containerized Services on `fleetvoice-network`:**
  ```text
  postgresql+psycopg://USER:PASSWORD@postgres:5432/fleetvoice_db
  ```
> **Password Encoding Rule:** Any special characters inside `PASSWORD` (`@`, `:`, `/`, `#`, `?`, `%`, `&`) must be percent-encoded (e.g., via Python `urllib.parse.quote_plus`) inside connection URLs. SQLAlchemy / Psycopg integration belongs to Task 03.

---

## 4. macOS Development Commands

```bash
# Validate Compose YAML syntax (requires .env or exported POSTGRES_PASSWORD)
docker compose config

# Start PostgreSQL in background
docker compose up -d postgres

# Check container & health status
docker compose ps

# View PostgreSQL logs
docker compose logs -f postgres

# Open psql CLI inside running container
docker compose exec postgres psql -U fleetvoice_user -d fleetvoice_db

# Restart / Stop PostgreSQL cleanly (preserves volume!)
docker compose restart postgres
docker compose stop postgres

# Inspect persistent named volume
docker volume inspect fleetvoice_postgres_data
```

### Verification Queries (Run in `psql` once healthy)

```sql
SELECT version();
SELECT current_database();
SELECT current_user;
SELECT NOW();
SHOW server_encoding;
SHOW timezone;
```

---

## 5. Local Backup & Restore (`pg_dump` / `psql`)

Create a non-committed local backup directory (`mkdir -p backups`, excluded via `.gitignore`):

```bash
# 1. Export plain SQL backup from running container
docker compose exec -T postgres pg_dump -U fleetvoice_user -d fleetvoice_db > backups/fleetvoice_backup.sql

# 2. Create a separate test database and restore cleanly without touching main DB
docker compose exec postgres createdb -U fleetvoice_user fleetvoice_restore_test
docker compose exec -T postgres psql -U fleetvoice_user -d fleetvoice_restore_test < backups/fleetvoice_backup.sql
```

---

## 6. Troubleshooting Guide

| Symptom | Cause | Safe Resolution |
| :--- | :--- | :--- |
| `Cannot connect to the Docker daemon` | Docker Desktop is not running on macOS. | Open **Docker Desktop**, wait until Engine says *Running*, then run `docker compose up -d postgres`. |
| `address already in use` on port `5433` | Another local Postgres/service holds port `5433`. | Inspect with `lsof -i :5433` or override `POSTGRES_PORT=5434` inside root `.env`. |
| Container stays `unhealthy` | Startup script still initializing or mismatched `POSTGRES_USER`/`POSTGRES_DB`. | Check logs via `docker compose logs postgres`; ensure `.env` matches initial bootstrap DB/user. |
| `password authentication failed` | Existing volume `fleetvoice_postgres_data` was initialized earlier with a different password. | Restore the original password in `.env` OR change user password via `ALTER USER fleetvoice_user WITH PASSWORD '...'` via existing working access — **never** delete volumes blindly. |
| `POSTGRES_PASSWORD must be configured` on `up` | Missing root `.env` or empty `POSTGRES_PASSWORD`. | Copy `cp .env.example .env` and assign a local password. |
| Connection refused from host | Connecting to container port `5432` instead of host port `5433`, or container stopped. | Ensure container is `healthy` (`docker compose ps`) and connect to `localhost:5433`. |
| Compose YAML interpolation error | Running outdated Compose v1 (`docker-compose`) instead of Docker Compose V2 (`docker compose`). | Use `docker compose` (with a space) and verify `docker compose version`. |
| Container crash loop on startup | Corrupted local init args or low Docker Desktop VM disk/RAM. | Inspect `docker compose logs postgres` cleanly and verify Docker Desktop resources. |
