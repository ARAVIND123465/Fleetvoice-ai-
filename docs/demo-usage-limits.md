# Public Demo Usage Limits & Abuse Protection

Because public website visitors can test FleetVoice AI without signing up, strict configurable budgets protect Gemini and ElevenLabs quotas against abuse or runaway sessions.

## Default Limits (`backend/app/core/config.py`)

| Setting | Default | Purpose |
| --- | --- | --- |
| `PUBLIC_VOICE_DEMO_ENABLED` | `false` | Master public enable switch |
| `DEMO_MAX_SESSION_SECONDS` | `120` | Hard wall-clock cap per demo session |
| `DEMO_MAX_TURNS` | `6` | Maximum conversation turns per session |
| `DEMO_MAX_TURN_SECONDS` | `30` | Maximum audio duration per spoken turn |
| `DEMO_IDLE_TIMEOUT_SECONDS` | `20` | Automatic close after visitor inactivity |
| `DEMO_MAX_CONCURRENT_SESSIONS` | `1` | Simultaneous active public voice streams |
| `DEMO_MAX_SESSIONS_PER_IP_PER_HOUR` | `3` | Rolling 1-hour IP quota |
| `DEMO_DAILY_SESSION_LIMIT` | `20` | Global UTC daily session ceiling |
| `DEMO_DAILY_AUDIO_SECONDS_BUDGET` | `900` | Global UTC daily audio seconds budget |
| `DEMO_DAILY_CHARACTER_BUDGET` | `3000` | Global UTC daily TTS character budget |
| `DEMO_SESSION_TOKEN_TTL_SECONDS` | `180` | HMAC token lifetime |

## Graceful Degradation & Error Responses

- Exceeding `DEMO_MAX_CONCURRENT_SESSIONS` returns `429 DEMO_CAPACITY_REACHED`.
- Exceeding IP hourly quota returns `429 DEMO_RATE_LIMITED`.
- Exhausting daily sessions, daily audio seconds, or daily TTS characters returns `429 DEMO_BUDGET_EXCEEDED`.
- Reaching `DEMO_MAX_TURNS` returns `429 DEMO_MAX_TURNS_REACHED`.
- Expired sessions return `410 DEMO_SESSION_EXPIRED` or close WebSocket cleanly.
- If ElevenLabs TTS fails or exhausts credits, voice replies automatically downgrade to live text responses (`audio_available: false`) without crashing the call.
