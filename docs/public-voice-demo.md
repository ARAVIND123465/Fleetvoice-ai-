# Public Let's Talk Voice AI Demo — Architecture

This document describes the public **Let's Talk** interactive Voice AI demonstration introduced in **AI Task 07**.

## Overview

Website visitors can open the public voice demonstration dialog from landing page and `/demo` triggers (**Let's Talk** / **Let's Talk Live**) without creating an account. All public demo endpoints are strictly isolated from authenticated `/api/v1/ai/*` and `/app/*` tenant routes.

## Component Flow

1. **Lazy Frontend Trigger**:
   - `PublicLayout` wraps public routes in `PublicVoiceDemoProvider` (`src/components/common/PublicVoiceDemoContext.tsx`).
   - `VoiceDemoDialog` (`src/features/public-voice-demo/`) is lazy-loaded only after the visitor explicitly clicks **Let's Talk**.
   - Zero microphone API calls occur on initial page load.
2. **Backend Public Demo API (`backend/app/api/v1/endpoints/demo.py`)**:
   - `GET /api/v1/demo/status` — sanitized feature flag and capability status (never alters `/api/v1/health`).
   - `POST /api/v1/demo/sessions` — issues a short-lived HMAC demo token (`X-Demo-Token`) and server-generated `demo_*` session ID.
   - `PATCH /api/v1/demo/sessions/{session_id}/language` — switches `Auto Detect`, `English`, `Tamil`, `Hindi`, or `Kannada` mid-conversation while retaining turn history.
   - `WS /api/v1/demo/voice` — bidirectional streaming audio (`pcm_16000` -> `FVA1` audio frames) reusing `RealtimeSession` with demo caps (`DEMO_MAX_SESSION_SECONDS`, `DEMO_MAX_TURNS`) and `build_public_demo_system_prompt`.
   - `POST /api/v1/demo/sessions/{session_id}/voice-turn` — turn-based audio -> STT -> Gemini -> TTS fallback when WebSocket streaming or `AudioWorklet` is unavailable.
   - `POST /api/v1/demo/sessions/{session_id}/text-turn` — text conversation fallback when microphone access is denied or impractical.
   - `DELETE /api/v1/demo/sessions/{session_id}` — revokes token, clears in-memory session turns, and releases the concurrency slot.

## Preserved Assets

- All Tailwind design tokens (`#EEF2F6` Frost White, `#ADC7E9` Powder Blue, `#0B1426` Polar Night, `#FF7A59` Coral Glow), Fraunces/Inter typography, Hero 3D visuals, Navigation, and `/app/*` modules remain unchanged.
