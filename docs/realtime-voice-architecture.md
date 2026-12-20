# FleetVoice AI — Real-Time Voice Architecture

FleetVoice AI supports a continuous low-latency bidirectional voice streaming path alongside its existing turn-based upload fallback. Both paths run on top of FastAPI + AsyncIO with backend-isolated ElevenLabs and Google Gemini APIs.

---

## 1. End-to-End Streaming Topology

```text
Browser Microphone (44.1 / 48 kHz Float32)
  └─▶ AudioWorklet (/audio-worklets/pcm-processor.js)
        ├─ Continuous linear-interpolation downsampling -> 16 kHz mono
        └─ Clipping-clamped signed PCM16 LE 100ms chunks (3200 bytes)
              │ Binary WebSocket Frames
              ▼
FastAPI WS /api/v1/ai/voice/realtime?token=...
  ├─ Explicit Origin header & single-use HMAC-SHA256 token validation
  ├─ RealtimeAudioProcessor (PCM16 frame check + bounded 48-slot queue)
  └─ ElevenLabsRealtimeSTTClient -> wss://api.elevenlabs.io/v1/speech-to-text/realtime
        ├─ Partial transcripts (`partial_transcript`) -> client `transcript.partial`
        └─ VAD Final Commit (`committed_transcript` @ ~1.5s silence)
              │ Finalized non-empty utterance
              ▼
RealtimeConversationPipeline (single interruptible asyncio.Task)
  ├─ InMemoryConversationStore (text-only bounded session turns)
  ├─ GeminiLLMProvider.stream_reply (`client.aio.models.generate_content_stream`)
  ├─ normalize_text_for_speech (cleans Markdown/URLs, preserves SHP/vehicle IDs)
  └─ ElevenLabsStreamingTTSClient -> POST /v1/text-to-speech/{voice_id}/stream?output_format=pcm_16000
        │ 12-byte FVA1 header + 16kHz PCM16 aligned binary WebSocket frames
        ▼
Browser Web Audio Queue (`useStreamingAudio`)
  └─ Sample-accurate AudioBufferSourceNode playback + GainNode + AnalyserNode
```

---

## 2. Backend & Frontend Module Map

### Backend (`backend/app/ai/realtime/`)
- `events.py`: Typed discriminated client/server WebSocket event schemas and `FVA1` 12-byte binary frame packer/unpacker.
- `audio_processor.py`: Validates PCM16 frame lengths and enforces bounded buffers/backpressure.
- `voice_activity.py`: Single-source timing monitor enforcing `30s` max speaking turns, `15s` idle close, `120s` session lifetime, filler filtering, and VAD latency measurement alongside ElevenLabs primary VAD.
- `usage_limiter.py`: Mints/consumes HMAC session tokens and tracks single-process concurrency, rate caps, streamed audio seconds, and daily character limits.
- `elevenlabs_realtime_stt.py`: Async WebSocket bridge to `wss://api.elevenlabs.io/v1/speech-to-text/realtime` using `xi-api-key`.
- `streaming_tts.py`: Progressive HTTP streaming client for `/v1/text-to-speech/{voice_id}/stream` enforcing sample alignment and byte caps.
- `turn_manager.py`: 10-state FSM enforcing single active generation, transcript deduplication, and instant cancellation.
- `conversation_pipeline.py`: Executes interruptible Gemini streaming + speech normalization + TTS streaming.
- `session.py`, `session_manager.py`, `connection_manager.py`: Session lifecycle and clean shutdown teardown.

### Frontend (`src/features/voice-ai/`)
- `public/audio-worklets/pcm-processor.js` & `utils/pcm.ts`
- `services/realtimeVoiceClient.ts` & `types/realtime.types.ts`
- `hooks/useAudioWorklet.ts`, `hooks/useStreamingAudio.ts`, `hooks/useRealtimeVoice.ts`
- `components/RealtimeVoiceConversation.tsx`, `LiveTranscript.tsx`, `ConnectionStatus.tsx`, `InterruptButton.tsx`

---

## 3. Configuration (`backend/.env` & Root `.env`)

- **Default Flag**: `REALTIME_VOICE_ENABLED=false` (kept disabled by default outside authorized dev testing; `/app/voice-ai` surfaces a button to fall back cleanly to turn-based uploads).
- **STT Models**: `REALTIME_STT_MODEL=scribe_v3_live` (also configurable to `scribe_v2_realtime` via env).
- **TTS Models**: `REALTIME_TTS_MODEL=eleven_v3` (keeps English, Tamil, Hindi, Kannada parity; lower-latency `eleven_flash_v2_5` configurable when English/Tamil/Hindi suffice) and `REALTIME_TTS_OUTPUT_FORMAT=pcm_16000`.
- **Safe Limits**: `REALTIME_MAX_CONCURRENT_SESSIONS=1`, `REALTIME_MAX_SESSION_SECONDS=120`, `REALTIME_MAX_TURN_SECONDS=30`, `REALTIME_IDLE_TIMEOUT_SECONDS=15`, `REALTIME_MAX_TURNS=6`, `REALTIME_DAILY_AUDIO_SECONDS_BUDGET=1800`, `REALTIME_DAILY_CHARACTER_BUDGET=4000`.

---

## 4. Fallback, Limitations & Privacy Disclosures

- **Turn-Based Fallback**: Preserved intact at `POST /api/v1/ai/speech/converse` and inside `/app/voice-ai`.
- **Manual Interruption Scope**: Initial version pauses outgoing microphone audio while `assistant_speaking` / `processing` to prevent acoustic echo feedback and requires manual **Interrupt AI** rather than claiming full-duplex barge-in.
- **Process-Local State**: Temporary text conversation history and quota counters live solely in single-process Python memory (reset on restart, not shared across workers).
- **External Data Processing**: Real-time audio chunks stream to ElevenLabs and conversation text streams to Google Gemini; `enable_logging=false` requires ElevenLabs Enterprise plans and is not forced on free-tier keys. Drivers must only use voice interactions when safely parked.
