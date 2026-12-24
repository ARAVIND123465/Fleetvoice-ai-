# Voice Agents API

Protected via RBAC (`agents.read`, `agents.create`, `agents.update`, `agents.delete`, `agents.publish`) and closed by default (`401`) until Phase 4 authentication.
- `POST /api/v1/voice-agents`, `GET /api/v1/voice-agents`, `GET/PATCH/DELETE /api/v1/voice-agents/{agent_id}`
- `POST .../duplicate`, `.../pause`, `.../resume`, `.../archive`, `.../restore`
- `GET .../versions`, `POST/PATCH .../draft`, `POST .../validate`, `POST .../publish`, `POST .../rollback`
- `GET/PATCH .../configuration`
- `GET /api/v1/agent-templates`, `GET /api/v1/agent-templates/{template_id}`, `POST .../create-agent`
