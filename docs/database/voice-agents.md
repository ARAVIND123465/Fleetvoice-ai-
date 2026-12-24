# Voice Agents Database (`voice_agents` & child tables)

Tables added in revision `20261223_voice_agents`:
- `voice_agents` — Tenant-owned agent header (`UNIQUE (organization_id, slug)`), draft/published pointers, soft delete.
- `agent_versions` — Immutable published snapshots (`UNIQUE (agent_id, version_number)`), optimistic `revision`.
- `voice_configurations` — ElevenLabs STT/TTS parameters per version (zero API keys stored).
- `agent_languages` — Multilingual config (`en-IN`, `ta-IN`, `hi-IN`, `kn-IN`), exactly one enabled default required before publish.
- `agent_tools` — Registered tool allowlist; consequential tools (`incident_create`, `dispatcher_notify`, `customer_notify`, `recovery_coordination`) must keep `approval_required=true`.
- `agent_escalations` — Version-scoped escalation policies.
- `agent_templates` — 7 reusable logistics templates without private data or invented voice IDs.
