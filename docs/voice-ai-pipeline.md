# FleetVoice AI — End-to-End Voice AI Pipeline

FleetVoice AI combines **ElevenLabs Scribe (STT)**, **Google Gemini (`google-genai`)**, **Deterministic Speech Normalization**, and **ElevenLabs Text-to-Speech (TTS)** into a single synchronous request-response audio conversation endpoint: **`POST /api/v1/ai/speech/converse`**.

---

## 1. Execution Flow (`VoiceConversationPipeline`)

1. **Bounded Upload Ingestion**: `_read_upload_bounded` streams multipart uploads in 64 KB chunks rejecting files above `STT_MAX_AUDIO_SIZE_MB` (`10 MB`).
2. **Audio & Container Validation**: `validate_audio_bytes` checks magic bytes, MIME matching, PyAV stream integrity, duration (`<= 30s`), and guarantees temporary `fv_stt_*` directory deletion.
3. **Speech-to-Text (`ElevenLabsSTTProvider`)**: Async `POST /v1/speech-to-text` (`scribe_v3`) transcribes spoken `en-IN`, `ta-IN`, `hi-IN`, `kn-IN`, or `auto` without forced translation.
4. **Session Memory & Logistics Reasoning (`GeminiLLMProvider`)**: `LogisticsChatService` retrieves temporary text turns for `session_id` (isolated LRU + TTL memory, text only — no audio stored) and invokes `gemini-2.5-flash` using voice-friendly safety prompts.
5. **Speech Text Normalization (`normalize_text_for_speech`)**: Keeps the original Gemini reply unchanged in `response` while cleaning Markdown/URLs and expanding safe units (`km`, `kg`, `ETA`, `NH 44`) without mutating shipment IDs (`SHP-4812`) or vehicle plates (`TN-38-AB-1234`).
6. **Text-to-Speech & Output Validation (`ElevenLabsTTSProvider` + `validate_generated_audio`)**: Synthesizes audio in the verified spoken language, checks audio container integrity & size limits, and encodes bounded Base64 (`audio_base64`).

---

## 2. Partial Failure Isolation Guarantees

| Stage Failed | Behavior |
| :--- | :--- |
| **Audio Validation or STT Fails** | Request stops immediately with standardized `4xx`/`5xx` error; **neither Gemini nor TTS is called**. |
| **Gemini LLM Fails After STT** | Returns honest `502`/`503`/`504` error containing `error.details: [{"transcript": ..., "language": ...}]` so the caller keeps the transcription cleanly without fabricated AI replies; **TTS is not called**. |
| **TTS Fails After Gemini** | Returns **HTTP `200 OK`** with the real Gemini `response`, `session_id`, `transcript`, `audio_available: false`, `audio_base64: null`, and safe `tts_error_code` (e.g., `TTS_CREDITS_EXHAUSTED`, `UNSUPPORTED_TTS_LANGUAGE`, `TTS_TIMEOUT`, `GENERATED_AUDIO_TOO_LARGE`). Text conversation history remains intact so the user continues smoothly with text. |

---

## 3. Monotonic Latency Telemetry

Every `VoiceConversationResponse` includes `latencies` measured with `time.perf_counter()`:
- `audio_validation_ms`
- `stt_ms`
- `llm_ms`
- `text_normalization_ms`
- `tts_ms`
- `total_ms`

No SLA latency claims are made; all reported numbers reflect actual measured wall-clock elapsed duration per request.

---

## 4. Transport & Known Limitations (Current Milestone)

- **Base64 JSON Overhead**: Returning `audio_base64` inside JSON adds **~33% payload size overhead** relative to binary MP3 bytes (`TTS_MAX_AUDIO_RESPONSE_BYTES` bounds raw audio before encoding). Dedicated streaming/binary WebRTC or browser playback optimization will follow in subsequent milestones.
- **No Persistent Database or Telephony**: Conversation memory and quota guards live in single-process Python memory (reset on restart). No PostgreSQL, Redis, LiveKit, WebRTC, or real dispatch actions are executed.
- **External Data Processing**: Uploaded driver audio and speech text are processed by ElevenLabs (US/cloud API unless enterprise ZRM `enable_logging=false` is enabled) and conversation text is processed by Google Gemini API.

---

## 5. Testing via Swagger & `curl`

Start the server and open **Swagger UI** at `http://127.0.0.1:8000/docs`, or send a full voice conversation turn with `curl`:

```bash
curl -X POST http://127.0.0.1:8000/api/v1/ai/speech/converse \
  -F "audio=@driver_checkin.wav" \
  -F "language=auto" \
  -F "voice_profile=driver_assistance"
```
