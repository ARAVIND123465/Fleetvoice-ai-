# FleetVoice AI — Real-Time Browser & Backend Audio Processing

---

## 1. Browser Capture & True Resampling (`AudioWorklet`)

Browser `AudioContext` hardware typically runs at **44,100 Hz** or **48,000 Hz** `Float32`.
`public/audio-worklets/pcm-processor.js` processes incoming microphone frames off the main UI thread:

1. **Mono Downmix**: Averages multi-channel inputs to single mono signal cleanly.
2. **Continuous Linear Resampling**: Uses continuous phase step `sampleRate / 16000` (maintaining cross-block fractional phase & boundary sample state) rather than altering sample-rate metadata alone.
3. **Clipping Protection & PCM16 Encoding**: Clamps samples strictly to `[-1.0, 1.0]`, maps linearly to 16-bit signed integers (`-32768..32767`), packs little-endian `Int16Array` chunks of `100 ms` (`1,600` samples = `3,200` bytes), and transfers ownership back to the main thread.
4. **Hardware Filters**: Requests `echoCancellation: true`, `noiseSuppression: true`, and `autoGainControl: true` cleanly via `getUserMedia`.
5. **Fallback**: Browsers missing `AudioWorkletNode` fall back seamlessly via `ScriptProcessorNode` calling `resampleFloat32ToMono` + `float32ToPcm16Bytes` in `utils/pcm.ts`.

---

## 2. Backend Ingress & Buffering (`RealtimeAudioProcessor`)

- Rejects empty frames, frames > `32 KB`, and odd-byte payloads (`len % 2 != 0`).
- Tracks duration per chunk (`bytes / (16000 * 1 * 2)`) directly against `REALTIME_DAILY_AUDIO_SECONDS_BUDGET` (including silence transmitted upstream).
- Enforces bounded `asyncio.Queue(maxsize=48)` and `REALTIME_MAX_BUFFER_BYTES` (`512 KB`); sustained consumer lag raises `AUDIO_BACKPRESSURE` rather than leaking unbounded memory.

---

## 3. Output Audio Streaming (`pcm_16000` & Compressed Fallback)

- **Default Output Format (`pcm_16000`)**: ElevenLabs `/v1/text-to-speech/{voice_id}/stream?output_format=pcm_16000` streams raw 16kHz 16-bit signed LE PCM. `ElevenLabsStreamingTTSClient` aligns chunk boundaries on even 2-byte samples and prefixes every WebSocket binary frame with `FVA1`. On the browser, `useStreamingAudio` schedules chunks back-to-back onto `AudioBufferSourceNode` immediately as bytes arrive (`nextPlayTime = Math.max(ctx.currentTime + 0.01, nextPlayTime)`).
- **Compressed Format Option (`mp3_44100_128`)**: Arbitrary network chunks of compressed MP3 cannot safely be decoded independently. When a compressed `output_format` is configured, `useStreamingAudio` accumulates bounded chunks until `audio.end` arrives and plays the complete valid audio container via `Blob` URL (`revoked` after playback).

---

## 4. Latency & Browser Compatibility

- Server (`VADTurnMetrics`, Gemini `llm_first_token_ms`, TTS `tts_first_byte_ms`) and browser (`wsConnectMs`, `clientTimeToPlaybackMs`, `totalResponseMs`) timestamps use monotonic clocks (`time.monotonic()` / `time.perf_counter()` and `performance.now()`). No unmeasured latency guarantees are claimed.
- Designed for modern Chrome, Safari, Edge, and Firefox over HTTPS or `localhost`. Automated tests run against mocked `AudioContext`/`WebSocket`/`MediaDevices` APIs; live end-to-end verification across physical browsers requires real mic hardware and active backend credentials.
