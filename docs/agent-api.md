# Agent API Endpoints (`backend/app/api/v1/endpoints/agents.py`)

Protected development endpoints are mounted under `/api/v1/ai/agents` and disabled by default (`AGENT_ENGINE_ENABLED=false`).

| Method & Path | Purpose | Security & Response Notes |
| --- | --- | --- |
| `GET /api/v1/ai/agents/capabilities` | Inspect engine flags, intents, workflows & allowlisted actions | Always safe to inspect; returns `enabled=false` & `tool_execution_enabled=false` |
| `POST /api/v1/ai/agents/run` | Execute one turn of LangGraph workflow orchestration | Accepts `message`, optional `session_id`, `language`, `language_mode`; returns `run_id`, `session_id`, `intent`, `workflow`, `workflow_status`, `response`, `missing_information`, `sanitized_proposed_actions`, `approval_required`, `latency_ms` |
| `GET /api/v1/ai/agents/runs/{run_id}` | Inspect sanitized summary for an executed run | Requires matching `session_id` query param or `X-Agent-Session-ID` header (`401 AGENT_SESSION_UNAUTHORIZED` otherwise); hides prompts & internal graph state |
| `POST /api/v1/ai/agents/sessions/{session_id}/reset` | Erase temporary turns & LangGraph checkpoints for session | Frees in-memory thread checkpoints and associated sanitized run summaries |
