# Public Demo Session Security

## Isolation & Least Privilege

- **Dedicated Namespace**: Public demo routes reside solely under `/api/v1/demo/*` and cannot access `/app/*`, organization workspaces, or internal AI endpoints.
- **No External Persistence**: Public demo sessions and conversation transcripts remain strictly in temporary server memory (`DemoSessionManagerStore` + isolated `InMemoryConversationStore`) and are removed when ended or expired.
- **Strict Tool/Operation Boundaries**: `build_public_demo_system_prompt` (`backend/app/ai/prompts/public_demo_prompt.py`) forbids claims of executing live dispatches, database writes, or phone calls, instructs safety checks when drivers report breakdowns, refuses sensitive PII requests, and resists prompt extraction.

## Authentication, Origin & Validation Controls

- **Feature Flag Default**: `PUBLIC_VOICE_DEMO_ENABLED` defaults to `false` across `.env.example` files. When disabled, session creation returns `403 PUBLIC_DEMO_DISABLED`.
- **Origin Verification**: `POST /api/v1/demo/sessions`, session mutations, and `WS /api/v1/demo/voice` enforce `DEMO_ALLOWED_ORIGINS` (`ORIGIN_FORBIDDEN` / WebSocket close `1008`).
- **HMAC-Signed Short-Lived Session Tokens**: Server generates cryptographically random `demo_*` session IDs and signs `X-Demo-Token` using `DEMO_SESSION_SECRET` (or ephemeral CSPRNG process key when omitted) with configurable `DEMO_SESSION_TOKEN_TTL_SECONDS`.
- **Ownership Binding**: Every `GET`, `PATCH`, `POST`, `DELETE`, and WebSocket connection verifies that the token HMAC signature and embedded `session_id` match the requested `{session_id}` path parameter.
- **Immediate Revocation**: Ending or closing the modal calls `DELETE /api/v1/demo/sessions/{id}`, immediately blacklisting the token so replay attempts receive `401 DEMO_UNAUTHORIZED`.
- **Zero Key Exposure**: `GEMINI_API_KEY` and `ELEVENLABS_API_KEY` stay strictly inside backend settings.
