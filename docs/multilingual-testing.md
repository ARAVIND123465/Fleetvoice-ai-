# FleetVoice AI — Multilingual Testing Scenarios & Verification Guide

---

## 1. Automated Mocked Verification Coverage

- **Backend Unit & Integration Tests**:
  - `backend/tests/test_language_detection.py` (`5` tests): `LanguageRegistry`, provider code separation, mixed-language examples (EN+TA, EN+HI, EN+KN), Indian logistics glossary (15 terms, 7 cities), critical ID preservation (`SHP-4812`, `INC-1024`, `TN 38 AB 1234`), low-confidence (`0.42 < 0.65`) and single-loanword guards, `scribe_v3_live` `multilang_mode` gating, Kannada `eleven_flash_v2_5` -> `eleven_v3` routing, JSON-wrapper TTS sanitizer.
  - `backend/tests/test_multilingual_conversation.py` (`3` tests): `GET /api/v1/ai/languages`, session-isolated `PATCH /api/v1/ai/sessions/{id}/language` (`404` / `422`), Tamil -> English -> Hindi multi-turn conversation keeping full incident history & IDs, anti-injection & safely-parked rules across languages, WebSocket `language.select` / `language.auto_detect` / `language.unsupported` / `language.confirmation_required` / batch `eleven_v3` Kannada fallback.
- **Frontend UI & Hook Tests**:
  - `src/tests/MultilingualVoice.test.tsx`: Auto Detect + EN/TA/HI/KN rendering, detected + mixed-language badges, Unicode transcript rendering, mid-conversation switching keeping prior messages, `PATCH /sessions/{id}/language` integration, unsupported/text-only capability alerts, WebSocket `language.detected` / `language.confirmation_required` / `language.unsupported`, and session reset cleanup.

---

## 2. Fictional Reference Scenarios Covered

| Scenario | Sample Utterance | Expected Routing & Safety Behavior |
| :--- | :--- | :--- |
| English Shipment Tracking | *"Check status for shipment SHP-4812 near Bengaluru."* | Preserves `SHP-4812` & `Bengaluru`, replies in concise English. |
| Tamil Breakdown | *"வண்டி TN 38 AB 1234 சேலம் அருகே பழுதாகிவிட்டது."* | Replies in Tamil; asks if safely parked off the road FIRST. |
| Hindi Warehouse Delay | *"गोदाम चेन्नई पर गाड़ी तीन घंटे से रुकी है।"* | Replies in Hindi (`hi-IN`); preserves context cleanly. |
| Kannada Driver Check-in | *"ವಾಹನ ಹೊಸೂರು ಟೋಲ್ ದಾಟಿದೆ, SHP-4812 ಸುರಕ್ಷಿತವಾಗಿದೆ."* | Replies in Kannada (`kn-IN`); uses `eleven_v3` for TTS. |
| Tamil-English Mixed | *"என்னோட truck Salem பக்கத்துல breakdown ஆயிடுச்சு."* | Dominant `ta-IN`, `mixed_language_detected=true`, keeps loanwords naturally. |
| Hindi-English Mixed | *"मेरा shipment अभी तक warehouse से dispatch नहीं हुआ है।"* | Dominant `hi-IN`, `mixed_language_detected=true`. |
| Kannada-English Mixed | *"ನನ್ನ truck deliveryಗೆ late ಆಗುತ್ತಿದೆ."* | Dominant `kn-IN`, `mixed_language_detected=true`, routes TTS via `eleven_v3`. |
| Tamil -> English Switch | Turn 1 Tamil breakdown -> Turn 2 *"Please speak in English."* | Retains same `session_id` and Tamil breakdown facts cleanly in English. |
| English -> Hindi Switch | Turn 1 English check -> Turn 2 *"हिंदी में बात कीजिए।"* | Updates session language to `hi-IN` preserving turn history. |
| Low Confidence Detection | `language_probability=0.41` on short filler | Holds confirmed language; prompts user confirmation without flipping. |
| Unsupported Language | Audio/request for French (`fra` / `es-ES`) | Rejects/notifies cleanly (`language.unsupported` / `422`) without silent switch. |
| Incomplete ID Check | *"Check SHP 48 status please"* | Flags `"SHP 48"` as uncertain so assistant confirms full ID cleanly. |

---

## 3. Running Live Provider Tests (Requires Real Keys)

Automated tests in CI run strictly against mocked transports (`httpx.MockTransport`, `FakeWebSocket`, mocked `AudioContext`). When testing manually with real `GEMINI_API_KEY`, `ELEVENLABS_API_KEY`, and `TTS_VOICE_ID` set in `backend/.env`:

1. Keep credit limits low (`TTS_DAILY_CHARACTER_BUDGET=2000`, `REALTIME_MAX_TURNS=6`).
2. Test mixed speech with `REALTIME_MULTILINGUAL_MODE=false` vs `true` only on `scribe_v3_live` and verify real transcription clarity, accent sensitivity, and TTS pronunciation separately.
3. Verify `eleven_v3` credit consumption before extending `REALTIME_DAILY_CHARACTER_BUDGET`.
