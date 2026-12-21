import { useCallback, useEffect, useRef, useState } from 'react';
import { FRONTEND_ENV } from '@/config/env';
import {
  fetchSessionMemoryStats,
  resetSessionMemory,
  type SessionMemoryStatsSnapshot,
} from '../services/memoryApi';
import {
  converseWithVoiceBackend,
  fetchVoiceBackendHealth,
  fetchVoiceProfiles,
  resetVoiceSession,
  sendTextChatTurn,
  synthesizeSpeechAudio,
  VoiceApiError,
} from '../services/voiceApi';
import type {
  LanguageSelectionMode,
  LanguagesListApiResponse,
  SelectableLanguageCode,
} from '../types/language.types';
import type {
  AgentOperationalMetadata,
  BackendHealthStatus,
  VoiceConversationState,
  VoiceErrorInfo,
  VoiceLanguageCode,
  VoicePipelineLatencies,
  VoiceProfileInfo,
  VoiceTranscriptEntry,
} from '../types/voice.types';
import {
  buildAudioFilename,
  normalizeToSelectableLanguage,
  toGeminiLanguageLabel,
} from '../utils/audio';
import { type RecordedAudioPayload, useAudioRecorder } from './useAudioRecorder';
import { useAudioPlayback } from './useAudioPlayback';
import { useConversationLanguage } from './useConversationLanguage';
import { useMicrophone } from './useMicrophone';

const MAX_TRANSCRIPT_ENTRIES = 40;

function appendBoundedTranscript(
  prev: ReadonlyArray<VoiceTranscriptEntry>,
  entry: VoiceTranscriptEntry,
): VoiceTranscriptEntry[] {
  const next = [...prev, entry];
  return next.length > MAX_TRANSCRIPT_ENTRIES
    ? next.slice(next.length - MAX_TRANSCRIPT_ENTRIES)
    : next;
}

export interface UseVoiceConversationReturn {
  conversationState: VoiceConversationState;
  language: SelectableLanguageCode;
  selectionMode: LanguageSelectionMode;
  activeResponseLanguage: VoiceLanguageCode;
  detectedLanguage: string | null;
  detectedProbability: number | null;
  mixedLanguageDetected: boolean;
  confirmationRequired: boolean;
  unsupportedNotice: string | null;
  languageCatalog: LanguagesListApiResponse | null;
  voiceProfile: string;
  availableVoices: ReadonlyArray<VoiceProfileInfo>;
  backendHealth: BackendHealthStatus | null;
  sessionId: string | null;
  turnCount: number;
  maxTurns: number;
  messages: ReadonlyArray<VoiceTranscriptEntry>;
  lastLatencies: VoicePipelineLatencies | null;
  agentStatus: AgentOperationalMetadata | null;
  memoryStats: SessionMemoryStatsSnapshot | null;
  error: VoiceErrorInfo | null;
  mic: ReturnType<typeof useMicrophone>;
  recorder: ReturnType<typeof useAudioRecorder>;
  playback: ReturnType<typeof useAudioPlayback>;
  setLanguage: (lang: SelectableLanguageCode) => void;
  confirmDetectedLanguage: (lang: VoiceLanguageCode) => void;
  setVoiceProfile: (profileId: string) => void;
  refreshBackendStatus: () => Promise<void>;
  startConversation: () => Promise<void>;
  startRecordingTurn: () => void;
  stopRecordingAndSubmit: () => Promise<void>;
  cancelRecordingTurn: () => void;
  cancelPendingRequest: () => void;
  sendTextMessage: (text: string) => Promise<void>;
  retryAudioForMessage: (messageId: string) => Promise<void>;
  playMessageAudio: (entry: VoiceTranscriptEntry) => Promise<void>;
  refreshMemoryStats: () => Promise<void>;
  resetConversation: () => Promise<void>;
  endConversation: () => Promise<void>;
  clearError: () => void;
}

export function useVoiceConversation(options?: {
  apiBaseUrl?: string;
  maxTurns?: number;
}): UseVoiceConversationReturn {
  const apiBaseUrl = options?.apiBaseUrl;
  const maxTurns = options?.maxTurns ?? FRONTEND_ENV.voiceMaxTurns;

  const [conversationState, setConversationState] = useState<VoiceConversationState>('idle');
  const [voiceProfile, setVoiceProfile] = useState<string>('logistics_assistant');
  const [availableVoices, setAvailableVoices] = useState<VoiceProfileInfo[]>([]);
  const [backendHealth, setBackendHealth] = useState<BackendHealthStatus | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [turnCount, setTurnCount] = useState<number>(0);
  const [messages, setMessages] = useState<VoiceTranscriptEntry[]>([]);
  const [lastLatencies, setLastLatencies] = useState<VoicePipelineLatencies | null>(null);
  const [agentStatus, setAgentStatus] = useState<AgentOperationalMetadata | null>(null);
  const [memoryStats, setMemoryStats] = useState<SessionMemoryStatsSnapshot | null>(null);
  const [error, setError] = useState<VoiceErrorInfo | null>(null);

  const langState = useConversationLanguage({
    apiBaseUrl,
    initialLanguage: 'en-IN',
    autoLoadCatalog: false,
  });
  const {
    selectedLanguage: language,
    selectionMode,
    refreshLanguages,
    selectLanguage,
    applyMetadata,
    resetLanguageState,
  } = langState;

  const inFlightRef = useRef<boolean>(false);
  const activeAbortRef = useRef<AbortController | null>(null);
  const stateRef = useRef<VoiceConversationState>(conversationState);
  stateRef.current = conversationState;
  const sessionIdRef = useRef<string | null>(sessionId);
  sessionIdRef.current = sessionId;

  const playback = useAudioPlayback({
    onPlaybackEnded: () => {
      if (stateRef.current === 'speaking') {
        setConversationState('ready');
      }
    },
    onPlaybackError: (err) => {
      setError(err);
      if (stateRef.current === 'speaking') {
        setConversationState('ready');
      }
    },
  });

  const mic = useMicrophone({
    onUnexpectedDisconnect: (err) => {
      setError(err);
      if (stateRef.current === 'recording') {
        recorder.cancelRecording();
      }
      if (stateRef.current !== 'ended') {
        setConversationState('error');
      }
    },
  });

  const submitRecordedPayloadRef = useRef<(payload: RecordedAudioPayload) => Promise<void>>(
    async () => undefined,
  );

  const recorder = useAudioRecorder({
    onAutoStop: (payload) => {
      void submitRecordedPayloadRef.current(payload);
    },
    onRecordError: (recErr) => {
      setError(recErr);
      if (stateRef.current === 'recording') {
        setConversationState('error');
      }
    },
  });

  const setLanguage = useCallback(
    (next: SelectableLanguageCode): void => {
      void selectLanguage(next, {
        sessionId: sessionIdRef.current,
        voiceProfile,
      });
    },
    [selectLanguage, voiceProfile],
  );

  const confirmDetectedLanguage = useCallback(
    (next: VoiceLanguageCode): void => {
      void selectLanguage(next, {
        sessionId: sessionIdRef.current,
        voiceProfile,
      });
    },
    [selectLanguage, voiceProfile],
  );

  const refreshBackendStatus = useCallback(async (): Promise<void> => {
    const controller = new AbortController();
    try {
      const [health, voices] = await Promise.all([
        fetchVoiceBackendHealth({ baseUrl: apiBaseUrl, signal: controller.signal }),
        fetchVoiceProfiles({ baseUrl: apiBaseUrl, signal: controller.signal }),
      ]);
      setBackendHealth(health);
      setAvailableVoices(voices.voices);
      await refreshLanguages(controller.signal);
    } catch {
      // Leave health null on unreachable backend without throwing during background poll
    }
  }, [apiBaseUrl, refreshLanguages]);

  useEffect(() => {
    void refreshBackendStatus();
  }, [refreshBackendStatus]);

  const submitRecordedPayload = useCallback(
    async (payload: RecordedAudioPayload): Promise<void> => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      setError(null);
      setConversationState('uploading');

      const controller = new AbortController();
      activeAbortRef.current = controller;

      try {
        setConversationState('processing');
        const res = await converseWithVoiceBackend({
          audioBlob: payload.blob,
          filename: buildAudioFilename(payload.format.extension),
          language,
          sessionId: sessionIdRef.current,
          voiceProfile,
          baseUrl: apiBaseUrl,
          signal: controller.signal,
        });

        setSessionId(res.session_id);
        setTurnCount((prev) => prev + 1);
        setLastLatencies(res.latencies);
        setAgentStatus(res.agent ?? null);
        applyMetadata(res.multilingual);
        if (res.session_id) {
          void fetchSessionMemoryStats({ sessionId: res.session_id, baseUrl: apiBaseUrl }).then(
            (snap) => {
              if (snap) setMemoryStats(snap);
            },
          );
        }

        const resolvedRespLang = res.multilingual?.response_language ?? res.language;
        const resolvedUserLang = res.multilingual?.detected_language ?? res.language;

        const nowIso = new Date().toISOString();
        const userEntry: VoiceTranscriptEntry = {
          id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'user',
          text: res.transcript,
          timestampIso: nowIso,
          language: resolvedUserLang,
          mixedLanguage: res.multilingual?.mixed_language_detected ?? false,
          detectedProbability:
            res.multilingual?.detected_language_probability ?? res.language_probability,
          audioAvailable: false,
          audioBase64: null,
          audioMimeType: null,
          ttsErrorCode: null,
          requestId: res.request_id,
          latencyMs: res.latencies.stt_ms,
        };
        const aiEntry: VoiceTranscriptEntry = {
          id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'assistant',
          text: res.response,
          timestampIso: nowIso,
          language: resolvedRespLang,
          mixedLanguage: res.multilingual?.mixed_language_detected ?? false,
          audioAvailable: res.audio_available,
          audioBase64: res.audio_base64,
          audioMimeType: res.audio_mime_type,
          ttsErrorCode: res.tts_error_code,
          requestId: res.request_id,
          latencyMs: res.latency_ms,
        };

        setMessages((prev) =>
          appendBoundedTranscript(appendBoundedTranscript(prev, userEntry), aiEntry),
        );

        if (!res.audio_available && res.tts_error_code) {
          setError({
            code: res.tts_error_code,
            message:
              'Text response succeeded cleanly, but synthesized audio is unavailable. You can retry audio or continue.',
            recoverable: true,
            stage: 'backend',
          });
        }

        if (res.audio_available && res.audio_base64 && res.audio_mime_type) {
          setConversationState('speaking');
          const started = await playback.playFromBase64(res.audio_base64, res.audio_mime_type);
          if (!started) {
            setConversationState('ready');
          }
        } else {
          setConversationState(mic.hasActiveStream ? 'ready' : 'error');
        }
      } catch (err) {
        if (err instanceof VoiceApiError) {
          if (err.preservedTranscript) {
            const preservedEntry: VoiceTranscriptEntry = {
              id: `usr-${Date.now()}`,
              role: 'user',
              text: err.preservedTranscript,
              timestampIso: new Date().toISOString(),
              language: err.preservedLanguage ?? language,
              audioAvailable: false,
              audioBase64: null,
              audioMimeType: null,
              ttsErrorCode: null,
              requestId: null,
              latencyMs: null,
            };
            setMessages((prev) => appendBoundedTranscript(prev, preservedEntry));
          }

          if (err.code === 'REQUEST_CANCELLED') {
            setConversationState(mic.hasActiveStream ? 'ready' : 'idle');
          } else {
            setError({
              code: err.code,
              message: err.message,
              recoverable: true,
              stage: err.statusCode === 0 ? 'network' : 'backend',
            });
            setConversationState('error');
          }
        } else {
          setError({
            code: 'VOICE_PIPELINE_ERROR',
            message: 'Unexpected error while communicating with the FleetVoice server.',
            recoverable: true,
            stage: 'network',
          });
          setConversationState('error');
        }
      } finally {
        activeAbortRef.current = null;
        inFlightRef.current = false;
      }
    },
    [apiBaseUrl, applyMetadata, language, mic.hasActiveStream, playback, voiceProfile],
  );

  submitRecordedPayloadRef.current = submitRecordedPayload;

  const startConversation = useCallback(async (): Promise<void> => {
    if (
      stateRef.current === 'recording' ||
      stateRef.current === 'uploading' ||
      stateRef.current === 'processing'
    ) {
      return;
    }

    setError(null);
    if (stateRef.current === 'ended') {
      setSessionId(null);
      setTurnCount(0);
      setMessages([]);
      setLastLatencies(null);
    }

    setConversationState('requesting_permission');
    const acquired = await mic.requestMicrophone();
    if (!acquired) {
      setConversationState('error');
      return;
    }

    setConversationState('ready');
  }, [mic]);

  const startRecordingTurn = useCallback((): void => {
    if (inFlightRef.current) return;
    if (stateRef.current === 'speaking') {
      // Never record while AI audio is actively playing to prevent speaker feedback loops
      return;
    }
    if (stateRef.current !== 'ready' && stateRef.current !== 'error') {
      return;
    }
    if (turnCount >= maxTurns) {
      setError({
        code: 'MAX_TURNS_REACHED',
        message: `Reached maximum ${maxTurns} turns for this temporary session. Reset to start fresh.`,
        recoverable: true,
        stage: 'session',
      });
      setConversationState('error');
      return;
    }
    if (!mic.stream || mic.permissionState !== 'granted') {
      setError({
        code: 'MIC_NOT_READY',
        message: 'Start the voice conversation to grant microphone permission first.',
        recoverable: true,
        stage: 'permission',
      });
      return;
    }

    playback.stop();
    setError(null);
    const ok = recorder.startRecording(mic.stream);
    if (ok) {
      setConversationState('recording');
    } else {
      setConversationState('error');
    }
  }, [maxTurns, mic.permissionState, mic.stream, playback, recorder, turnCount]);

  const stopRecordingAndSubmit = useCallback(async (): Promise<void> => {
    if (stateRef.current !== 'recording') return;
    const payload = await recorder.stopRecording();
    if (!payload) {
      setConversationState(mic.hasActiveStream ? 'ready' : 'error');
      return;
    }
    await submitRecordedPayload(payload);
  }, [mic.hasActiveStream, recorder, submitRecordedPayload]);

  const cancelRecordingTurn = useCallback((): void => {
    if (stateRef.current !== 'recording') return;
    recorder.cancelRecording();
    setConversationState(mic.hasActiveStream ? 'ready' : 'idle');
  }, [mic.hasActiveStream, recorder]);

  const cancelPendingRequest = useCallback((): void => {
    if (activeAbortRef.current) {
      activeAbortRef.current.abort();
      activeAbortRef.current = null;
    }
    inFlightRef.current = false;
  }, []);

  const sendTextMessage = useCallback(
    async (text: string): Promise<void> => {
      const cleaned = text.trim();
      if (!cleaned || inFlightRef.current) return;
      if (turnCount >= maxTurns) {
        setError({
          code: 'MAX_TURNS_REACHED',
          message: `Reached maximum ${maxTurns} turns for this temporary session. Reset to start fresh.`,
          recoverable: true,
          stage: 'session',
        });
        return;
      }

      inFlightRef.current = true;
      setError(null);
      const controller = new AbortController();
      activeAbortRef.current = controller;
      const prevState = stateRef.current;
      setConversationState('processing');

      try {
        const res = await sendTextChatTurn({
          message: cleaned,
          language: toGeminiLanguageLabel(language),
          languageMode: selectionMode,
          sessionId: sessionIdRef.current,
          baseUrl: apiBaseUrl,
          signal: controller.signal,
        });

        setSessionId(res.session_id);
        setTurnCount((prev) => prev + 1);
        applyMetadata(res.multilingual);
        const nowIso = new Date().toISOString();
        const resolvedReplyCode =
          res.multilingual?.response_language ?? normalizeToSelectableLanguage(res.language);

        const userMsg: VoiceTranscriptEntry = {
          id: `usr-${Date.now()}`,
          role: 'user',
          text: cleaned,
          timestampIso: nowIso,
          language: res.multilingual?.detected_language ?? language,
          mixedLanguage: res.multilingual?.mixed_language_detected ?? false,
          audioAvailable: false,
          audioBase64: null,
          audioMimeType: null,
          ttsErrorCode: null,
          requestId: null,
          latencyMs: null,
        };
        const aiMsg: VoiceTranscriptEntry = {
          id: `ai-${Date.now()}-reply`,
          role: 'assistant',
          text: res.response,
          timestampIso: nowIso,
          language: resolvedReplyCode,
          mixedLanguage: res.multilingual?.mixed_language_detected ?? false,
          audioAvailable: false,
          audioBase64: null,
          audioMimeType: null,
          ttsErrorCode: null,
          requestId: null,
          latencyMs: res.latency_ms,
        };
        setMessages((prev) =>
          appendBoundedTranscript(appendBoundedTranscript(prev, userMsg), aiMsg),
        );
        setConversationState(
          mic.hasActiveStream ? 'ready' : prevState === 'ended' ? 'ended' : 'idle',
        );
      } catch (err) {
        if (err instanceof VoiceApiError && err.code !== 'REQUEST_CANCELLED') {
          setError({
            code: err.code,
            message: err.message,
            recoverable: true,
            stage: err.statusCode === 0 ? 'network' : 'backend',
          });
        }
        setConversationState(mic.hasActiveStream ? 'ready' : 'error');
      } finally {
        activeAbortRef.current = null;
        inFlightRef.current = false;
      }
    },
    [apiBaseUrl, applyMetadata, language, maxTurns, mic.hasActiveStream, selectionMode, turnCount],
  );

  const playMessageAudio = useCallback(
    async (entry: VoiceTranscriptEntry): Promise<void> => {
      if (!entry.audioBase64 || !entry.audioMimeType) return;
      if (stateRef.current === 'recording') return;
      setConversationState('speaking');
      const ok = await playback.playFromBase64(entry.audioBase64, entry.audioMimeType);
      if (!ok) {
        setConversationState(mic.hasActiveStream ? 'ready' : 'idle');
      }
    },
    [mic.hasActiveStream, playback],
  );

  const retryAudioForMessage = useCallback(
    async (messageId: string): Promise<void> => {
      if (inFlightRef.current || stateRef.current === 'recording') return;
      const target = messages.find((m) => m.id === messageId && m.role === 'assistant');
      if (!target) return;

      inFlightRef.current = true;
      setError(null);
      const controller = new AbortController();
      activeAbortRef.current = controller;

      try {
        const synthesized = await synthesizeSpeechAudio({
          text: target.text,
          language: target.language,
          voiceProfile,
          baseUrl: apiBaseUrl,
          signal: controller.signal,
        });

        setMessages((prev) =>
          prev.map((m) =>
            m.id === messageId
              ? {
                  ...m,
                  audioAvailable: true,
                  audioBase64: synthesized.base64,
                  audioMimeType: synthesized.mimeType,
                  ttsErrorCode: null,
                }
              : m,
          ),
        );

        setConversationState('speaking');
        const played = await playback.playFromBase64(synthesized.base64, synthesized.mimeType);
        if (!played) {
          setConversationState(mic.hasActiveStream ? 'ready' : 'idle');
        }
      } catch (err) {
        if (err instanceof VoiceApiError && err.code !== 'REQUEST_CANCELLED') {
          setError({
            code: err.code,
            message: err.message,
            recoverable: true,
            stage: err.statusCode === 0 ? 'network' : 'backend',
          });
        }
        setConversationState(mic.hasActiveStream ? 'ready' : 'error');
      } finally {
        activeAbortRef.current = null;
        inFlightRef.current = false;
      }
    },
    [apiBaseUrl, messages, mic.hasActiveStream, playback, voiceProfile],
  );

  const refreshMemoryStats = useCallback(async (): Promise<void> => {
    const sid = sessionIdRef.current;
    if (!sid) return;
    const snap = await fetchSessionMemoryStats({ sessionId: sid, baseUrl: apiBaseUrl });
    if (snap) setMemoryStats(snap);
  }, [apiBaseUrl]);

  const resetConversation = useCallback(async (): Promise<void> => {
    cancelPendingRequest();
    recorder.cancelRecording();
    playback.stop();

    const oldSessionId = sessionIdRef.current;
    setSessionId(null);
    setTurnCount(0);
    setMessages([]);
    setLastLatencies(null);
    setAgentStatus(null);
    setMemoryStats(null);
    setError(null);
    resetLanguageState();
    mic.clearError();
    recorder.clearError();
    playback.clearError();

    if (oldSessionId) {
      await resetSessionMemory({ sessionId: oldSessionId, baseUrl: apiBaseUrl });
      await resetVoiceSession(oldSessionId, { baseUrl: apiBaseUrl });
    }
    setConversationState(mic.hasActiveStream ? 'ready' : 'idle');
  }, [apiBaseUrl, cancelPendingRequest, mic, playback, recorder, resetLanguageState]);

  const endConversation = useCallback(async (): Promise<void> => {
    cancelPendingRequest();
    recorder.cancelRecording();
    playback.stop();
    mic.stopMicrophone();

    const oldSessionId = sessionIdRef.current;
    setSessionId(null);
    setError(null);

    if (oldSessionId) {
      await resetVoiceSession(oldSessionId, { baseUrl: apiBaseUrl });
    }
    setConversationState('ended');
  }, [apiBaseUrl, cancelPendingRequest, mic, playback, recorder]);

  const clearError = useCallback((): void => {
    setError(null);
    mic.clearError();
    recorder.clearError();
    playback.clearError();
    if (stateRef.current === 'error') {
      setConversationState(mic.hasActiveStream ? 'ready' : 'idle');
    }
  }, [mic, playback, recorder]);

  useEffect(() => {
    return () => {
      activeAbortRef.current?.abort();
    };
  }, []);

  return {
    conversationState,
    language,
    selectionMode: langState.selectionMode,
    activeResponseLanguage: langState.activeResponseLanguage,
    detectedLanguage: langState.detectedLanguage,
    detectedProbability: langState.detectedProbability,
    mixedLanguageDetected: langState.mixedLanguageDetected,
    confirmationRequired: langState.confirmationRequired,
    unsupportedNotice: langState.unsupportedNotice,
    languageCatalog: langState.languageCatalog,
    voiceProfile,
    availableVoices,
    backendHealth,
    sessionId,
    turnCount,
    maxTurns,
    messages,
    lastLatencies,
    agentStatus,
    memoryStats,
    error: error ?? mic.error ?? recorder.error ?? playback.error,
    mic,
    recorder,
    playback,
    setLanguage,
    confirmDetectedLanguage,
    setVoiceProfile,
    refreshBackendStatus,
    startConversation,
    startRecordingTurn,
    stopRecordingAndSubmit,
    cancelRecordingTurn,
    cancelPendingRequest,
    sendTextMessage,
    retryAudioForMessage,
    playMessageAudio,
    refreshMemoryStats,
    resetConversation,
    endConversation,
    clearError,
  };
}
