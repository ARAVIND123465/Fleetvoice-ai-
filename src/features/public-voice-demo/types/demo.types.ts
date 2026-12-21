import type {
  LanguageSelectionMode,
  MultilingualMetadataSnapshot,
  SelectableLanguageCode,
} from '@/features/voice-ai/types/language.types';
import type { VoiceErrorInfo, VoiceLanguageCode } from '@/features/voice-ai/types/voice.types';

/** All 12 lifecycle states required for the public Let's Talk Voice AI demonstration. */
export type PublicDemoLifecycleState =
  | 'idle'
  | 'requesting_permission'
  | 'connecting'
  | 'listening'
  | 'user_speaking'
  | 'processing'
  | 'ai_speaking'
  | 'interrupted'
  | 'reconnecting'
  | 'error'
  | 'session_expired'
  | 'ended';

export type PublicDemoTransportMode = 'realtime' | 'turn_based' | 'text';

export interface DemoScenarioOption {
  readonly id: string;
  readonly label: string;
  readonly category: string;
  readonly samplePrompt: string;
}

export const PUBLIC_DEMO_SCENARIOS: ReadonlyArray<DemoScenarioOption> = [
  {
    id: 'breakdown-salem',
    label: 'Breakdown near Salem',
    category: 'Breakdown Assistance',
    samplePrompt: 'My truck KA-01-FV-4821 stopped with an engine issue near Salem highway toll.',
  },
  {
    id: 'delay-coimbatore',
    label: 'Delay near Coimbatore',
    category: 'Delivery Delay',
    samplePrompt:
      'I am stuck in traffic near Coimbatore and shipment SHP-4812 will be 45 minutes late.',
  },
  {
    id: 'warehouse-waiting',
    label: 'Warehouse waiting time',
    category: 'Depot Coordination',
    samplePrompt: 'How long is the unloading bay queue at the Chennai depot right now?',
  },
  {
    id: 'customer-eta',
    label: 'Customer ETA update',
    category: 'Shipment ETA',
    samplePrompt: 'What is the latest simulated delivery window for Bengaluru shipment SHP-7190?',
  },
  {
    id: 'multilingual-driver',
    label: 'Mixed Tamil / Hindi driver check-in',
    category: 'Multilingual Check-in',
    samplePrompt: 'Vanakkam, driver Ramesh here — Hosur checkpost cross panniten, depot ETA enna?',
  },
];

export interface DemoStatusApiResponse {
  enabled: boolean;
  status: 'disabled' | 'not_configured' | 'ready_unverified';
  llm_configured: boolean;
  stt_configured: boolean;
  tts_configured: boolean;
  realtime_available: boolean;
  turn_based_available: boolean;
  text_fallback_available: boolean;
  stt_model: string;
  realtime_stt_model: string;
  tts_model: string;
  audio_format: string;
  max_session_seconds: number;
  max_turns: number;
  max_turn_seconds: number;
  idle_timeout_seconds: number;
  active_sessions: number;
  max_concurrent_sessions: number;
  daily_sessions_used: number;
  daily_session_limit: number;
  supported_languages: string[];
}

export interface CreateDemoSessionApiResponse {
  session_id: string;
  demo_token: string;
  token_expires_in_seconds: number;
  created_at_epoch: number;
  expires_at_epoch: number;
  max_session_seconds: number;
  max_turns: number;
  max_turn_seconds: number;
  idle_timeout_seconds: number;
  language_preference: string;
  language_mode: LanguageSelectionMode;
  voice_profile: string;
  realtime_available: boolean;
  turn_based_available: boolean;
  text_fallback_available: boolean;
  websocket_path: string;
  disclaimer: string;
}

export interface DemoSessionDetailsApiResponse {
  session_id: string;
  created_at_epoch: number;
  expires_at_epoch: number;
  remaining_seconds: number;
  language_preference: string;
  language_mode: LanguageSelectionMode;
  voice_profile: string;
  turn_count: number;
  max_turns: number;
  audio_seconds_used: number;
  llm_prompt_tokens: number;
  llm_candidates_tokens: number;
  tts_characters_used: number;
  connection_state: string;
  transport_mode: PublicDemoTransportMode;
  expired: boolean;
}

export interface UpdateDemoLanguageApiResponse {
  session_id: string;
  preferred_language: string;
  mode: LanguageSelectionMode;
  voice_profile: string;
  supported: boolean;
  message: string;
}

export interface DemoTextTurnApiResponse {
  session_id: string;
  response: string;
  language: string;
  model: string;
  latency_ms: number;
  turn_count: number;
  max_turns: number;
  remaining_seconds: number;
  multilingual: MultilingualMetadataSnapshot | null;
  disclaimer: string;
}

export interface DemoVoiceTurnApiResponse {
  session_id: string;
  transcript: string;
  response: string;
  language: string;
  audio_available: boolean;
  audio_base64: string | null;
  audio_mime_type: string | null;
  tts_error_code: string | null;
  turn_count: number;
  max_turns: number;
  remaining_seconds: number;
  latency_ms: number;
  latencies: {
    stt_ms: number;
    llm_ms: number;
    tts_ms: number;
    total_ms: number;
  };
  request_id: string;
  multilingual: MultilingualMetadataSnapshot | null;
  disclaimer: string;
}

export interface DeleteDemoSessionApiResponse {
  session_id: string;
  closed: boolean;
  message: string;
}

export interface DemoTranscriptMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestampIso: string;
  language: string;
  mixedLanguage?: boolean;
  interrupted?: boolean;
  audioAvailable?: boolean;
  audioBase64?: string | null;
  audioMimeType?: string | null;
  ttsErrorCode?: string | null;
  latencyMs?: number | null;
}

export interface PublicDemoLanguageUiState {
  selectedLanguage: SelectableLanguageCode;
  selectionMode: LanguageSelectionMode;
  activeResponseLanguage: VoiceLanguageCode;
  detectedLanguage: string | null;
  detectedProbability: number | null;
  mixedLanguageDetected: boolean;
  confirmationRequired: boolean;
  unsupportedNotice: string | null;
}

export type PublicDemoErrorInfo = VoiceErrorInfo;
