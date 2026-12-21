# Public Demo Testing & Manual Verification Guide

## Automated Test Suites (Mocked Providers)

Run backend tests (covering disabled flag, origin validation, prompt safety rules, HMAC token isolation, IP/turn/daily budget caps, turn-based fallback, and WebSocket cleanup):

```bash
cd backend
.venv/bin/ruff format --check .
.venv/bin/ruff check .
.venv/bin/pytest -v tests/test_public_demo.py
```

Run frontend formatting, linting, build, and Vitest tests (covering `Let's Talk` modal opening without page-load mic requests, realtime WS + mute/interrupt/End Call lifecycle, permission denial -> text fallback, language switch, turn-based fallback, expiration `410`, disabled status, and mobile responsiveness):

```bash
npm run format:check
npm run lint
npm run build
npm test -- src/tests/PublicVoiceDemo.test.tsx
```

## Local Live Manual Checklist (Requires Own Keys)

Live Gemini and ElevenLabs audio calls require setting real credentials in `backend/.env` and enabling the demo flags (`PUBLIC_VOICE_DEMO_ENABLED=true`, `VITE_ENABLE_PUBLIC_VOICE_DEMO=true` if testing production build):

1. Start backend (`uvicorn app.main:app --reload`) and frontend (`npm run dev`).
2. Confirm `GET /api/v1/demo/status` returns `enabled: true` and confirm `navigator.mediaDevices.getUserMedia` is NOT prompted on landing load.
3. Click **Let's Talk** on the landing page, test a mic-granted voice turn in English and Tamil/Hindi/Kannada, test **Mute**, **Interrupt AI**, **End Call**, and test denying mic access to verify Text Fallback.
4. Without valid `GEMINI_API_KEY` and `ELEVENLABS_API_KEY`, live end-to-end provider verification cannot run against upstream servers.
