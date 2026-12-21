import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchSessionMemoryStats,
  resetSessionMemory,
  type SessionMemoryStatsSnapshot,
} from '../services/memoryApi';
import {
  fetchRealtimeStatus,
  RealtimeWebSocketClient,
  requestRealtimeToken,
} from '../services/realtimeVoiceClient';
import { fetchVoiceProfiles, VoiceApiError } from '../services/voiceApi';
import type {
  LanguageSelectionMode,
  LanguagesListApiResponse,
  SelectableLanguageCode,
} from '../types/language.types';
import type {
  RealtimeConversationState,
  RealtimeLatencySnapshot,
  RealtimeStatusApiResponse,
  RealtimeTranscriptEntry,
  RealtimeUsageSnapshot,
  ServerRealtimeEvent,
} from '../types/realtime.types';
import type {
  AgentOperationalMetadata,
  VoiceErrorInfo,
  VoiceLanguageCode,
  VoiceProfileInfo,
} from '../types/voice.types';
import { useAudioWorklet } from './useAudioWorklet';
import { useConversationLanguage } from './useConversationLanguage';
import { useMicrophone } from './useMicrophone';
import { useStreamingAudio } from './useStreamingAudio';

const MAX_RECONNECT_ATTEMPTS = 2;
const MAX_TRANSCRIPT_ENTRIES = 40;

export interface UseRealtimeVoiceReturn {
  state: RealtimeConversationState;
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
  realtimeStatus: RealtimeStatusApiResponse | null;
  realtimeSessionId: string | null;
  isMuted: boolean;
  partialUserText: string;
  streamingAssistantText: string;
  entries: ReadonlyArray<RealtimeTranscriptEntry>;
  latencies: RealtimeLatencySnapshot;
  usage: RealtimeUsageSnapshot;
  agentStatus: AgentOperationalMetadata | null;
  memoryStats: SessionMemoryStatsSnapshot | null;
  reconnectAttempts: number;
  maxReconnectAttempts: number;
  error: VoiceErrorInfo | null;
  micAnalyser: AnalyserNode | null;
  playbackAnalyser: AnalyserNode | null;
  volume: number;
  underrunCount: number;
  refreshStatus: () => Promise<void>;
  startSession: () => Promise<void>;
  reconnectSession: () => Promise<void>;
  toggleMute: () => void;
  commitTurnManual: () => void;
  interruptAssistant: () => void;
  changeLanguage: (lang: SelectableLanguageCode) => void;
  confirmDetectedLanguage: (lang: VoiceLanguageCode) => void;
  changeVoiceProfile: (profileId: string) => void;
  refreshMemoryStats: () => Promise<void>;
  resetSession: () => void;
  endSession: () => void;
  setVolume: (v: number) => void;
  clearError: () => void;
}

export function useRealtimeVoice(options?: { apiBaseUrl?: string }): UseRealtimeVoiceReturn {
  const apiBaseUrl = options?.apiBaseUrl;

  const [state, setState] = useState<RealtimeConversationState>('idle');
  const langState = useConversationLanguage({
    apiBaseUrl,
    initialLanguage: 'en-IN',
    autoLoadCatalog: false,
  });
  const {
    selectedLanguage: language,
    refreshLanguages,
    selectLanguage,
    applyDetectedEvent,
    applyLanguageChangedEvent,
    applyConfirmationRequired,
    applyUnsupportedNotice,
    resetLanguageState,
  } = langState;
  const [voiceProfile, setVoiceProfile] = useState<string>('logistics_assistant');
  const [availableVoices, setAvailableVoices] = useState<VoiceProfileInfo[]>([]);
  const [realtimeStatus, setRealtimeStatus] = useState<RealtimeStatusApiResponse | null>(null);
  const [realtimeSessionId, setRealtimeSessionId] = useState<string | null>(null);

  const [partialUserText, setPartialUserText] = useState<string>('');
  const [streamingAssistantText, setStreamingAssistantText] = useState<string>('');
  const [entries, setEntries] = useState<RealtimeTranscriptEntry[]>([]);
  const [agentStatus, setAgentStatus] = useState<AgentOperationalMetadata | null>(null);
  const [memoryStats, setMemoryStats] = useState<SessionMemoryStatsSnapshot | null>(null);
  const [reconnectAttempts, setReconnectAttempts] = useState<number>(0);
  const [error, setError] = useState<VoiceErrorInfo | null>(null);

  const [latencies, setLatencies] = useState<RealtimeLatencySnapshot>({
    wsConnectMs: null,
    firstPartialMs: null,
    vadDelayMs: null,
    finalTranscriptMs: null,
    llmFirstTokenMs: null,
    llmTotalMs: null,
    ttsFirstByteMs: null,
    clientTimeToPlaybackMs: null,
    totalResponseMs: null,
  });

  const [usage, setUsage] = useState<RealtimeUsageSnapshot>({
    turnsUsed: 0,
    maxTurns: 6,
    audioSecondsUsed: 0,
    charactersUsed: 0,
    sessionElapsedSeconds: 0,
  });

  const clientRef = useRef<RealtimeWebSocketClient | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const stateRef = useRef<RealtimeConversationState>(state);
  stateRef.current = state;

  const cancelledTurnsRef = useRef<Set<string>>(new Set());
  const currentTurnMixedRef = useRef<boolean>(false);
  const currentTurnCommittedPerfRef = useRef<number | null>(null);
  const manualCloseRef = useRef<boolean>(false);

  const streamingAudio = useStreamingAudio({
    onFirstPlayback: (_streamId, ms) => {
      setLatencies((prev) => ({
        ...prev,
        clientTimeToPlaybackMs: ms,
      }));
    },
    onPlaybackComplete: () => {
      if (stateRef.current === 'assistant_speaking') {
        setState('listening');
        worklet.setPaused(false);
      }
    },
    onPlaybackError: (err) => setError(err),
  });

  const worklet = useAudioWorklet({
    targetSampleRate: 16000,
    chunkMs: 100,
    onPcmChunk: (bytes) => {
      if (stateRef.current !== 'listening' && stateRef.current !== 'user_speaking') {
        return;
      }
      clientRef.current?.sendAudioBytes(bytes);
    },
    onError: (err) => {
      setError(err);
      setState('error');
    },
  });

  const mic = useMicrophone({
    onUnexpectedDisconnect: (err) => {
      setError(err);
      worklet.stopCapture();
      clientRef.current?.close();
      setState('error');
    },
  });

  const appendEntry = useCallback((entry: RealtimeTranscriptEntry): void => {
    setEntries((prev) => {
      const next = [...prev, entry];
      return next.length > MAX_TRANSCRIPT_ENTRIES
        ? next.slice(next.length - MAX_TRANSCRIPT_ENTRIES)
        : next;
    });
  }, []);

  const refreshStatus = useCallback(async (): Promise<void> => {
    try {
      const [rt, voices] = await Promise.all([
        fetchRealtimeStatus({ baseUrl: apiBaseUrl }),
        fetchVoiceProfiles({ baseUrl: apiBaseUrl }),
      ]);
      setRealtimeStatus(rt);
      setAvailableVoices(voices.voices);
      await refreshLanguages();
    } catch {
      // Leave null when backend server offline
    }
  }, [apiBaseUrl, refreshLanguages]);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  const handleServerEvent = useCallback(
    (evt: ServerRealtimeEvent): void => {
      // Drop late messages from explicitly interrupted turns
      if (evt.turn_id && cancelledTurnsRef.current.has(evt.turn_id)) {
        if (evt.type !== 'session.state' && evt.type !== 'assistant.interrupted') {
          return;
        }
      }

      switch (evt.type) {
        case 'session.ready':
          setRealtimeSessionId(evt.session_id);
          setState('listening');
          setUsage((prev) => ({ ...prev, maxTurns: evt.max_turns }));
          if (evt.language_mode) {
            applyLanguageChangedEvent({
              preferredLanguage: evt.language,
              responseLanguage: evt.language,
              mode: evt.language_mode,
            });
          }
          worklet.setPaused(false);
          break;

        case 'session.state':
          setState(evt.state);
          if (evt.state === 'processing' || evt.state === 'assistant_speaking') {
            worklet.setPaused(true);
          } else if (evt.state === 'listening' || evt.state === 'user_speaking') {
            worklet.setPaused(false);
          }
          break;

        case 'language.detected':
          if (evt.is_final) {
            currentTurnMixedRef.current = evt.mixed_language_detected;
          }
          applyDetectedEvent({
            detectedLanguage: evt.detected_language,
            confidence: evt.confidence,
            mixedLanguageDetected: evt.mixed_language_detected,
            probability: evt.language_probability,
          });
          break;

        case 'language.changed':
          applyLanguageChangedEvent({
            preferredLanguage: evt.preferred_language,
            responseLanguage: evt.response_language,
            mode: evt.language_mode,
          });
          break;

        case 'language.confirmation_required':
          applyConfirmationRequired(evt.detected_language);
          break;

        case 'language.unsupported':
          applyUnsupportedNotice(evt.requested_language, evt.reason);
          break;

        case 'transcript.partial':
          setPartialUserText(evt.text);
          break;

        case 'transcript.final':
          currentTurnCommittedPerfRef.current = performance.now();
          setPartialUserText('');
          setStreamingAssistantText('');
          setLatencies((prev) => ({
            ...prev,
            vadDelayMs: evt.vad_delay_ms,
            finalTranscriptMs: evt.stt_latency_ms,
          }));
          appendEntry({
            id: `rt-u-${evt.turn_id}`,
            turnId: evt.turn_id,
            role: 'user',
            text: evt.text,
            language: evt.language,
            isFinal: true,
            interrupted: false,
            mixedLanguage: currentTurnMixedRef.current,
            timestampIso: new Date(evt.timestamp_ms).toISOString(),
          });
          break;

        case 'assistant.text.delta':
          setStreamingAssistantText((prev) => prev + evt.delta);
          break;

        case 'assistant.text.final':
          setStreamingAssistantText('');
          setAgentStatus(evt.agent ?? null);
          setLatencies((prev) => ({
            ...prev,
            llmFirstTokenMs: evt.llm_first_token_ms,
            llmTotalMs: evt.llm_total_ms,
          }));
          appendEntry({
            id: `rt-a-${evt.turn_id}`,
            turnId: evt.turn_id,
            role: 'assistant',
            text: evt.text,
            language: evt.language,
            isFinal: true,
            interrupted: evt.cancelled,
            timestampIso: new Date(evt.timestamp_ms).toISOString(),
          });
          break;

        case 'audio.start':
          setState('assistant_speaking');
          worklet.setPaused(true);
          streamingAudio.startStream({
            audioStreamId: evt.audio_stream_id,
            outputFormat: evt.output_format,
            mimeType: evt.mime_type,
            sampleRate: evt.sample_rate,
            turnCommittedPerfMs: currentTurnCommittedPerfRef.current,
          });
          break;

        case 'audio.end': {
          const totalClientMs =
            currentTurnCommittedPerfRef.current != null
              ? Math.max(1, Math.round(performance.now() - currentTurnCommittedPerfRef.current))
              : null;
          setLatencies((prev) => ({
            ...prev,
            ttsFirstByteMs: evt.tts_first_byte_ms,
            totalResponseMs: totalClientMs,
          }));
          if (evt.tts_error_code) {
            setEntries((prev) =>
              prev.map((item) =>
                item.role === 'assistant' && item.turnId === evt.turn_id
                  ? { ...item, ttsErrorCode: evt.tts_error_code }
                  : item,
              ),
            );
          }
          streamingAudio.markStreamEnded(evt.audio_stream_id);
          break;
        }

        case 'assistant.interrupted':
          if (evt.turn_id) cancelledTurnsRef.current.add(evt.turn_id);
          streamingAudio.cancelAndClear();
          setStreamingAssistantText((partial) => {
            if (partial.trim() && evt.turn_id) {
              appendEntry({
                id: `rt-a-${evt.turn_id}-int`,
                turnId: evt.turn_id,
                role: 'assistant',
                text: `${partial.trim()} [interrupted]`,
                language,
                isFinal: true,
                interrupted: true,
                timestampIso: new Date(evt.timestamp_ms).toISOString(),
              });
            }
            return '';
          });
          break;

        case 'usage.updated':
          setUsage({
            turnsUsed: evt.turns_used,
            maxTurns: evt.max_turns,
            audioSecondsUsed: evt.audio_seconds_used,
            charactersUsed: evt.characters_used,
            sessionElapsedSeconds: evt.session_elapsed_seconds,
          });
          break;

        case 'error':
          setError({
            code: evt.code,
            message: evt.message,
            recoverable: evt.recoverable,
            stage: 'backend',
          });
          if (!evt.recoverable) {
            worklet.setPaused(true);
            setState('error');
          }
          break;

        case 'pong':
          break;
      }
    },
    [
      appendEntry,
      applyConfirmationRequired,
      applyDetectedEvent,
      applyLanguageChangedEvent,
      applyUnsupportedNotice,
      language,
      streamingAudio,
      worklet,
    ],
  );

  const openRealtimeConnection = useCallback(async (): Promise<void> => {
    setError(null);
    manualCloseRef.current = false;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setState((prev) => (prev === 'reconnecting' ? 'reconnecting' : 'connecting'));

    const acquiredStream = await mic.requestMicrophone();
    if (!acquiredStream) {
      setState('error');
      return;
    }

    const workletReady = await worklet.startCapture(acquiredStream);
    if (!workletReady) {
      setState('error');
      return;
    }

    try {
      const tokenInfo = await requestRealtimeToken({
        language,
        voiceProfile,
        baseUrl: apiBaseUrl,
        signal: controller.signal,
      });

      const wsClient = new RealtimeWebSocketClient({
        onOpen: (connectMs) => {
          setLatencies((prev) => ({ ...prev, wsConnectMs: connectMs }));
        },
        onEvent: handleServerEvent,
        onAudioFrame: (frame) => {
          streamingAudio.enqueueFrame(frame);
        },
        onError: (err) => {
          setError({
            code: err.code,
            message: err.message,
            recoverable: true,
            stage: 'network',
          });
        },
        onClose: (code) => {
          worklet.setPaused(true);
          streamingAudio.cancelAndClear();
          if (manualCloseRef.current || stateRef.current === 'ended') {
            setState('ended');
            return;
          }
          // Non-recoverable close codes (4401, 4403, 4429, 1008) must NOT retry forever
          if (code === 4401 || code === 4403 || code === 4429 || code === 1008) {
            setState('error');
            return;
          }
          setState('error');
        },
      });

      clientRef.current = wsClient;
      wsClient.connect({
        tokenInfo,
        language,
        voiceProfile,
        baseUrl: apiBaseUrl,
      });
    } catch (err) {
      worklet.stopCapture();
      mic.stopMicrophone();
      if (err instanceof VoiceApiError) {
        setError({
          code: err.code,
          message: err.message,
          recoverable: err.statusCode !== 403,
          stage: err.statusCode === 0 ? 'network' : 'backend',
        });
      } else {
        setError({
          code: 'REALTIME_CONNECT_FAILED',
          message: 'Could not establish real-time voice session.',
          recoverable: true,
          stage: 'network',
        });
      }
      setState('error');
    }
  }, [apiBaseUrl, handleServerEvent, language, mic, streamingAudio, voiceProfile, worklet]);

  const startSession = useCallback(async (): Promise<void> => {
    if (
      stateRef.current === 'connecting' ||
      stateRef.current === 'listening' ||
      stateRef.current === 'user_speaking' ||
      stateRef.current === 'processing' ||
      stateRef.current === 'assistant_speaking'
    ) {
      return;
    }
    setReconnectAttempts(0);
    setEntries([]);
    cancelledTurnsRef.current.clear();
    await openRealtimeConnection();
  }, [openRealtimeConnection]);

  const reconnectSession = useCallback(async (): Promise<void> => {
    if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      setError({
        code: 'RECONNECT_LIMIT_REACHED',
        message: 'Maximum manual reconnect attempts reached. Reset or use Turn-Based fallback.',
        recoverable: false,
        stage: 'network',
      });
      return;
    }
    setReconnectAttempts((prev) => prev + 1);
    setState('reconnecting');
    await openRealtimeConnection();
  }, [openRealtimeConnection, reconnectAttempts]);

  const toggleMute = useCallback((): void => {
    mic.toggleMute();
    const nextMuted = !mic.isMuted;
    worklet.setMuted(nextMuted);
    clientRef.current?.sendJson({ type: 'microphone.mute', muted: nextMuted });
  }, [mic, worklet]);

  const commitTurnManual = useCallback((): void => {
    if (stateRef.current !== 'listening' && stateRef.current !== 'user_speaking') return;
    clientRef.current?.sendJson({ type: 'turn.commit' });
  }, []);

  const interruptAssistant = useCallback((): void => {
    if (stateRef.current !== 'processing' && stateRef.current !== 'assistant_speaking') return;
    streamingAudio.cancelAndClear();
    clientRef.current?.sendJson({ type: 'assistant.interrupt' });
    setState('interrupted');
    worklet.setPaused(false);
  }, [streamingAudio, worklet]);

  const changeLanguage = useCallback(
    (lang: SelectableLanguageCode): void => {
      void selectLanguage(lang);
      if (lang === 'auto') {
        clientRef.current?.sendJson({
          type: 'language.auto_detect',
          enabled: true,
        });
      } else {
        clientRef.current?.sendJson({ type: 'language.select', language: lang });
      }
      clientRef.current?.sendJson({ type: 'session.configure', language: lang });
    },
    [selectLanguage],
  );

  const confirmDetectedLanguage = useCallback(
    (lang: VoiceLanguageCode): void => {
      changeLanguage(lang);
    },
    [changeLanguage],
  );

  const changeVoiceProfile = useCallback((profileId: string): void => {
    setVoiceProfile(profileId);
    clientRef.current?.sendJson({ type: 'session.configure', voice_profile: profileId });
  }, []);

  const refreshMemoryStats = useCallback(async (): Promise<void> => {
    const sid = realtimeSessionId;
    if (!sid) return;
    const snap = await fetchSessionMemoryStats({ sessionId: sid, baseUrl: apiBaseUrl });
    if (snap) setMemoryStats(snap);
  }, [apiBaseUrl, realtimeSessionId]);

  const resetSession = useCallback((): void => {
    streamingAudio.cancelAndClear();
    setPartialUserText('');
    setStreamingAssistantText('');
    setEntries([]);
    setAgentStatus(null);
    setMemoryStats(null);
    setError(null);
    resetLanguageState();
    cancelledTurnsRef.current.clear();
    clientRef.current?.sendJson({ type: 'session.reset' });
    if (realtimeSessionId) {
      void resetSessionMemory({ sessionId: realtimeSessionId, baseUrl: apiBaseUrl });
    }
  }, [apiBaseUrl, realtimeSessionId, resetLanguageState, streamingAudio]);

  const endSession = useCallback((): void => {
    manualCloseRef.current = true;
    abortRef.current?.abort();
    streamingAudio.cancelAndClear();
    clientRef.current?.sendJson({ type: 'session.end' });
    clientRef.current?.close();
    clientRef.current = null;
    worklet.stopCapture();
    mic.stopMicrophone();
    setPartialUserText('');
    setStreamingAssistantText('');
    setState('ended');
  }, [mic, streamingAudio, worklet]);

  const clearError = useCallback((): void => setError(null), []);

  useEffect(() => {
    return () => {
      manualCloseRef.current = true;
      abortRef.current?.abort();
      clientRef.current?.close();
      streamingAudio.cancelAndClear();
      worklet.stopCapture();
      mic.stopMicrophone();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    state,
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
    realtimeStatus,
    realtimeSessionId,
    isMuted: mic.isMuted,
    partialUserText,
    streamingAssistantText,
    entries,
    latencies,
    usage,
    agentStatus,
    memoryStats,
    reconnectAttempts,
    maxReconnectAttempts: MAX_RECONNECT_ATTEMPTS,
    error: error ?? mic.error,
    micAnalyser: worklet.analyserNode,
    playbackAnalyser: streamingAudio.analyserNode,
    volume: streamingAudio.volume,
    underrunCount: streamingAudio.underrunCount,
    refreshStatus,
    startSession,
    reconnectSession,
    toggleMute,
    commitTurnManual,
    interruptAssistant,
    changeLanguage,
    confirmDetectedLanguage,
    changeVoiceProfile,
    refreshMemoryStats,
    resetSession,
    endSession,
    setVolume: streamingAudio.setVolume,
    clearError,
  };
}
