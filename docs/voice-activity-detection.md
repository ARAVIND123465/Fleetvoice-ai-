# FleetVoice AI — Voice Activity Detection (VAD) & Turn Lifecycle

FleetVoice AI uses **ElevenLabs Realtime VAD (`commit_strategy="vad"`)** as the single primary speech-segmentation engine, preventing conflicting local + remote detectors from double-committing utterances.

---

## 1. Parameters & Logistics Pauses

| Setting | Default | Range | Rationale |
| :--- | :--- | :--- | :--- |
| `REALTIME_COMMIT_STRATEGY` | `vad` | `vad` \| `manual` | Delegates end-of-utterance commitment to ElevenLabs STT VAD |
| `VAD_SILENCE_THRESHOLD_SECONDS` | `1.5` | `0.2` – `3.0` | Gives drivers headroom when reading shipment IDs (`SHP-4812`), plates (`TN 38 AB 1234`), or highway landmarks without premature cutoffs |
| `REALTIME_MAX_TURN_SECONDS` | `30` | `5` – `120` | Forces turn completion at 30s if continuous audio never pauses |
| `REALTIME_IDLE_TIMEOUT_SECONDS` | `15` | `5` – `120` | Ends inactive sessions cleanly so open idle streams do not drain free-tier audio seconds |

---

## 2. State Transitions & Noise Safety

1. **`listening`**: Mic forwards PCM16 chunks continuously (`microphone.mute` stops forwarding and clears queue).
2. **`user_speaking`**: Triggered cleanly once meaningful non-punctuation speech (`partial_transcript`) appears, recording `speech_started_at` and `first_partial_ms`.
3. **Commit & Deduplication**: When `committed_transcript` arrives (via VAD, manual **Finish Speaking Now**, or `max_turn_commit` timeout):
   - Empty whitespace, bracketed noise tags (`[...]`), and punctuation-only utterances (`is_empty_or_non_speech`) are dropped and return state smoothly to `listening`.
   - Overlapping generation calls and adjacent duplicate transcripts (`TurnManager.can_accept_commit`) are ignored so Gemini is never triggered twice for one sentence.
4. **Pause-During-Speech Guard**: While in `processing` or `assistant_speaking`, browser outgoing mic streaming pauses (`worklet.setPaused(true)`) so speaker audio does not loop into VAD/STT as fake user speech.

---

## 3. Manual Interruption

Clicking **Interrupt AI**:
1. Browser immediately cancels all scheduled Web Audio `AudioBufferSourceNode`s and clears queued chunks (`useStreamingAudio.cancelAndClear()`).
2. Browser sends `{ "type": "assistant.interrupt" }` over WebSocket.
3. Backend cancels the running `asyncio.Task` (closing active Gemini async iterator and HTTP streaming TTS connection), blacklists `turn_id` from sending late deltas/audio, records `[interrupted before full audio playback]` in temporary session history so context remains accurate, and returns smoothly to `listening`.
