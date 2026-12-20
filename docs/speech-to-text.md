# FleetVoice AI — ElevenLabs Speech-to-Text Engine

FleetVoice AI uses **ElevenLabs Scribe** (`POST https://api.elevenlabs.io/v1/speech-to-text`) as the asynchronous multilingual Speech-to-Text (STT) engine in the Python FastAPI backend (`backend/`). Audio is validated locally, transcribed in the driver's spoken language, and optionally routed directly to the Gemini logistics conversation engine.

> **Backend-Only Credentials:** `ELEVENLABS_API_KEY` and `GEMINI_API_KEY` live exclusively in backend environment variables (`backend/.env`, git-ignored) and must never appear in Vite `VITE_*` frontend variables, logs, or API responses.

---

## 1. Architecture & Module Layout

| Module | Responsibility |
| :--- | :--- |
| `app/ai/speech/base.py` | Provider-agnostic `BaseSTTProvider` interface, `STTResult`, `STTWordTimestamp` |
| `app/ai/speech/elevenlabs_stt.py` | Async `ElevenLabsSTTProvider` via `httpx.AsyncClient` (`xi-api-key`, bounded retries) |
| `app/ai/speech/audio_validator.py` | Bounded upload validation: magic bytes, MIME matching, PyAV container & duration check (`<= 30s`), guaranteed temp cleanup |
| `app/ai/speech/language_mapper.py` | Explicit ISO-639-3 / BCP-47 mapping (`en-IN`↔`eng`, `ta-IN`↔`tam`, `hi-IN`↔`hin`, `kn-IN`↔`kan`) & `auto` detection |
| `app/ai/speech/service.py` | `SpeechToTextService` & `SpeechUsageGuard` (concurrency cap, per-client rate limiter, estimated seconds budget) |
| `app/api/v1/endpoints/speech.py` | `POST /api/v1/ai/speech/transcribe` & `POST /api/v1/ai/speech/chat` multipart endpoints |
| `app/schemas/speech.py` | `TranscriptionResponse`, `SpeechChatResponse`, `WordTimingSchema` |

Swapping or adding future speech providers requires implementing `BaseSTTProvider` without altering API routes or business logic.

---

## 2. Environment Configuration (`backend/.env`)

```env
ELEVENLABS_API_KEY=
STT_PROVIDER=elevenlabs
STT_MODEL=scribe_v3
STT_DEFAULT_LANGUAGE=en-IN
STT_TIMEOUT_SECONDS=30
STT_MAX_RETRIES=1
STT_MAX_AUDIO_SIZE_MB=10
STT_MAX_AUDIO_DURATION_SECONDS=30
STT_MAX_CONCURRENT_REQUESTS=2
STT_RATE_LIMIT_REQUESTS=15
STT_RATE_LIMIT_WINDOW_SECONDS=60
STT_MONTHLY_ESTIMATED_SECONDS_BUDGET=3600
```

- `STT_ENABLE_LOGGING` defaults to `None` (uses account default because ElevenLabs zero-retention `enable_logging=false` is restricted to Enterprise plans).

---

## 3. Multilingual Recognition Rules

| Application Tag | ElevenLabs ISO-639-3 (`language_code`) | Gemini Prompt Language |
| :--- | :--- | :--- |
| `en-IN` (`English`) | `eng` | `English` |
| `ta-IN` (`Tamil`) | `tam` | `Tamil` |
| `hi-IN` (`Hindi`) | `hin` | `Hindi` |
| `kn-IN` (`Kannada`) | `kan` | `Kannada` |
| `auto` or omitted | *(omitted → provider auto-detect)* | Mapped if `en-IN` / `ta-IN` / `hi-IN` / `kn-IN`; else `422 UNSUPPORTED_LANGUAGE` on `/chat` |

- Spoken Tamil, Hindi, Kannada, and English remain in their detected spoken language — no forced English translation is performed.
- If ElevenLabs detects a language outside the four supported languages during `/api/v1/ai/speech/chat`, `/chat` returns `422 UNSUPPORTED_LANGUAGE` cleanly instead of silently falling back to English.

---

## 4. Audio Formats & Validation Pipeline

Supported containers validated by **both** container magic bytes, declared `Content-Type`, and PyAV (`av`) stream inspection:

- **WAV** (`audio/wav`, `audio/x-wav`)
- **MP3** (`audio/mpeg`, `audio/mp3`)
- **WebM** (`audio/webm`, `video/webm`)
- **OGG / Opus** (`audio/ogg`, `application/ogg`, `audio/opus`)
- **M4A** (`audio/mp4`, `audio/x-m4a`, `audio/m4a`, `audio/aac`)
- **FLAC** (`audio/flac`, `audio/x-flac`)

Rejection codes:
- `400 EMPTY_AUDIO`: zero-byte upload
- `400 INVALID_AUDIO`: corrupted stream or mismatched header vs. MIME type
- `413 AUDIO_TOO_LARGE`: exceeds `STT_MAX_AUDIO_SIZE_MB` (checked via streaming chunks + validator)
- `415 UNSUPPORTED_AUDIO_FORMAT`: non-audio MIME or unsupported binary header
- `422 AUDIO_DURATION_EXCEEDED`: duration exceeds `STT_MAX_AUDIO_DURATION_SECONDS` (default `30s`)

Temporary inspection directories (`fv_stt_*`) are always deleted in `finally` before returning or sending audio upstream.

---

## 5. Free-Tier Safeguards, Retry Rules & Known Limitations

- **Concurrency Cap (`STT_MAX_CONCURRENT_REQUESTS=2`)**: prevents concurrent spikes from exhausting ElevenLabs concurrency limits.
- **Per-Client Sliding-Window Rate Limit (`15 req / 60s`)** and **Estimated Audio Budget (`3600s`)**: returns `429 STT_RATE_LIMIT_EXCEEDED` or `429 STT_USAGE_BUDGET_EXCEEDED` locally before calling ElevenLabs.
  - *Limitation:* Counters inside `SpeechUsageGuard` and `InMemoryConversationStore` live in single-process Python memory, reset when Uvicorn restarts, and are not shared across multiple workers. Durable database metering will arrive in a later phase.
- **Bounded Retries (`STT_MAX_RETRIES=1`)**: retries only on timeouts (`ReadTimeout`/`ConnectTimeout`), HTTP `429` transient throttles, and HTTP `5xx`. Invalid API keys (`401` → `503 STT_NOT_CONFIGURED`), missing permissions (`403` → `403 STT_FORBIDDEN`), exhausted credits (`402` or quota `429` → `402 STT_CREDITS_EXHAUSTED`), and unavailable models (`404` → `503 STT_NOT_CONFIGURED`) fail immediately without retrying.
- **Health Truthfulness (`GET /api/v1/health`)**: distinguishes `"status": "not_configured"` (`configured: false`) from `"status": "configured_unverified"` (`configured: true`, `connectivity_verified: false`) so startup health checks never incur ElevenLabs charges or fabricate live connectivity.
- **Current Scope**: Direct driver speech transcription & Speech-to-Gemini guidance only. Text-to-Speech (TTS), WebSockets/LiveKit telephony, PostgreSQL transcript storage, and automated dispatch mutations are excluded from this phase.

---

## 6. Local Verification & Example Commands

### Run Automated STT & Backend Tests
```bash
cd backend
source .venv/bin/activate
pytest -v
ruff check .
ruff format --check .
```

### Start API Server & Inspect Swagger Docs
```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
# Swagger UI: http://127.0.0.1:8000/docs
```

### Transcribe Audio (`POST /api/v1/ai/speech/transcribe`)
```bash
curl -X POST http://127.0.0.1:8000/api/v1/ai/speech/transcribe \
  -F "audio=@sample.wav" \
  -F "language=ta-IN" \
  -F "include_timestamps=false"
```

### Speech-to-Gemini Voice Turn (`POST /api/v1/ai/speech/chat`)
```bash
curl -X POST http://127.0.0.1:8000/api/v1/ai/speech/chat \
  -F "audio=@driver_checkin.wav" \
  -F "language=auto"
```
