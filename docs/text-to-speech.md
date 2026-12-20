# FleetVoice AI — ElevenLabs Text-to-Speech Engine

FleetVoice AI integrates **ElevenLabs Text-to-Speech** (`POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}`) in the FastAPI backend (`backend/`) so spoken driver, dispatcher, and customer responses can be synthesized cleanly in English, Tamil, Hindi, and Kannada without exposing credentials to the browser.

> **Backend-Only Credentials:** `ELEVENLABS_API_KEY` and `TTS_VOICE_ID` reside strictly in backend environment variables (`backend/.env`, git-ignored) and are never exposed in frontend `VITE_*` variables, API payloads, or logs.

---

## 1. Architecture & Module Layout

| Module | Responsibility |
| :--- | :--- |
| `app/ai/speech/base.py`, `tts_provider.py` | Provider-agnostic `BaseTTSProvider` contract & `TTSSynthesisResult` |
| `app/ai/speech/elevenlabs_tts.py` | Async `ElevenLabsTTSProvider` calling `/v1/text-to-speech/{voice_id}` & `/v1/voices` with `xi-api-key` |
| `app/ai/speech/voice_registry.py` | 4 logistics voice profiles + TTL-cached account availability verification |
| `app/ai/speech/text_normalizer.py` | Cleans Markdown/URLs & expands ambiguous units while preserving shipment/vehicle IDs |
| `app/ai/speech/audio_response.py` | Validates returned MP3/PCM bytes (headers, PyAV stream decode, size cap) & Base64 encoding |
| `app/ai/speech/language_mapper.py` | Maps `en-IN`/`ta-IN`/`hi-IN`/`kn-IN` cleanly per model capability matrix |
| `app/ai/speech/service.py` | `TextToSpeechService` & `TTSUsageGuard` (concurrency cap, rate limit, daily character budget) |

---

## 2. Environment Configuration (`backend/.env`)

```env
ELEVENLABS_API_KEY=
TTS_PROVIDER=elevenlabs
TTS_MODEL=eleven_v3
TTS_VOICE_ID=
TTS_OUTPUT_FORMAT=mp3_44100_128
TTS_TIMEOUT_SECONDS=30
TTS_MAX_TEXT_LENGTH=1000
TTS_MAX_CONCURRENT_REQUESTS=2
TTS_DAILY_CHARACTER_BUDGET=2000
```

Optional per-profile overrides: `TTS_VOICE_LOGISTICS_ID`, `TTS_VOICE_DRIVER_ID`, `TTS_VOICE_FLEET_OPS_ID`, `TTS_VOICE_CUSTOMER_ID`.

---

## 3. Model Selection & Language Support Matrix

| ElevenLabs Model ID | Supported FleetVoice Languages | `language_code` Body Param | Relative Credits / Char | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `eleven_v3` *(Default)* | `en-IN`, `ta-IN`, `hi-IN`, `kn-IN` | Yes (`en`, `ta`, `hi`, `kn`) | `1.0x` | Expressive speech across 70+ languages including Tamil, Hindi, and Kannada; uses discrete stability (`0.5` balanced default). Not compatible with legacy WS streaming. |
| `eleven_flash_v2_5` | `en-IN`, `ta-IN`, `hi-IN` *(No Kannada)* | Yes (`en`, `ta`, `hi`) | `0.5x` | Ultra-low latency (~75 ms model inference) across 32 languages; rejects `kn-IN` safely (`422 UNSUPPORTED_TTS_LANGUAGE`). |
| `eleven_turbo_v2_5` | `en-IN`, `ta-IN`, `hi-IN` *(No Kannada)* | Yes (`en`, `ta`, `hi`) | `0.5x` | Balanced low-latency 32-language model; rejects `kn-IN` safely. |
| `eleven_multilingual_v2` | `en-IN`, `ta-IN`, `hi-IN` *(No Kannada)* | Omitted *(unsupported on endpoint)* | `1.0x` | 29-language model; auto-language from script, omits `language_code` field. |

- FleetVoice AI **never** falls back silently to generating speech in a different language if a configured model does not support the requested language.

---

## 4. Curated Application Voice Profiles

`GET /api/v1/ai/speech/voices` exposes 4 approved application profiles without leaking private ElevenLabs voice IDs or account billing details:

- `logistics_assistant`: **Professional Logistics Assistant**
- `driver_assistance`: **Friendly Driver Assistance Assistant**
- `fleet_operations`: **Fleet Operations Assistant**
- `customer_support`: **Customer Shipment Support Assistant**

Availability values:
- `not_configured`: `ELEVENLABS_API_KEY` is missing
- `voice_not_configured`: `TTS_VOICE_ID` (or profile override) is empty
- `available_unverified`: configured statically, live `/v1/voices` check not cached yet
- `available` / `unavailable`: verified against TTL-cached `GET /v1/voices` response (`TTS_VOICE_CACHE_TTL_SECONDS=300`)

No voice cloning or unauthorized speaker imitation is implemented.

---

## 5. Audio Output Formats

| Format Setting | HTTP `Content-Type` | Notes |
| :--- | :--- | :--- |
| `mp3_44100_128` *(Default)* | `audio/mpeg` | Compatible with ElevenLabs Free & Starter tiers and all modern browsers |
| `mp3_44100_96`, `mp3_44100_64`, `mp3_22050_32` | `audio/mpeg` | Bandwidth-reduced MP3 options |
| `pcm_16000`, `pcm_22050`, `pcm_24000` | `audio/pcm` | Raw 16-bit PCM (`pcm_44100` omitted by default due to higher-tier restrictions) |
| `ulaw_8000` | `audio/basic` | Telephony 8kHz mu-law |

---

## 6. Usage Protections, Privacy & Limitations

- **Budget & Rate Guardrails (`TTSUsageGuard`)**: enforces `TTS_MAX_TEXT_LENGTH=1000`, `TTS_MAX_CONCURRENT_REQUESTS=2`, `TTS_RATE_LIMIT_REQUESTS=15/60s`, `TTS_DAILY_CHARACTER_BUDGET=2000`, and `TTS_MAX_AUDIO_RESPONSE_BYTES=5 MB`.
  - *Limitation:* Counters live in single-process Python memory, reset on restart, and track estimated characters rather than authoritative ElevenLabs billing credits.
- **No Persistent Audio Storage**: synthesized audio is validated in memory and returned directly or Base64-encoded with `Cache-Control: no-store`.
- **Logging Privacy**: only non-sensitive metrics (`profile`, `lang`, `format`, `chars`, `est_credits`, `latency_ms`) are logged — never raw text, audio bytes, or API keys.

---

## 7. API Endpoints & Testing Examples

### List Voice Profiles
```bash
curl http://127.0.0.1:8000/api/v1/ai/speech/voices
```

### Synthesize Audio (`POST /api/v1/ai/speech/synthesize`)
```bash
curl -X POST http://127.0.0.1:8000/api/v1/ai/speech/synthesize \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Are you safely parked off National Highway 44? Please confirm shipment SHP-4812.",
    "language": "en-IN",
    "voice_profile": "driver_assistance"
  }' \
  --output reply.mp3
```
