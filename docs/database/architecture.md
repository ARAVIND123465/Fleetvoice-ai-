# FleetVoice AI — Database Architecture (Phase 3, Task 02)

## 1. Design Goals
- **PostgreSQL 16** shared database, shared schema, strict `organization_id` tenant isolation with **Row Level Security (RLS)** defense-in-depth.
- **SQLAlchemy 2.x + AsyncPG + Alembic** (foundation established in Phase 3, Task 01).
- **UUIDv4/UUIDv7 primary keys** (`uuid` type) on all core entities to prevent ID enumeration and support safe distributed creation.
- **Timezone-aware timestamps** (`timestamptz`) stored in UTC (`created_at`, `updated_at`).
- **Normalized relational modeling** for core logistics, identity, voice, incident, workflow, approval, and billing records; `jsonb` strictly limited to flexible metadata, tool parameters, and immutable snapshot payloads.
- **Numeric precision** (`numeric(14,4)` / `numeric(12,2)`) for monetary values with explicit ISO-4217 `currency`. Never store raw card details or provider API keys in business tables.

## 2. Module Breakdown (93 Proposed Tables)
| # | Module | Tables | Priority Span |
|---|--------|--------|---------------|
| 1 | Organizations | 4 | P0 |
| 2 | Authentication & Authorization | 8 | P0–P1 |
| 3 | Voice AI Agents | 6 | P0–P1 |
| 4 | Fleet Management | 6 | P0–P2 |
| 5 | Shipment Management | 7 | P0–P2 |
| 6 | Voice Conversations | 7 | P0–P1 |
| 7 | AI Memory | 5 | P0–P2 |
| 8 | Incident Management | 5 | P0–P1 |
| 9 | Workflow Automation | 7 | P1–P2 |
| 10 | Human Approvals & Escalations | 4 | P0–P1 |
| 11 | Knowledge Base & Future RAG | 6 | P2–P3 |
| 12 | Integrations & Webhooks | 6 | P1–P2 |
| 13 | Subscription & Billing | 9 | P1–P3 |
| 14 | Notifications | 4 | P1 |
| 15 | Super Admin, Audit & Platform | 7 | P0–P2 |
| — | **Total** | **93** | — |

> *(Note: `public_demo_sessions` is intentionally isolated from tenant-owned `conversations` via nullable `organization_id` + explicit `session_scope` CHECK constraint so public demo traffic can never read private tenant data.)*

## 3. Existing Implementation Audit
- **Implemented**: FastAPI, Gemini LLM, ElevenLabs STT/TTS, Realtime WS, Multilingual EN/TA/HI/KN, Public Demo, LangGraph orchestrator + HITL approvals (`InMemorySaver` + in-memory stores), Async SQLAlchemy 2.x + AsyncPG foundation (`DATABASE_ENABLED=false` default), Alembic async config.
- **Not yet implemented**: Business ORM models (`backend/app/models/`), persistent AI memory, auth/JWT endpoints, AI Task 10 tool registry/gateway, AI Task 11 breakdown package, Redis, billing, telephony, RAG/pgvector.
