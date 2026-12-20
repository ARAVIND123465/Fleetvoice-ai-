# FleetVoice AI — Browser Microphone & Audio Playback Integration

FleetVoice AI integrates browser-based microphone recording (`MediaDevices` + `MediaRecorder`), real-time Web Audio `AnalyserNode` level visualization, FastAPI multipart voice turn submission (`POST /api/v1/ai/speech/converse`), and managed audio playback directly inside an internal development-gated workspace route (`/app/voice-ai`).

---

## 1. Frontend Architecture (`src/features/voice-ai/`)

| File | Responsibility |
| :--- | :--- |
| `types/voice.types.ts` | Strict TypeScript contracts aligned with FastAPI responses (`VoiceConverseApiResponse`, states, errors, voice profiles) |
| `utils/audio.ts` | Browser MIME format selector (`WebM`/`OGG`/`M4A`/`WAV`), blob size/duration guards, bounded Base64-to-`Blob` URL decoder |
| `services/voiceApi.ts` | Typed `fetch` client (`VITE_API_BASE_URL`) supporting timeouts, `AbortController`, partial-failure detail extraction, and zero API key exposure |
| `hooks/useMicrophone.ts` | Explicit permission acquisition, HTTPS/localhost check, mute control, `AudioContext`/`AnalyserNode` management, track disconnect detection & cleanup |
| `hooks/useAudioRecorder.ts` | `MediaRecorder` lifecycle, `30s` auto-stop timer, cancellation, empty/oversized recording checks |
| `hooks/useAudioPlayback.ts` | `HTMLAudioElement` playback, pause/resume/replay/stop, volume control, autoplay block (`NotAllowedError`) detection, strict `URL.revokeObjectURL` cleanup |
| `hooks/useVoiceConversation.ts` | Explicit 9-state conversation machine, single active request guard, temporary session tracking, text fallback, and TTS-only retry |
| `components/*` | `VoiceConversation`, `VoiceControls`, `MicrophoneButton`, `AudioVisualizer`, `LanguageSelector`, `ConversationTranscript`, `VoiceStatus`, `VoiceError` |
| `pages/app/voice-ai/LiveVoiceLabPage.tsx` | Internal route `/app/voice-ai` gated behind `FRONTEND_ENV.liveVoiceLabEnabled` (`import.meta.env.DEV \|\| VITE_ENABLE_LIVE_VOICE_LAB === 'true'`) |

---

## 2. Frontend API Configuration

Configure `.env` in repository root:
```env
VITE_API_BASE_URL=http://localhost:8000
VITE_ENABLE_LIVE_VOICE_LAB=true
```

Ensure backend CORS (`CORS_ORIGINS` in `backend/.env`) allows the local Vite origin (`http://localhost:5173` / `http://127.0.0.1:5173`). Never place `GEMINI_API_KEY` or `ELEVENLABS_API_KEY` inside `VITE_*` variables.

---

## 3. Microphone Permissions & Browser Formats

- **Explicit Activation Required**: `navigator.mediaDevices.getUserMedia` is never called on page load. Users must accept the safety notice (`safely parked`) and click **Start Conversation**.
- **HTTPS or Localhost Requirement**: Non-localhost HTTP origins return `INSECURE_CONTEXT` with a clear explanation.
- **Format Selection (`selectSupportedRecordingFormat`)**: Tests `MediaRecorder.isTypeSupported(...)` across:
  1. `audio/webm;codecs=opus` / `audio/webm` (Chrome, Edge, Firefox)
  2. `audio/ogg;codecs=opus` (Firefox fallback)
  3. `audio/mp4;codecs=mp4a.40.2` / `audio/mp4` (Safari `.m4a` AAC)
  4. `audio/wav`
- If a browser lacks any compatible recording format, **Text Fallback** (`POST /api/v1/ai/chat`) remains available cleanly.

---

## 4. Conversation State Machine

Valid states: `idle` → `requesting_permission` → `ready` → `recording` → `uploading` → `processing` → `speaking` → (`ready` | `error` | `ended`).

- Duplicate recording starts and concurrent HTTP requests are blocked.
- Recording controls stay disabled while AI audio is actively speaking (`speaking`) to prevent acoustic feedback loops.
- While awaiting backend responses, UI shows a general `Processing Turn…` state rather than inventing unmeasured intermediate provider progress bars.

---

## 5. Audio Playback, Object URL Cleanup & Partial Failures

- Decodes returned `audio_base64` within bounded memory (`<= 7 MB` decoded) into an object URL and revokes old object URLs cleanly on new audio loads, completion (`onended`), stop, and unmount.
- If a browser blocks autoplay (`NotAllowedError`), state transitions safely so a manual **Play AI Response** control appears cleanly.
- **Partial Failures**:
  - If Gemini fails after STT succeeds and the backend returns `error.details[0].transcript`, that user transcript is shown without inventing AI text.
  - If TTS fails (`audio_available === false`), the actual Gemini reply is displayed alongside **Retry Audio**, calling `POST /api/v1/ai/speech/synthesize` directly without regenerating the Gemini turn.

---

## 6. Manual End-to-End Verification Steps

1. Start FastAPI backend with valid `GEMINI_API_KEY`, `ELEVENLABS_API_KEY`, and `TTS_VOICE_ID` inside `backend/.env`:
   ```bash
   cd backend && source .venv/bin/activate
   uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
   ```
2. Start Vite dev server at repository root:
   ```bash
   npm run dev
   ```
3. Sign in to the app workspace and visit **`http://localhost:5173/app/voice-ai`** (or follow **Live Voice Lab** from `/app/voice-agents/:agentId/test`).
4. Check backend health badges, confirm safety consent, click **Start Conversation**, grant microphone permission, record a short logistics prompt, and test playback/replay/reset/end controls.

---

## 7. Known Limitations

- Turn-based recorded audio uploads (`<= 30s` / `<= 10 MB`) with Base64 audio responses (~33% transport overhead); no continuous WebRTC/WebSocket listening or VAD yet (planned for AI Task 05).
- Temporary session memory lives in client React state + backend process memory (reset on page reload/server restart; nothing stored in `localStorage` or SQL databases).
- Automated Vitest tests mock browser media (`getUserMedia`, `MediaRecorder`, `Audio`, `URL.createObjectURL`) and backend HTTP responses; live Chrome/Safari/Firefox/Edge testing requires a physical microphone and active ElevenLabs/Gemini credentials.
