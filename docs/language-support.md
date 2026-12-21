# FleetVoice AI — Supported Languages & Model Compatibility

FleetVoice AI strictly separates internal BCP-47 application locales from ElevenLabs vendor codes.

---

## 1. Language Code Registry (`LanguageRegistry`)

| Language | Native Name | Application Code | Batch STT (`scribe_v3`) | Realtime STT (`scribe_v3_live`) | TTS (`eleven_v3`) | Script |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| English (India) | English | `en-IN` | `eng` | `en` | `en` | Latin |
| Tamil | தமிழ் | `ta-IN` | `tam` | `ta` | `ta` | Tamil |
| Hindi | हिन्दी | `hi-IN` | `hin` | `hi` | `hi` | Devanagari |
| Kannada | ಕನ್ನಡ | `kn-IN` | `kan` | `kn` | `kn` | Kannada |

- **Auto Detect (`auto`)**: Omitting `language_code` lets ElevenLabs Scribe detect spoken language automatically and report `language_code` + optional `language_probability` (never fabricated when omitted).

---

## 2. ElevenLabs Model Compatibility Matrix

| Model | Kind | EN (`en`) | TA (`ta`) | HI (`hi`) | KN (`kn`) | Code-Switching Parameters |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `scribe_v3` | Batch STT | Yes | Yes | Yes | Yes | Supports `secondary_language_codes` |
| `scribe_v2` | Batch STT | Yes | Yes | Yes | Yes | Omit Scribe-v3-only params |
| `scribe_v3_live` | Realtime STT | Yes | Yes | Yes | Yes | Supports `multilang_mode` & `secondary_languages` |
| `scribe_v2_realtime` | Realtime STT | Yes | Yes | Yes | Yes | **Does NOT support `multilang_mode`** |
| `eleven_v3` | TTS | Yes | Yes | Yes | **Yes** | Verified EN/TA/HI/KN multilingual default |
| `eleven_flash_v2_5` | Fast TTS | Yes | Yes | Yes | **No** | Faster for EN/TA/HI; VoiceRouter redirects KN cleanly |
| `eleven_multilingual_v2` | TTS | Yes | Yes | Yes | **No** | Omits Kannada & `language_code` hint |

---

## 3. Manual Selection, Auto Detection & Code-Switching Rules

1. **Manual Priority**: Manually selecting `English`, `தமிழ்`, `हिन्दी`, or `ಕನ್ನಡ` locks `selection_mode="manual"` so background ambient speech or isolated foreign words do not hijack the session language.
2. **Explicit Switch Commands**: Saying or typing `"Please speak in English."`, `"தமிழில் பேசுங்கள்."`, `"हिंदी में बात कीजिए।"`, or `"ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡಿ."` immediately updates the active session language and continues the **same conversation history**.
3. **Mixed Indian Logistics Speech**:
   - Tamil-English: *"என்னோட truck Salem பக்கத்துல breakdown ஆயிடுச்சு."* -> resolved dominant `ta-IN` + `mixed_language_detected=true`.
   - Hindi-English: *"मेरा shipment अभी तक warehouse से dispatch नहीं हुआ है।"* -> resolved dominant `hi-IN` + `mixed_language_detected=true`.
   - Kannada-English: *"ನನ್ನ truck deliveryಗೆ late ಆಗುತ್ತಿದೆ."* -> resolved dominant `kn-IN` + `mixed_language_detected=true`.
4. **Borrowed Logistics Loanwords**: Single terms (`"truck"`, `"warehouse"`, `"SHP-4812"`, `"late"`) do not flip an established Tamil, Hindi, or Kannada session to English.
5. **Unsupported Languages**: Requests for unconfigured languages (e.g., French, Spanish, Telugu) emit explicit notifications (`language.unsupported` / HTTP `422` in speech-to-chat auto-detect) without silently switching languages.
6. **Kannada Voice Routing**: If fast streaming is set to `eleven_flash_v2_5`, Kannada real-time turns fall back seamlessly to `MULTILINGUAL_TTS_MODEL` (`eleven_v3`) batch synthesis or validated text output when voice credits/credentials are unavailable.
