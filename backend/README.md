# FleetVoice AI Backend API (Core Foundation + Gemini LLM + ElevenLabs STT/TTS)

This directory contains the Python 3.12 **FastAPI + Gemini LLM (`google-genai`) + ElevenLabs Scribe STT & TTS (`httpx` + `av`)** backend service for **FleetVoice AI**, strictly isolated from the React/Vite frontend at the repository root.

---

## Architecture Overview

```text
backend/
├── app/
│   ├── main.py                        # FastAPI create_app(), lifespan, CORS & ASGI tracing middleware
│   ├── api/v1/
│   │   ├── router.py                  # Centralized /api/v1 router (health, chat, speech, realtime)
│   │   └── endpoints/
│   │       ├── health.py              # /health, /health/live, /health/database (async), /health/db, /health/ready
│   │       ├── chat.py                # POST /ai/chat & DELETE /ai/sessions/{session_id}
│   │       ├── speech.py              # Batch STT/TTS & POST /ai/speech/converse
│   │       └── realtime.py            # /ai/voice/realtime/{status,token} & WS /ai/voice/realtime
│   ├── core/
│   │   ├── config.py                  # Pydantic Settings V2 (App, Gemini LLM, ElevenLabs STT, PostgreSQL prep)
│   │   ├── exceptions.py              # Standardized JSON errors & timeouts (400, 402, 403, 413, 415, 422, 429, 502-504)
│   │   └── logging.py                 # Structured JSON logging with request_id ContextVar
│   ├── ai/
│   │   ├── llm/
│   │   │   ├── base.py                # Provider-agnostic BaseLLMProvider contract
│   │   │   ├── gemini_provider.py     # Official google-genai Client with timeouts & retries
│   │   │   └── service.py             # LogisticsChatService + SlidingWindowRateLimiter
│   │   ├── speech/
│   │   │   ├── base.py                # BaseSTTProvider & BaseTTSProvider contracts
│   │   │   ├── stt_provider.py        # Provider-agnostic STT domain exports
│   │   │   ├── tts_provider.py        # Provider-agnostic TTS domain exports
│   │   │   ├── elevenlabs_stt.py      # Async ElevenLabs Scribe provider (/v1/speech-to-text)
│   │   │   ├── elevenlabs_tts.py      # Async ElevenLabs TTS provider (/v1/text-to-speech/{voice_id})
│   │   │   ├── audio_validator.py     # Magic bytes, MIME, PyAV duration check & cleanup
│   │   │   ├── audio_response.py      # Synthesized audio integrity checks & Base64 encoder
│   │   │   ├── voice_registry.py      # Curated logistics voice profiles & TTL cache
│   │   │   ├── text_normalizer.py     # Safe speech normalizer preserving logistics IDs
│   │   │   ├── language_mapper.py     # EN/TA/HI/KN STT + TTS model capability mapping
│   │   │   ├── service.py             # STT/TTS orchestration & memory quota/rate guards
│   │   │   └── pipeline.py            # Complete Audio -> STT -> Gemini -> TTS pipeline
│   │   ├── realtime/                  # Bidirectional WS voice streaming, VAD & interruption
│   │   ├── memory/session_store.py    # Bounded LRU + TTL expiring in-memory session store
│   │   ├── prompts/logistics_prompt.py# Voice-friendly EN/TA/HI/KN logistics guardrails
│   │   ├── agents/, tools/, rag/, evaluation/
│   ├── db/, models/, repositories/, services/, utils/
├── tests/                             # Mocked Gemini, ElevenLabs STT & foundation Pytest suite
├── .env.example                       # Safe backend env defaults
├── pyproject.toml                     # Ruff + Pytest configuration
└── requirements.txt                   # Exact core + Google Gen AI SDK requirements
```

---

## Python Environment & Gemini Configuration (macOS)

```bash
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Edit `backend/.env` and set your **backend-only** API keys (never put keys inside root Vite `VITE_*` variables or commit `.env`):

```env
GEMINI_API_KEY=your_google_ai_studio_key
GEMINI_MODEL=gemini-2.5-flash
LLM_TEMPERATURE=0.3
LLM_MAX_OUTPUT_TOKENS=512
LLM_TIMEOUT_SECONDS=30

ELEVENLABS_API_KEY=your_elevenlabs_api_key
STT_PROVIDER=elevenlabs
STT_MODEL=scribe_v3
STT_DEFAULT_LANGUAGE=en-IN
STT_TIMEOUT_SECONDS=30
STT_MAX_AUDIO_SIZE_MB=10
STT_MAX_AUDIO_DURATION_SECONDS=30
STT_MAX_CONCURRENT_REQUESTS=2

TTS_PROVIDER=elevenlabs
TTS_MODEL=eleven_v3
TTS_VOICE_ID=your_elevenlabs_voice_id
TTS_OUTPUT_FORMAT=mp3_44100_128
TTS_TIMEOUT_SECONDS=30
TTS_MAX_TEXT_LENGTH=1000
TTS_MAX_CONCURRENT_REQUESTS=2
TTS_DAILY_CHARACTER_BUDGET=2000
```

> **Documentation:** See [docs/speech-to-text.md](../docs/speech-to-text.md), [docs/text-to-speech.md](../docs/text-to-speech.md), [docs/voice-ai-pipeline.md](../docs/voice-ai-pipeline.md), [docs/realtime-voice-architecture.md](../docs/realtime-voice-architecture.md), and [docs/multilingual-ai-architecture.md](../docs/multilingual-ai-architecture.md).

---

## Running the Backend Server

```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### Available Endpoints

| Method & Path | Purpose | Notes |
| :--- | :--- | :--- |
| `GET /` | Service status | `FleetVoice AI API`, version `0.1.0` |
| `GET /api/v1/health` | Health + LLM config status | Distinguishes `configured` (`True`/`False`) from `connectivity_verified` (`False` without live ping) |
| `GET /api/v1/health/live` | Process liveness | Returns `200` when HTTP server is alive |
| `GET /api/v1/health/db` | Database probe | Real SQLAlchemy `SELECT 1` probe (`503` when DB not running) |
| `GET /api/v1/health/ready` | Readiness summary | Reports PostgreSQL + unconfigured Redis/Celery honestly |
| `POST /api/v1/ai/chat` | Logistics LLM chat | Generates multilingual responses (`English`, `Tamil`, `Hindi`, `Kannada`, `auto`), rate-limited |
| `GET /api/v1/ai/languages` | Language capabilities | Lists EN/TA/HI/KN locale & vendor code capabilities without leaking secrets |
| `PATCH /api/v1/ai/sessions/{session_id}/language` | Session language switch | Updates active session preference cleanly without erasing turn history |
| `POST /api/v1/ai/speech/transcribe` | ElevenLabs STT | Validates audio (`<=10MB`, `<=30s`, WAV/MP3/WebM/OGG/M4A/FLAC) and returns transcript + normalized language |
| `POST /api/v1/ai/speech/chat` | Speech-to-Gemini | Transcribes audio via ElevenLabs, maintains temporary session history, and returns Gemini guidance |
| `GET /api/v1/ai/speech/voices` | Approved voice profiles | Returns 4 curated personas & cached account availability without private IDs |
| `POST /api/v1/ai/speech/synthesize` | ElevenLabs TTS | Normalizes text, applies daily char budget, and returns `audio/mpeg` bytes + metadata headers |
| `POST /api/v1/ai/speech/converse` | Full Voice AI pipeline | Runs Audio -> STT -> Gemini -> Normalization -> TTS with partial text-only fallback & latency breakdown |
| `GET /api/v1/ai/voice/realtime/status` | Realtime capability check | Reports opt-in `REALTIME_VOICE_ENABLED` flag, models, and daily budget snapshot |
| `POST /api/v1/ai/voice/realtime/token` | Realtime WS authorization | Validates Origin & quotas cleanly and mints single-use HMAC WebSocket token |
| `WS /api/v1/ai/voice/realtime` | Realtime Voice & VAD WS | Streams PCM16 audio <-> ElevenLabs Realtime STT + Gemini Stream + Streaming TTS |
| `GET /api/v1/ai/agents/capabilities` | LangGraph agent status | Reports `AGENT_ENGINE_ENABLED`, intents, workflows & non-executing policy flags |
| `POST /api/v1/ai/agents/run` | LangGraph agent turn | Executes stateful workflow planning, safety, entities & human-approval gate |
| `GET /api/v1/ai/agents/runs/{run_id}` | Agent run lookup | Returns sanitized operational status strictly to owning `session_id` |
| `POST /api/v1/ai/agents/sessions/{session_id}/reset` | Reset agent thread | Erases temporary checkpoints & history cleanly for one session |
| `GET /api/v1/ai/sessions/{session_id}/memory` | Inspect session memory | Returns sanitized messages, confirmed entities & workflow state (`X-Session-ID` required) |
| `GET /api/v1/ai/sessions/{session_id}/memory/stats` | Session token telemetry | Returns context token estimate, summary state & active workflow counts |
| `DELETE /api/v1/ai/sessions/{session_id}/memory` | Reset session memory | Clears messages, entities, summaries & LangGraph checkpoints atomically |
| `GET /api/v1/demo/status` | Public demo capability check | Reports sanitized public demo config & limits (strictly disabled by default) |
| `POST /api/v1/demo/sessions` | Create public demo session | Validates Origin, daily/IP caps, and mints short-lived HMAC `X-Demo-Token` |
| `PATCH /api/v1/demo/sessions/{session_id}/language` | Demo language switch | Switches `auto` / EN / TA / HI / KN cleanly inside an active demo session |
| `POST /api/v1/demo/sessions/{session_id}/text-turn` | Demo text fallback | Executes bounded Gemini demo text turn when microphone access is unavailable |
| `POST /api/v1/demo/sessions/{session_id}/voice-turn` | Demo turn-based audio | Executes batch STT -> Gemini -> TTS demo turn fallback |
| `WS /api/v1/demo/voice` | Public demo streaming WS | Bidirectional realtime voice demo reusing `RealtimeSession` with isolated budgets |
| `DELETE /api/v1/demo/sessions/{session_id}` | Close public demo session | Revokes demo token, releases slot, and purges temporary memory |
| `DELETE /api/v1/ai/sessions/{session_id}` | Reset temporary memory | Clears session history cleanly; no public GET transcript route |
| `GET /docs`, `/redoc`, `/openapi.json` | OpenAPI docs | Active in non-production environments |

---

## Automated Tests & Linting

```bash
cd backend
source .venv/bin/activate
pytest -v
ruff check .
ruff format --check .
```

---

## Conversation Memory & Scope Limitations

- **Temporary Single-Worker Memory**: `InMemoryConversationStore` holds up to `AI_MEMORY_MAX_MESSAGES` turns per session (`AI_MEMORY_TTL_SECONDS` expiration, `AI_MAX_ACTIVE_SESSIONS` LRU cap). History is **lost on server restart** and **not shared across multiple Uvicorn workers**; PostgreSQL persistence will replace this in upcoming database tasks.
- **No Unauthenticated Business Mutations**: Provides STT, Gemini guidance, TTS audio synthesis, and full voice pipeline responses cleanly without calling real dispatch tools, database mutations, LiveKit, WebRTC, or RAG yet.
- **Process-Local Safeguards**: `InMemoryConversationStore`, `SpeechUsageGuard`, and `TTSUsageGuard` hold counters purely in local Python memory (reset on restart, per-worker only).
