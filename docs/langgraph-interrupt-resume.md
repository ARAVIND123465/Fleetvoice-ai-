# LangGraph Interrupt & Resume

FleetVoice AI uses **LangGraph 1.3.5** official APIs:
- `langgraph.types.interrupt()`
- `langgraph.types.Command(resume=...)`
- `langgraph.checkpoint.memory.InMemorySaver`

## Replay-Safe Pattern
In `backend/app/ai/approvals/interrupt_graph.py`:
1. `create_idempotent_request(...)` computes a deterministic idempotency key from `session_id`, `plan_id`, `plan_version`, `action_id`, and `action_fingerprint`.
2. When the node replays on resume, the existing `ApprovalRequest` is returned without creating a duplicate.
3. `interrupt(payload)` pauses execution immediately and releases the worker without blocking an HTTP request.
4. Once an authorized reviewer submits a decision, `ApprovalResumeHandler.resume_langgraph_thread(...)` calls `Command(resume=...)` on the exact stored `thread_id` (never a client-supplied thread ID).
5. `mark_resumed(approval_id)` prevents duplicate resume calls.

## Limitations
- `InMemorySaver` checkpoints are lost on restart; durable recovery requires a PostgreSQL checkpointer (`AsyncPostgresSaver`) in Phase 2.
