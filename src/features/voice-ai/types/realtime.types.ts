import type { AgentOperationalMetadata } from './voice.types';

export type RealtimeConversationState =
  | 'idle'
  | 'connecting'
  | 'listening'
  | 'user_speaking'
  | 'processing'
  | 'assistant_speaking'
  | 'interrupted'
  | 'reconnecting'
  | 'error'
  | 'ended';

export interface RealtimeStatusApiResponse {
  enabled: boolean;
  status: 'disabled' | 'not_configured' | 'ready_unverified';
  stt_model: string;
  tts_model: string;
  audio_format: string;
  tts_output_format: string;
  active_sessions: number;
  max_concurrent_sessions: number;
  daily_audio_seconds_used: number;
  daily_audio_seconds_budget: number;
  daily_characters_used: number;
  daily_character_budget: number;
}

export interface RealtimeTokenApiResponse {
  token: string;
  realtime_session_id: string;
  websocket_path: string;
  expires_in_seconds: number;
  stt_model: string;
  tts_model: string;
  audio_format: string;
  tts_output_format: string;
  commit_strategy: 'vad' | 'manual';
  vad_silence_threshold_seconds: number;
  max_session_seconds: number;
  max_turns: number;
}

export interface ServerBaseEvent {
  type: string;
  session_id: string;
  seq: number;
  timestamp_ms: number;
  turn_id?: string;
}

export interface SessionReadyServerEvent extends ServerBaseEvent {
  type: 'session.ready';
  state: RealtimeConversationState;
  language: string;
  language_mode?: 'auto' | 'manual';
  voice_profile: string;
  audio_format: string;
  tts_output_format: string;
  stt_model: string;
  tts_model: string;
  max_turns: number;
  max_session_seconds: number;
  max_turn_seconds: number;
  silence_threshold_seconds: number;
}

export interface SessionStateServerEvent extends ServerBaseEvent {
  type: 'session.state';
  state: RealtimeConversationState;
  reason?: string;
  language?: string;
  language_mode?: 'auto' | 'manual';
  voice_profile?: string;
}

export interface LanguageDetectedServerEvent extends ServerBaseEvent {
  type: 'language.detected';
  detected_language: string | null;
  confidence: 'high' | 'medium' | 'low' | 'uncertain';
  mixed_language_detected: boolean;
  source: string;
  language_probability: number | null;
  is_final: boolean;
}

export interface LanguageChangedServerEvent extends ServerBaseEvent {
  type: 'language.changed';
  previous_language: string;
  preferred_language: string;
  response_language: string;
  language_mode: 'auto' | 'manual';
  source: string;
  preserved_context: boolean;
}

export interface LanguageConfirmationRequiredServerEvent extends ServerBaseEvent {
  type: 'language.confirmation_required';
  detected_language: string | null;
  current_language: string;
  reason: string;
  suggested_languages: string[];
}

export interface LanguageUnsupportedServerEvent extends ServerBaseEvent {
  type: 'language.unsupported';
  requested_language: string;
  active_language: string;
  supported_languages: string[];
  reason: string;
}

export interface TranscriptPartialServerEvent extends ServerBaseEvent {
  type: 'transcript.partial';
  turn_id: string;
  text: string;
  language: string;
}

export interface TranscriptFinalServerEvent extends ServerBaseEvent {
  type: 'transcript.final';
  turn_id: string;
  text: string;
  language: string;
  committed_by: 'vad' | 'manual' | 'max_turn';
  vad_delay_ms: number | null;
  stt_latency_ms: number | null;
}

export interface AssistantTextDeltaServerEvent extends ServerBaseEvent {
  type: 'assistant.text.delta';
  turn_id: string;
  delta: string;
}

export interface AssistantTextFinalServerEvent extends ServerBaseEvent {
  type: 'assistant.text.final';
  turn_id: string;
  text: string;
  language: string;
  cancelled: boolean;
  llm_first_token_ms: number;
  llm_total_ms: number;
  agent?: AgentOperationalMetadata | null;
}

export interface AudioStartServerEvent extends ServerBaseEvent {
  type: 'audio.start';
  turn_id: string;
  audio_stream_id: number;
  mime_type: string;
  output_format: string;
  sample_rate: number;
  channels: number;
  voice_profile: string;
  provider: string;
}

export interface AudioEndServerEvent extends ServerBaseEvent {
  type: 'audio.end';
  turn_id: string;
  audio_stream_id: number;
  chunk_count: number;
  byte_count: number;
  tts_first_byte_ms: number | null;
  tts_total_ms: number;
  cancelled: boolean;
  tts_error_code?: string;
}

export interface AssistantInterruptedServerEvent extends ServerBaseEvent {
  type: 'assistant.interrupted';
  turn_id: string;
  reason: string;
}

export interface UsageUpdatedServerEvent extends ServerBaseEvent {
  type: 'usage.updated';
  turns_used: number;
  max_turns: number;
  audio_seconds_used: number;
  characters_used: number;
  session_elapsed_seconds: number;
}

export interface ErrorServerEvent extends ServerBaseEvent {
  type: 'error';
  code: string;
  message: string;
  recoverable: boolean;
}

export interface PongServerEvent extends ServerBaseEvent {
  type: 'pong';
  ts: number | null;
}

export type ServerRealtimeEvent =
  | SessionReadyServerEvent
  | SessionStateServerEvent
  | LanguageDetectedServerEvent
  | LanguageChangedServerEvent
  | LanguageConfirmationRequiredServerEvent
  | LanguageUnsupportedServerEvent
  | TranscriptPartialServerEvent
  | TranscriptFinalServerEvent
  | AssistantTextDeltaServerEvent
  | AssistantTextFinalServerEvent
  | AudioStartServerEvent
  | AudioEndServerEvent
  | AssistantInterruptedServerEvent
  | UsageUpdatedServerEvent
  | ErrorServerEvent
  | PongServerEvent;

export interface RealtimeTranscriptEntry {
  id: string;
  turnId: string;
  role: 'user' | 'assistant';
  text: string;
  language: string;
  isFinal: boolean;
  interrupted: boolean;
  mixedLanguage?: boolean;
  timestampIso: string;
  ttsErrorCode?: string | null;
}

export interface RealtimeLatencySnapshot {
  wsConnectMs: number | null;
  firstPartialMs: number | null;
  vadDelayMs: number | null;
  finalTranscriptMs: number | null;
  llmFirstTokenMs: number | null;
  llmTotalMs: number | null;
  ttsFirstByteMs: number | null;
  clientTimeToPlaybackMs: number | null;
  totalResponseMs: number | null;
}

export interface RealtimeUsageSnapshot {
  turnsUsed: number;
  maxTurns: number;
  audioSecondsUsed: number;
  charactersUsed: number;
  sessionElapsedSeconds: number;
}
