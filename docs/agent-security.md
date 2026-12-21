# Agent Security, Policy Allowlists & Human Approval Gate

## Trust Boundaries

- Untrusted user text and structured LLM extractions (`intent`, `extracted_entities`) are treated as advisory until validated by deterministic Pydantic schemas and Python policies.
- User prompts and LLM outputs cannot execute Python code, shell commands, SQL, or arbitrary HTTP calls.
- Prompt injection, secret exfiltration attempts, and policy-override commands are intercepted in `safety_check` before classification or response generation.

## Action Allowlists & Zero Execution

`backend/app/ai/agents/policies/action_policy.py` restricts actions solely to:
`LOOKUP_SHIPMENT`, `CREATE_INCIDENT`, `REQUEST_RECOVERY`, `REQUEST_REPLACEMENT_VEHICLE`, `UPDATE_ETA`, `NOTIFY_DISPATCHER`, `NOTIFY_CUSTOMER`, `ESCALATE_TO_HUMAN`.

Every action is deterministically assigned its canonical RBAC permission and sanitized flat string/scalar parameters. Real execution remains disabled (`status` is strictly `proposed`, `awaiting_approval`, or `blocked`).

## Human-in-the-Loop Approval Foundation

`backend/app/ai/agents/policies/approval_policy.py` enforces approval on high-impact actions (`CREATE_INCIDENT`, `REQUEST_RECOVERY`, `REQUEST_REPLACEMENT_VEHICLE`, `UPDATE_ETA`, `NOTIFY_CUSTOMER`, `ESCALATE_TO_HUMAN`), ignoring any LLM-generated approval claims and generating `trusted_approval_payload` prepared for LangGraph `interrupt()` and `Command(resume=...)` in AI Task 12.

## Public Demo Restrictions

When invoked from `/api/v1/demo/*`, runs execute inside `scope="public_demo"`:
- High-risk internal actions (`CREATE_INCIDENT`, `REQUEST_RECOVERY`, `REQUEST_REPLACEMENT_VEHICLE`, `UPDATE_ETA`, `NOTIFY_CUSTOMER`) are automatically constrained to `status="blocked"`.
- Demo checkpoints and runs are isolated from internal `/api/v1/ai/agents/runs/{run_id}` lookups (`401 AGENT_SESSION_UNAUTHORIZED`).
- Existing demo rate limits, concurrent caps, and daily provider budgets remain enforced.
