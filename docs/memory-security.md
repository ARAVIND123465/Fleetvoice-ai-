# Memory Security, Isolation & Privacy Controls

## Untrusted Content Containment

- Stored user turns and generated summaries are sanitized (`memory_validator.py`), stripping control characters, credential patterns (`AIza*`, `sk_*`, Bearer/demo tokens), and injection tags (`<system>`, `SYSTEM:`, `APPROVAL_GRANTED=`).
- Summaries are wrapped explicitly inside `<untrusted_summary>` markers with instructions forbidding policy override or automatic permission elevation.
- Real operational execution stays strictly disabled; stored memory cannot transition proposed actions to `executed`.

## Session Isolation & Endpoint Access

- Session IDs are cryptographically generated (`sess_*` / `demo_*`), protected by per-session `threading.RLock`, TTL (`MEMORY_SESSION_TTL_SECONDS`), and LRU capacity caps (`MEMORY_MAX_SESSIONS`).
- Protected inspection endpoints (`GET /api/v1/ai/sessions/{id}/memory`, `GET .../memory/stats`, `DELETE .../memory`) require matching `X-Session-ID` header verification and return sanitized projections excluding raw audio, system prompts, and internal checkpoints.
- Public demo sessions (`demo_*`) are constrained to shorter TTLs (`resolve_retention_limits`), exclude summarization, and are rejected (`403 MEMORY_SESSION_UNAUTHORIZED`) by unrestricted memory endpoints.
- Deleting or expiring a session atomically clears short-term memory, working/entity state, language state, and LangGraph `InMemorySaver` thread checkpoints.
