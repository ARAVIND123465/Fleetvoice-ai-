import type { MultilingualMetadataSnapshot } from './language.types';

export type VoiceLanguageCode = 'en-IN' | 'ta-IN' | 'hi-IN' | 'kn-IN';

export type VoiceSelectableLanguage = 'auto' | VoiceLanguageCode;

export type GeminiChatLanguage = 'English' | 'Tamil' | 'Hindi' | 'Kannada';

export type VoiceConversationState =
  | 'idle'
  | 'requesting_permission'
  | 'ready'
  | 'recording'
  | 'uploading'
  | 'processing'
  | 'speaking'
  | 'error'
  | 'ended';

export type MicrophonePermissionState =
  | 'prompt'
  | 'granted'
  | 'denied'
  | 'unavailable'
  | 'in_use'
  | 'disconnected'
  | 'unsupported'
  | 'insecure_context';

export type AudioPlaybackState =
  'idle' | 'loading' | 'playing' | 'paused' | 'blocked' | 'ended' | 'error';

export type VoiceErrorStage =
  'permission' | 'recorder' | 'network' | 'backend' | 'playback' | 'session';

export interface VoiceErrorInfo {
  code: string;
  message: string;
  recoverable: boolean;
  stage: VoiceErrorStage;
}

export interface SupportedRecordingFormat {
  mimeType: string;
  normalizedMime: string;
  extension: string;
  label: string;
}

export interface VoiceProfileInfo {
  profile_id: string;
  display_name: string;
  description: string;
  supported_languages: string[];
  availability: string;
}

export interface VoicesListApiResponse {
  provider: string;
  model: string;
  voices: VoiceProfileInfo[];
}

export interface BackendProviderStatus {
  provider: string;
  model: string;
  configured: boolean;
  connectivity_verified: boolean;
  status: string;
  supported_formats?: string[];
  max_duration_seconds?: number;
  output_format?: string;
  voice_configured?: boolean;
}

export interface BackendHealthStatus {
  status: string;
  service: string;
  version: string;
  environment: string;
  llm_provider: BackendProviderStatus;
  stt_provider: BackendProviderStatus;
  tts_provider: BackendProviderStatus;
}

export interface VoicePipelineLatencies {
  audio_validation_ms: number;
  stt_ms: number;
  llm_ms: number;
  text_normalization_ms: number;
  tts_ms: number;
  total_ms: number;
}

export interface AgentProposedActionSummary {
  action_id: string;
  action_type: string;
  description: string;
  required_permission: string;
  requires_approval: boolean;
  status: 'proposed' | 'awaiting_approval' | 'blocked';
}

export interface AgentOperationalMetadata {
  run_id: string;
  intent: string;
  workflow: string;
  workflow_status: string;
  missing_information: string[];
  sanitized_proposed_actions: AgentProposedActionSummary[];
  approval_required: boolean;
  approval_status: string;
  safety_status: string;
}

export interface VoiceConverseApiResponse {
  session_id: string;
  transcript: string;
  response: string;
  language: string;
  audio_available: boolean;
  audio_base64: string | null;
  audio_mime_type: string | null;
  tts_error_code: string | null;
  stt_provider: string;
  llm_provider: string;
  tts_provider: string | null;
  voice_profile: string | null;
  latency_ms: number;
  latencies: VoicePipelineLatencies;
  request_id: string;
  duration_seconds: number | null;
  language_probability: number | null;
  multilingual?: MultilingualMetadataSnapshot | null;
  agent?: AgentOperationalMetadata | null;
  disclaimer: string;
}

export interface TextChatApiResponse {
  session_id: string;
  response: string;
  language: GeminiChatLanguage;
  model: string;
  latency_ms: number;
  multilingual?: MultilingualMetadataSnapshot | null;
  disclaimer: string;
}

export interface VoiceTranscriptEntry {
  id: string;
  role: 'user' | 'assistant' | 'system_error';
  text: string;
  timestampIso: string;
  language: string;
  mixedLanguage?: boolean;
  detectedProbability?: number | null;
  audioAvailable: boolean;
  audioBase64: string | null;
  audioMimeType: string | null;
  ttsErrorCode: string | null;
  requestId: string | null;
  latencyMs: number | null;
}

export interface VoiceLanguageOption {
  code: VoiceLanguageCode;
  geminiLanguage: GeminiChatLanguage;
  label: string;
  nativeLabel: string;
}

export const VOICE_LANGUAGE_OPTIONS: ReadonlyArray<VoiceLanguageOption> = [
  { code: 'en-IN', geminiLanguage: 'English', label: 'English', nativeLabel: 'English (en-IN)' },
  { code: 'ta-IN', geminiLanguage: 'Tamil', label: 'Tamil', nativeLabel: 'தமிழ் (ta-IN)' },
  { code: 'hi-IN', geminiLanguage: 'Hindi', label: 'Hindi', nativeLabel: 'हिन्दी (hi-IN)' },
  { code: 'kn-IN', geminiLanguage: 'Kannada', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ (kn-IN)' },
];
