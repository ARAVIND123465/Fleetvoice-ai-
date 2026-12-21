# FleetVoice AI — Multilingual Voice & Language Architecture

FleetVoice AI supports **English, Tamil, Hindi, Kannada, and mixed-language Indian logistics conversations** across text chat (`/api/v1/ai/chat`), batch speech (`/api/v1/ai/speech/*`), and real-time WebSocket voice streaming (`WS /api/v1/ai/voice/realtime`) using ElevenLabs Scribe, Google Gemini, and ElevenLabs Text-to-Speech.

---

## 1. Layered Backend Architecture (`backend/app/ai/language/`)

```text
User Speech / Text
  │
  ▼
ElevenLabs STT (`scribe_v3` / `scribe_v3_live`)
  ├─ Emits transcript + optional `language_code` + optional `language_probability`
  └─ `LanguageDetector` (`detector.py`) + `analyze_code_switching` (`code_switching.py`)
        ├─ Explicit switch command match ("Please speak in English", "தமிழில் பேசுங்கள்", ...)
        ├─ Unsupported language guard (no silent fallback to an unrelated language)
        ├─ Uncertainty & single-loanword guard (< 0.65 probability holds preference)
        └─ Zero extra LLM calls strictly for language classification
              │
              ▼
`ConversationLanguageContextManager` (`context_manager.py`)
  ├─ Preserves `InMemoryConversationStore` message history when language changes
  ├─ Honors Manual selection over automatic detection
  └─ Tracks bounded `recent_language_changes` + `last_confirmed_language`
              │
              ▼
`build_multilingual_logistics_prompt` + Gemini (`gemini_provider.py`)
  └─ Injects `logistics_glossary.py` (15 domain concepts, 7 cities, ID preservation)
              │
              ▼
`sanitize_spoken_reply_text` (`response_validator.py`) + `normalize_text_for_speech`
  └─ Strips JSON/markup leakage; preserves SHP-4812 / INC-1024 / TN 38 AB 1234 verbatim
              │
              ▼
`VoiceRoutingService` (`voice_router.py`) -> ElevenLabs TTS
  ├─ Routes Kannada (`kn-IN`) via `eleven_v3` (`MULTILINGUAL_TTS_MODEL`) when faster models omit it
  ├─ Falls back cleanly to batch TTS (`eleven_v3`) if streaming model lacks the language
  └─ Returns validated Gemini text cleanly when voice synthesis/credits are unavailable
```

---

## 2. Environment Configuration (`backend/.env`)

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `DEFAULT_LANGUAGE` | `en-IN` | Default application BCP-47 fallback locale |
| `SUPPORTED_LANGUAGES` | `en-IN,ta-IN,hi-IN,kn-IN` | Enabled locales registered in `LanguageRegistry` |
| `AUTO_LANGUAGE_DETECTION` | `true` | Enables ElevenLabs metadata + script language detection |
| `CODE_SWITCHING_ENABLED` | `true` | Enables mixed-language preservation and Scribe v3 hints |
| `LANGUAGE_SWITCH_CONFIRMATION` | `true` | Emits confirmation prompt instead of flipping on low confidence |
| `REALTIME_MULTILINGUAL_MODE` | `false` | Enables Scribe v3 Live `multilang_mode=true` when true |
| `MULTILINGUAL_TTS_MODEL` | `eleven_v3` | Multilingual fallback model verified for EN/TA/HI/KN |

---

## 3. REST & WebSocket Language Controls

- **`GET /api/v1/ai/languages`** — returns `LanguageRegistry` entries with separated application codes, vendor codes, model lists, and current readiness status without leaking secrets.
- **`PATCH /api/v1/ai/sessions/{session_id}/language`** — updates `preferred_language` and `selection_mode` (`auto` / `manual`) for an existing active in-memory session (rejects unknown/arbitrary session IDs with HTTP `404`).
- **WebSocket Control & Server Events**:
  - Client -> Server: `language.select`, `language.auto_detect` (plus `session.configure`).
  - Server -> Client: `language.detected`, `language.changed`, `language.confirmation_required`, `language.unsupported`.
  - When upstream STT parameters change between active turns (`listening`), `RealtimeSession` closes and reconnects the upstream STT socket cleanly without replaying committed turns or clearing conversation memory.

---

## 4. Scope & Limitations

- **Process-Local Temporary State:** Both `InMemoryConversationStore` and `ConversationLanguageContextManager` reside in local single-process Python memory with TTL + LRU eviction and are **lost on server restart**.
- **No Unverified Accuracy Claims:** `language_probability` is surfaced only when supplied by ElevenLabs and represents vendor language-ID confidence, **not** transcript word accuracy.
- **Safety Invariant:** Logistics anti-injection rules and breakdown safety guidance ("confirm safely parked off the highway") apply identically in English, Tamil, Hindi, Kannada, and mixed utterances.
