# Agent State Management & Temporary Checkpoints

## Typed State (`backend/app/ai/agents/state.py`)

`AgentState(TypedDict, total=False)` separates untrusted user/model values from trusted server-controlled fields:

- **Session & Graph Identifiers**: `session_id`, `thread_id`, `run_id`, `messages` (`add_messages` reducer), `step_count`.
- **Untrusted Turn Inputs & Extractions**: `user_input`, `intent` (validated against `AgentIntent`), `extracted_entities` (`merge_entity_dicts` reducer), `collected_information`, `missing_information`.
- **Trusted Server & Policy Fields**: `selected_workflow`, `workflow_status`, `proposed_actions`, `tool_results`, `approval_required`, `approval_status`, `safety_status`, `error_code`, `trusted_scope` (`internal` vs `public_demo`), `trusted_asked_fields` (`merge_unique_strings` reducer prevents asking duplicate follow-up questions in loops), `trusted_approval_payload`, and `trusted_llm_usage`.

## Temporary In-Memory Checkpointing

- Uses LangGraph's official `InMemorySaver` via `IsolatedAgentCheckpointManager` (`backend/app/ai/agents/checkpoints/memory_checkpointer.py`).
- Each authorized application session binds exclusively to an unpredictable server-generated `thread_id` scoped as `(scope, session_id)` (`internal` vs `public_demo`).
- Bounded by `AGENT_SESSION_TTL_SECONDS`, `AI_MAX_ACTIVE_SESSIONS`, `AGENT_MAX_HISTORY_MESSAGES`, and `AGENT_MAX_ACTIVE_RUNS` with LRU + TTL eviction.
- **Process-Memory Limitation**: Checkpoints and run summaries are stored purely in Python memory, are lost on server restart, and are not shared across multiple worker processes. Persistent PostgreSQL checkpointing (`AsyncPostgresSaver`) will be introduced in later database tasks.
