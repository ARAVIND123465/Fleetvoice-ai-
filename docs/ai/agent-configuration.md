# Agent Configuration & Runtime Resolver

- Validator: `backend/app/ai/agents/configuration_validator.py`
- Resolver: `backend/app/ai/agents/configuration_resolver.py`
- Modes: `PREVIEW` / `TEST` may read drafts; `PRODUCTION` resolves only `ACTIVE` agents' published configuration and rejects `PAUSED`/`ARCHIVED`/`DRAFT` agents with `409 AGENT_NOT_ACTIVE`.
- Organization prompts never override platform safety, authorization, or tool approval policies.
