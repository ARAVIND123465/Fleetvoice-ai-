import type { VoiceLanguageCode } from './voice.types';

export type SelectableLanguageCode = 'auto' | VoiceLanguageCode;

export type LanguageSelectionMode = 'auto' | 'manual';

export type DetectedLanguageConfidence = 'high' | 'medium' | 'low' | 'uncertain';

export interface LanguageOptionDescriptor {
  code: SelectableLanguageCode;
  label: string;
  nativeLabel: string;
}

export const MULTILINGUAL_LANGUAGE_OPTIONS: ReadonlyArray<LanguageOptionDescriptor> = [
  { code: 'auto', label: 'Auto Detect', nativeLabel: 'Auto Detect' },
  { code: 'en-IN', label: 'English', nativeLabel: 'English' },
  { code: 'ta-IN', label: 'Tamil', nativeLabel: 'தமிழ்' },
  { code: 'hi-IN', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { code: 'kn-IN', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ' },
];

export interface LanguageProviderCodes {
  application_code: string;
  stt_code: string;
  realtime_stt_code: string;
  tts_code: string;
}

export interface LanguageCapabilityItem {
  code: string;
  display_name: string;
  native_name: string;
  llm_name: string;
  provider_codes: LanguageProviderCodes;
  supported_stt_models: string[];
  supported_tts_models: string[];
  voice_profiles: string[];
  availability_status:
    'available' | 'ready_unverified' | 'text_only' | 'not_configured' | 'disabled';
  fallback_behavior: string;
  unicode_script: string;
}

export interface LanguagesListApiResponse {
  default_language: string;
  auto_language_detection: boolean;
  code_switching_enabled: boolean;
  language_switch_confirmation: boolean;
  realtime_multilingual_mode: boolean;
  stt_model: string;
  realtime_stt_model: string;
  tts_model: string;
  multilingual_tts_model: string;
  languages: LanguageCapabilityItem[];
}

export interface UpdateSessionLanguageApiResponse {
  session_id: string;
  preferred_language: string;
  language_mode: LanguageSelectionMode;
  supported: boolean;
  voice_available: boolean;
  tts_model: string;
  streaming_supported: boolean;
  limitation_note?: string | null;
}

export interface MultilingualMetadataSnapshot {
  detected_language: string | null;
  preferred_language: string;
  response_language: string;
  language_source: string;
  language_mode: LanguageSelectionMode;
  language_switch_requested: boolean;
  language_confirmation_required: boolean;
  mixed_language_detected: boolean;
  detected_language_probability: number | null;
  preserved_identifiers: string[];
  unsupported_language_requested?: string | null;
  voice_route_model?: string | null;
  voice_limitation_note?: string | null;
}
