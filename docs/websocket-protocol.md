# FleetVoice AI — Realtime WebSocket Event Protocol

Endpoint: **`WS /api/v1/ai/voice/realtime`**
Authorization: Mint a short-lived signed token via **`POST /api/v1/ai/voice/realtime/token`** first, then connect with `?token=<hmac_token>&language=en-IN&voice_profile=logistics_assistant`.

---

## 1. Security & Connection Rules

- **Explicit Origin Check**: Both `/token` and WebSocket handshakes verify the HTTP `Origin` header explicitly against `Settings.CORS_ORIGINS`; invalid or missing WebSocket origins close immediately with code `1008`.
- **Short-Lived Single-Use Token**: HMAC-SHA256 tokens expire after `120s` and cannot be replayed once consumed.
- **No Unbounded Payloads**: Control JSON messages > `16 KB` and binary audio frames > `32 KB` (or non-even PCM byte lengths) are rejected deterministically.

---

## 2. Client → Server Frames

### Binary Audio Frames
Raw **16-bit signed little-endian mono PCM @ 16,000 Hz** (~3,200 bytes per 100 ms chunk).

### Control JSON Messages
| `type` | Payload Fields | Purpose |
| :--- | :--- | :--- |
| `session.start` | `language?`, `voice_profile?`, `session_id?` | Initialize / confirm session language & profile |
| `session.configure` | `language?`, `voice_profile?` | Update spoken language or voice between turns |
| `microphone.mute` | `muted: boolean` | Pause server forwarding & flush queued mic frames |
| `turn.commit` | `turn_id?` | Manually finalize active speech utterance immediately |
| `assistant.interrupt` | `turn_id?` | Abort active Gemini/TTS generation and stop playback |
| `session.reset` | *(none)* | Clear temporary conversation text history & counters |
| `session.end` | *(none)* | Terminate WebSocket and release upstream resources cleanly |
| `ping` | `ts?: number` | Client heartbeat probe |

---

## 3. Server → Client Frames

### Control JSON Events
Every event contains `{ type, session_id, seq, timestamp_ms, turn_id? }` and is strictly separate from ElevenLabs raw events.

| `type` | Payload Fields | Purpose |
| :--- | :--- | :--- |
| `session.ready` | `state`, `language`, `voice_profile`, `audio_format`, `tts_output_format`, `stt_model`, `tts_model`, `max_turns`, `max_session_seconds`, `max_turn_seconds`, `silence_threshold_seconds` | Confirms upstream STT connected and server is `listening` |
| `session.state` | `state` (`idle`, `connecting`, `listening`, `user_speaking`, `processing`, `assistant_speaking`, `interrupted`, `reconnecting`, `error`, `ended`), `reason?` | Deterministic FSM transition notice |
| `transcript.partial` | `turn_id`, `text`, `language` | Live interim speech hypothesis while user speaks |
| `transcript.final` | `turn_id`, `text`, `language`, `committed_by` (`vad`/`manual`/`max_turn`), `vad_delay_ms`, `stt_latency_ms` | Finalized utterance sent to Gemini |
| `assistant.text.delta` | `turn_id`, `delta` | Incremental Gemini text fragment |
| `assistant.text.final` | `turn_id`, `text`, `language`, `cancelled`, `llm_first_token_ms`, `llm_total_ms`, `usage` | Complete Gemini turn response |
| `audio.start` | `turn_id`, `audio_stream_id`, `mime_type`, `output_format`, `sample_rate`, `channels`, `voice_profile`, `provider` | Binds subsequent `FVA1` binary frames to `audio_stream_id` |
| `audio.end` | `turn_id`, `audio_stream_id`, `chunk_count`, `byte_count`, `tts_first_byte_ms`, `tts_total_ms`, `cancelled`, `tts_error_code?` | Marks stream completion or degraded text-only completion |
| `assistant.interrupted` | `turn_id`, `reason` | Confirms server stopped generation cleanly |
| `usage.updated` | `turns_used`, `max_turns`, `audio_seconds_used`, `characters_used`, `session_elapsed_seconds` | Live session & budget counters |
| `error` | `code`, `message`, `recoverable`, `turn_id?` | Normalized application error |
| `pong` | `ts` | Heartbeat response |

### Binary Assistant Audio Frames (`FVA1` Protocol)
```text
Bytes  0..3 : "FVA1" (ASCII magic 0x46564131)
Bytes  4..7 : audio_stream_id (uint32 big-endian -> must match active audio.start.audio_stream_id)
Bytes  8..11: chunk_seq (uint32 big-endian monotonic chunk sequence)
Bytes 12..N : raw audio chunk (PCM16 LE aligned on 2-byte samples, or compressed stream chunk)
```
Any binary frame arriving with an obsolete `audio_stream_id` after user interruption is discarded cleanly in `O(1)` by the browser streaming player.
