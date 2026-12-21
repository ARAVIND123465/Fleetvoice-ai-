import { useCallback, useEffect, useRef, useState } from 'react';
import {
  useAudioPlayback,
  useAudioRecorder,
  useAudioWorklet,
  useConversationLanguage,
  useMicrophone,
  useStreamingAudio,
} from '@/features/voice-ai';
import { RealtimeWebSocketClient } from '@/features/voice-ai/services/realtimeVoiceClient';
import { VoiceApiError } from '@/features/voice-ai/services/voiceApi';
import type {
  LanguageSelectionMode,
  SelectableLanguageCode,
} from '@/features/voice-ai/types/language.types';
import type {
  RealtimeConversationState,
  ServerRealtimeEvent,
} from '@/features/voice-ai/types/realtime.types';
import type { VoiceLanguageCode } from '@/features/voice-ai/types/voice.types';
import { buildAudioFilename, toGeminiLanguageLabel } from '@/features/voice-ai/utils/audio';
import {
  createPublicDemoSession,
  deletePublicDemoSession,
  fetchPublicDemoStatus,
  sendDemoTextTurn,
  sendDemoVoiceTurn,
  updatePublicDemoLanguage,
} from '../services/demoApi';
import type {
  CreateDemoSessionApiResponse,
  DemoStatusApiResponse,
  DemoTranscriptMessage,
  PublicDemoErrorInfo,
  PublicDemoLifecycleState,
  PublicDemoTransportMode,
} from '../types/demo.types';

const MAX_RECONNECT_ATTEMPTS = 1;
const MAX_TRANSCRIPT_MESSAGES = 40;

function mapRealtimeState(backendState: RealtimeConversationState): PublicDemoLifecycleState {
  if (backendState === 'assistant_speaking') return 'ai_speaking';
  return backendState;
}

function appendBoundedMessages(
  prev: DemoTranscriptMessage[],
  next: DemoTranscriptMessage,
): DemoTranscriptMessage[] {
  const updated = [...prev, next];
  if (updated.length > MAX_TRANSCRIPT_MESSAGES) {
    return updated.slice(updated.length - MAX_TRANSCRIPT_MESSAGES);
  }
  return updated;
}

export interface UsePublicVoiceDemoOptions {
  isOpen: boolean;
  apiBaseUrl?: string;
}

export interface UsePublicVoiceDemoReturn {
  state: PublicDemoLifecycleState;
  transportMode: PublicDemoTransportMode;
  demoStatus: DemoStatusApiResponse | null;
  statusLoading: boolean;
  session: CreateDemoSessionApiResponse | null;
  language: SelectableLanguageCode;
  selectionMode: LanguageSelectionMode;
  activeResponseLanguage: VoiceLanguageCode;
  detectedLanguage: string | null;
  detectedProbability: number | null;
  mixedLanguageDetected: boolean;
  confirmationRequired: boolean;
  unsupportedNotice: string | null;
  isMuted: boolean;
  hasActiveMic: boolean;
  isTurnRecording: boolean;
  recordingElapsedSeconds: number;
  partialUserText: string;
  streamingAssistantText: string;
  messages: ReadonlyArray<DemoTranscriptMessage>;
  turnCount: number;
  maxTurns: number;
  remainingSeconds: number;
  maxSessionSeconds: number;
  warningThresholdReached: boolean;
  turnLimitReached: boolean;
  error: PublicDemoErrorInfo | null;
  micAnalyser: AnalyserNode | null;
  playbackAnalyser: AnalyserNode | null;
  refreshStatus: () => Promise<DemoStatusApiResponse | null>;
  startVoiceConversation: (scenarioId?: string) => Promise<void>;
  switchToVoice: () => Promise<void>;
  toggleTurnRecording: () => Promise<void>;
  sendTextTurn: (message: string, scenarioId?: string) => Promise<void>;
  changeLanguage: (lang: SelectableLanguageCode) => Promise<void>;
  confirmDetectedLanguage: (lang: VoiceLanguageCode) => Promise<void>;
  toggleMute: () => void;
  interruptAssistant: () => void;
  replayMessageAudio: (entry: DemoTranscriptMessage) => Promise<void>;
  endCall: () => void;
  resetDemo: () => void;
  cleanupOnClose: () => void;
  clearError: () => void;
}

export function usePublicVoiceDemo(options: UsePublicVoiceDemoOptions): UsePublicVoiceDemoReturn {
  const { isOpen, apiBaseUrl } = options;

  const [state, setState] = useState<PublicDemoLifecycleState>('idle');
  const [transportMode, setTransportMode] = useState<PublicDemoTransportMode>('realtime');
  const [demoStatus, setDemoStatus] = useState<DemoStatusApiResponse | null>(null);
  const [statusLoading, setStatusLoading] = useState<boolean>(false);
  const [session, setSession] = useState<CreateDemoSessionApiResponse | null>(null);

  const [partialUserText, setPartialUserText] = useState<string>('');
  const [streamingAssistantText, setStreamingAssistantText] = useState<string>('');
  const [messages, setMessages] = useState<DemoTranscriptMessage[]>([]);
  const [turnCount, setTurnCount] = useState<number>(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(120);
  const [error, setError] = useState<PublicDemoErrorInfo | null>(null);

  const langState = useConversationLanguage({
    apiBaseUrl,
    initialLanguage: 'auto',
    autoLoadCatalog: false,
  });
  const {
    selectedLanguage: language,
    selectionMode,
    activeResponseLanguage,
    detectedLanguage,
    detectedProbability,
    mixedLanguageDetected,
    confirmationRequired,
    unsupportedNotice,
    selectLanguage,
    applyMetadata,
    applyDetectedEvent,
    applyLanguageChangedEvent,
    applyConfirmationRequired,
    applyUnsupportedNotice,
    resetLanguageState,
  } = langState;

  const stateRef = useRef<PublicDemoLifecycleState>(state);
  stateRef.current = state;
  const sessionRef = useRef<CreateDemoSessionApiResponse | null>(session);
  sessionRef.current = session;
  const languageRef = useRef<SelectableLanguageCode>(language);
  languageRef.current = language;
  const transportRef = useRef<PublicDemoTransportMode>(transportMode);
  transportRef.current = transportMode;
  const isMutedRef = useRef<boolean>(false);
  const closedByUserRef = useRef<boolean>(false);
  const reconnectCountRef = useRef<number>(0);
  const wsReadyRef = useRef<boolean>(false);
  const startInFlightRef = useRef<boolean>(false);
  const textInFlightRef = useRef<boolean>(false);

  const clientRef = useRef<RealtimeWebSocketClient | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const interruptTimerRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback((): void => {
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (interruptTimerRef.current !== null) {
      window.clearTimeout(interruptTimerRef.current);
      interruptTimerRef.current = null;
    }
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  }, []);

  const mic = useMicrophone({
    onUnexpectedDisconnect: (err) => {
      setError(err);
      if (stateRef.current !== 'idle' && stateRef.current !== 'ended') {
        setState('error');
      }
    },
  });

  const streamingAudio = useStreamingAudio({
    onPlaybackComplete: () => {
      if (stateRef.current === 'ai_speaking') {
        setState('listening');
      }
    },
    onPlaybackError: (err) => {
      setError(err);
    },
  });

  const playback = useAudioPlayback({
    onPlaybackEnded: () => {
      if (
        stateRef.current === 'ai_speaking' &&
        (transportRef.current === 'turn_based' || transportRef.current === 'text')
      ) {
        setState('listening');
      }
    },
    onPlaybackError: (err) => {
      setError(err);
      if (stateRef.current === 'ai_speaking') {
        setState(transportRef.current === 'text' ? 'idle' : 'listening');
      }
    },
  });

  const worklet = useAudioWorklet({
    targetSampleRate: 16000,
    chunkMs: 100,
    onPcmChunk: (bytes) => {
      clientRef.current?.sendAudioBytes(bytes);
    },
    onError: (err) => {
      setError(err);
    },
  });

  const submitVoiceRecording = useCallback(
    async (recorded: {
      blob: Blob;
      durationSeconds: number;
      format: { extension: string };
    }): Promise<void> => {
      const activeSession = sessionRef.current;
      if (!activeSession) return;

      const controller = new AbortController();
      abortRef.current = controller;
      setState('processing');
      setError(null);

      try {
        const res = await sendDemoVoiceTurn({
          sessionId: activeSession.session_id,
          demoToken: activeSession.demo_token,
          audioBlob: recorded.blob,
          filename: buildAudioFilename(recorded.format.extension),
          language: languageRef.current === 'auto' ? undefined : languageRef.current,
          baseUrl: apiBaseUrl,
          signal: controller.signal,
        });

        applyMetadata(res.multilingual);
        setTurnCount(res.turn_count);
        setRemainingSeconds(res.remaining_seconds);
        const nowIso = new Date().toISOString();
        const userEntry: DemoTranscriptMessage = {
          id: `demo-usr-${Date.now()}`,
          role: 'user',
          text: res.transcript || '[Voice message]',
          timestampIso: nowIso,
          language: res.multilingual?.detected_language ?? res.language,
          mixedLanguage: res.multilingual?.mixed_language_detected,
        };
        const aiEntry: DemoTranscriptMessage = {
          id: `demo-ai-${Date.now()}-reply`,
          role: 'assistant',
          text: res.response,
          timestampIso: nowIso,
          language: res.multilingual?.response_language ?? res.language,
          mixedLanguage: res.multilingual?.mixed_language_detected,
          audioAvailable: res.audio_available,
          audioBase64: res.audio_base64,
          audioMimeType: res.audio_mime_type,
          ttsErrorCode: res.tts_error_code,
          latencyMs: res.latency_ms,
        };
        setMessages((prev) =>
          appendBoundedMessages(appendBoundedMessages(prev, userEntry), aiEntry),
        );

        if (res.audio_available && res.audio_base64 && res.audio_mime_type) {
          setState('ai_speaking');
          const played = await playback.playFromBase64(res.audio_base64, res.audio_mime_type);
          if (!played && stateRef.current === 'ai_speaking') {
            setState('listening');
          }
        } else {
          setState('listening');
        }
      } catch (err) {
        if (err instanceof VoiceApiError) {
          if (err.code === 'DEMO_SESSION_EXPIRED' || err.statusCode === 410) {
            setState('session_expired');
          } else {
            setState('error');
          }
          setError({
            code: err.code,
            message: err.message,
            recoverable: err.code !== 'DEMO_SESSION_EXPIRED',
            stage: 'backend',
          });
        }
      } finally {
        abortRef.current = null;
      }
    },
    [apiBaseUrl, applyMetadata, playback],
  );

  const recorder = useAudioRecorder({
    onAutoStop: (payload) => {
      void submitVoiceRecording(payload);
    },
    onRecordError: (err) => {
      setError(err);
      setState('error');
    },
  });

  const stopActiveMediaAndSocket = useCallback(
    (notifyBackendDelete: boolean): void => {
      closedByUserRef.current = true;
      clearTimers();
      abortRef.current?.abort();
      abortRef.current = null;

      if (clientRef.current) {
        clientRef.current.sendJson({ type: 'session.end' });
        clientRef.current.close();
        clientRef.current = null;
      }

      worklet.stopCapture();
      recorder.cancelRecording();
      mic.stopMicrophone();
      streamingAudio.cancelAndClear();
      playback.stop();

      const active = sessionRef.current;
      if (notifyBackendDelete && active) {
        void deletePublicDemoSession({
          sessionId: active.session_id,
          demoToken: active.demo_token,
          baseUrl: apiBaseUrl,
        });
      }
    },
    [apiBaseUrl, clearTimers, mic, playback, recorder, streamingAudio, worklet],
  );

  const startSessionCountdown = useCallback(
    (expiresAtEpoch: number) => {
      if (countdownTimerRef.current !== null) {
        window.clearInterval(countdownTimerRef.current);
      }
      const tick = (): void => {
        const secs = Math.max(0, expiresAtEpoch - Math.floor(Date.now() / 1000));
        setRemainingSeconds(secs);
        if (secs <= 0) {
          stopActiveMediaAndSocket(true);
          setState('session_expired');
          setError({
            code: 'DEMO_SESSION_EXPIRED',
            message:
              'Your temporary public voice demo session has reached its time limit. Start a new session or use text chat.',
            recoverable: true,
            stage: 'session',
          });
        }
      };
      tick();
      countdownTimerRef.current = window.setInterval(tick, 1000);
    },
    [stopActiveMediaAndSocket],
  );

  const fallbackToTurnBasedMode = useCallback(
    (reasonNotice?: string): void => {
      wsReadyRef.current = false;
      clientRef.current?.close();
      clientRef.current = null;
      worklet.stopCapture();
      streamingAudio.cancelAndClear();

      if (mic.hasActiveStream) {
        setTransportMode('turn_based');
        setState('listening');
        if (reasonNotice) {
          setError({
            code: 'TURN_BASED_FALLBACK',
            message: reasonNotice,
            recoverable: true,
            stage: 'network',
          });
        }
      } else {
        setTransportMode('text');
        setState('idle');
      }
    },
    [mic.hasActiveStream, streamingAudio, worklet],
  );

  const handleServerEvent = useCallback(
    (event: ServerRealtimeEvent): void => {
      switch (event.type) {
        case 'session.ready': {
          wsReadyRef.current = true;
          reconnectCountRef.current = 0;
          setState('listening');
          setError(null);
          break;
        }
        case 'session.state': {
          setState(mapRealtimeState(event.state));
          break;
        }
        case 'language.detected': {
          applyDetectedEvent({
            detectedLanguage: event.detected_language,
            confidence: event.confidence,
            mixedLanguageDetected: event.mixed_language_detected,
            probability: event.language_probability,
          });
          break;
        }
        case 'language.changed': {
          applyLanguageChangedEvent({
            preferredLanguage: event.preferred_language,
            responseLanguage: event.response_language,
            mode: event.language_mode,
          });
          break;
        }
        case 'language.confirmation_required': {
          applyConfirmationRequired(event.detected_language);
          break;
        }
        case 'language.unsupported': {
          applyUnsupportedNotice(event.requested_language, event.reason);
          break;
        }
        case 'transcript.partial': {
          setPartialUserText(event.text);
          if (stateRef.current === 'listening') {
            setState('user_speaking');
          }
          break;
        }
        case 'transcript.final': {
          setPartialUserText('');
          const entry: DemoTranscriptMessage = {
            id: `demo-usr-${event.turn_id}-${Date.now()}`,
            role: 'user',
            text: event.text,
            timestampIso: new Date(event.timestamp_ms || Date.now()).toISOString(),
            language: event.language,
          };
          setMessages((prev) => appendBoundedMessages(prev, entry));
          setState('processing');
          break;
        }
        case 'assistant.text.delta': {
          setStreamingAssistantText((prev) => prev + event.delta);
          break;
        }
        case 'assistant.text.final': {
          setStreamingAssistantText('');
          setTurnCount((prev) => prev + 1);
          const entry: DemoTranscriptMessage = {
            id: `demo-ai-${event.turn_id}-${Date.now()}`,
            role: 'assistant',
            text: event.text,
            timestampIso: new Date(event.timestamp_ms || Date.now()).toISOString(),
            language: event.language,
            interrupted: event.cancelled,
          };
          setMessages((prev) => appendBoundedMessages(prev, entry));
          break;
        }
        case 'audio.start': {
          setState('ai_speaking');
          streamingAudio.startStream({
            audioStreamId: event.audio_stream_id,
            outputFormat: event.output_format,
            mimeType: event.mime_type,
            sampleRate: event.sample_rate,
          });
          break;
        }
        case 'audio.end': {
          streamingAudio.markStreamEnded(event.audio_stream_id);
          if (event.tts_error_code) {
            setError({
              code: event.tts_error_code,
              message:
                'Voice playback fell back to live text for this reply. You can continue speaking or chatting.',
              recoverable: true,
              stage: 'backend',
            });
            if (stateRef.current === 'ai_speaking') {
              setState('listening');
            }
          }
          break;
        }
        case 'assistant.interrupted': {
          streamingAudio.cancelAndClear();
          setStreamingAssistantText('');
          setState('interrupted');
          interruptTimerRef.current = window.setTimeout(() => {
            if (stateRef.current === 'interrupted') {
              setState('listening');
            }
          }, 500);
          break;
        }
        case 'usage.updated': {
          setTurnCount(event.turns_used);
          break;
        }
        case 'error': {
          if (event.code === 'DEMO_SESSION_EXPIRED' || event.code === 'DEMO_MAX_TURNS_REACHED') {
            stopActiveMediaAndSocket(true);
            setState('session_expired');
          } else if (!event.recoverable) {
            setState('error');
          }
          setError({
            code: event.code,
            message: event.message,
            recoverable: event.recoverable,
            stage: 'backend',
          });
          break;
        }
        case 'pong':
          break;
      }
    },
    [
      applyConfirmationRequired,
      applyDetectedEvent,
      applyLanguageChangedEvent,
      applyUnsupportedNotice,
      stopActiveMediaAndSocket,
      streamingAudio,
    ],
  );

  const connectDemoWebSocket = useCallback(
    (activeSession: CreateDemoSessionApiResponse, lang: SelectableLanguageCode): void => {
      const client = new RealtimeWebSocketClient({
        onEvent: handleServerEvent,
        onAudioFrame: (frame) => {
          streamingAudio.enqueueFrame(frame);
        },
        onError: () => {
          // Handled cleanly inside onClose fallback/reconnect logic
        },
        onClose: (code, reason) => {
          if (closedByUserRef.current) return;

          if (code === 4401 || code === 4410 || reason.toLowerCase().includes('expired')) {
            stopActiveMediaAndSocket(false);
            setState('session_expired');
            setError({
              code: 'DEMO_SESSION_EXPIRED',
              message: 'Your public demo session expired cleanly.',
              recoverable: true,
              stage: 'session',
            });
            return;
          }

          if (!wsReadyRef.current || reconnectCountRef.current >= MAX_RECONNECT_ATTEMPTS) {
            fallbackToTurnBasedMode(
              'Switched automatically to turn-based voice mode so you can continue smoothly.',
            );
            return;
          }

          reconnectCountRef.current += 1;
          setState('reconnecting');
          reconnectTimerRef.current = window.setTimeout(() => {
            if (!closedByUserRef.current && sessionRef.current) {
              connectDemoWebSocket(sessionRef.current, languageRef.current);
            }
          }, 900);
        },
      });
      clientRef.current = client;
      client.connect({
        tokenInfo: {
          token: activeSession.demo_token,
          websocket_path: activeSession.websocket_path,
        },
        sessionId: activeSession.session_id,
        language: lang,
        voiceProfile: activeSession.voice_profile,
        baseUrl: apiBaseUrl,
      });
    },
    [
      apiBaseUrl,
      fallbackToTurnBasedMode,
      handleServerEvent,
      stopActiveMediaAndSocket,
      streamingAudio,
    ],
  );

  const refreshStatus = useCallback(async (): Promise<DemoStatusApiResponse | null> => {
    setStatusLoading(true);
    try {
      const next = await fetchPublicDemoStatus({ baseUrl: apiBaseUrl });
      setDemoStatus(next);
      return next;
    } catch {
      return null;
    } finally {
      setStatusLoading(false);
    }
  }, [apiBaseUrl]);

  useEffect(() => {
    if (!isOpen) return;
    void refreshStatus();
  }, [isOpen, refreshStatus]);

  const stopRef = useRef(stopActiveMediaAndSocket);
  stopRef.current = stopActiveMediaAndSocket;

  useEffect(() => {
    return () => {
      stopRef.current(true);
    };
  }, []);

  const startVoiceConversation = useCallback(
    async (scenarioId?: string): Promise<void> => {
      if (startInFlightRef.current) return;
      startInFlightRef.current = true;
      closedByUserRef.current = false;
      wsReadyRef.current = false;
      reconnectCountRef.current = 0;

      setError(null);
      setPartialUserText('');
      setStreamingAssistantText('');
      setState('requesting_permission');

      try {
        const stream = await mic.requestMicrophone();
        if (!stream) {
          setError(
            mic.error ?? {
              code: 'MIC_PERMISSION_DENIED',
              message:
                'Microphone permission is required for voice calls. You can continue below with text chat.',
              recoverable: true,
              stage: 'permission',
            },
          );
          setTransportMode('text');
          setState('error');
          return;
        }

        setState('connecting');
        const created = await createPublicDemoSession({
          language: languageRef.current,
          voiceProfile: 'logistics_assistant',
          scenario: scenarioId,
          baseUrl: apiBaseUrl,
        });
        setSession(created);
        setTurnCount(0);
        setRemainingSeconds(created.max_session_seconds);
        startSessionCountdown(created.expires_at_epoch);

        if (created.realtime_available) {
          setTransportMode('realtime');
          const captureOk = await worklet.startCapture(stream);
          if (captureOk) {
            worklet.setMuted(isMutedRef.current);
            connectDemoWebSocket(created, languageRef.current);
          } else {
            setTransportMode('turn_based');
            setState('listening');
          }
        } else {
          setTransportMode('turn_based');
          setState('listening');
        }
      } catch (err) {
        mic.stopMicrophone();
        if (err instanceof VoiceApiError) {
          setError({
            code: err.code,
            message: err.message,
            recoverable: err.code !== 'PUBLIC_DEMO_DISABLED',
            stage: 'backend',
          });
        } else {
          setError({
            code: 'DEMO_START_FAILED',
            message: 'Unable to start the public voice demonstration right now.',
            recoverable: true,
            stage: 'backend',
          });
        }
        setState('error');
      } finally {
        startInFlightRef.current = false;
      }
    },
    [apiBaseUrl, connectDemoWebSocket, mic, startSessionCountdown, worklet],
  );

  const switchToVoice = useCallback(async (): Promise<void> => {
    const active = sessionRef.current;
    if (!active) {
      await startVoiceConversation();
      return;
    }

    setError(null);
    setState('requesting_permission');
    const stream = await mic.requestMicrophone();
    if (!stream) {
      setError(
        mic.error ?? {
          code: 'MIC_PERMISSION_DENIED',
          message: 'Microphone permission was not granted. You can keep using text fallback.',
          recoverable: true,
          stage: 'permission',
        },
      );
      setState('error');
      return;
    }

    setState('connecting');
    if (active.realtime_available) {
      const captureOk = await worklet.startCapture(stream);
      if (captureOk) {
        setTransportMode('realtime');
        worklet.setMuted(isMutedRef.current);
        connectDemoWebSocket(active, languageRef.current);
        return;
      }
    }
    setTransportMode('turn_based');
    setState('listening');
  }, [connectDemoWebSocket, mic, startVoiceConversation, worklet]);

  const toggleTurnRecording = useCallback(async (): Promise<void> => {
    if (!mic.stream) {
      await switchToVoice();
      return;
    }
    if (recorder.isRecording) {
      const payload = await recorder.stopRecording();
      if (payload) {
        await submitVoiceRecording(payload);
      } else {
        setState('listening');
      }
      return;
    }
    if (mic.isMuted) {
      mic.toggleMute();
      isMutedRef.current = false;
    }
    const ok = recorder.startRecording(mic.stream);
    if (ok) {
      setState('user_speaking');
    }
  }, [mic, recorder, submitVoiceRecording, switchToVoice]);

  const sendTextTurn = useCallback(
    async (rawMessage: string, scenarioId?: string): Promise<void> => {
      const cleaned = rawMessage.trim();
      if (!cleaned || textInFlightRef.current) return;
      if (stateRef.current === 'session_expired' || stateRef.current === 'ended') return;

      textInFlightRef.current = true;
      setError(null);
      const prevState = stateRef.current;
      setState('processing');

      try {
        let activeSession = sessionRef.current;
        if (!activeSession) {
          activeSession = await createPublicDemoSession({
            language: languageRef.current,
            voiceProfile: 'logistics_assistant',
            scenario: scenarioId,
            baseUrl: apiBaseUrl,
          });
          setSession(activeSession);
          setTransportMode(mic.hasActiveStream ? transportRef.current : 'text');
          setRemainingSeconds(activeSession.max_session_seconds);
          startSessionCountdown(activeSession.expires_at_epoch);
        }

        const res = await sendDemoTextTurn({
          sessionId: activeSession.session_id,
          demoToken: activeSession.demo_token,
          message: cleaned,
          language: toGeminiLanguageLabel(languageRef.current),
          languageMode: selectionMode,
          baseUrl: apiBaseUrl,
        });

        applyMetadata(res.multilingual);
        setTurnCount(res.turn_count);
        setRemainingSeconds(res.remaining_seconds);
        const nowIso = new Date().toISOString();
        const userEntry: DemoTranscriptMessage = {
          id: `demo-usr-${Date.now()}`,
          role: 'user',
          text: cleaned,
          timestampIso: nowIso,
          language: res.multilingual?.detected_language ?? res.language,
          mixedLanguage: res.multilingual?.mixed_language_detected,
        };
        const aiEntry: DemoTranscriptMessage = {
          id: `demo-ai-${Date.now()}-reply`,
          role: 'assistant',
          text: res.response,
          timestampIso: nowIso,
          language: res.multilingual?.response_language ?? res.language,
          mixedLanguage: res.multilingual?.mixed_language_detected,
          latencyMs: res.latency_ms,
        };
        setMessages((prev) =>
          appendBoundedMessages(appendBoundedMessages(prev, userEntry), aiEntry),
        );
        setState(mic.hasActiveStream ? 'listening' : prevState === 'idle' ? 'idle' : 'listening');
      } catch (err) {
        if (err instanceof VoiceApiError) {
          if (err.code === 'DEMO_SESSION_EXPIRED' || err.statusCode === 410) {
            setState('session_expired');
          } else {
            setState('error');
          }
          setError({
            code: err.code,
            message: err.message,
            recoverable: err.code !== 'DEMO_SESSION_EXPIRED',
            stage: 'backend',
          });
        }
      } finally {
        textInFlightRef.current = false;
      }
    },
    [apiBaseUrl, applyMetadata, mic.hasActiveStream, selectionMode, startSessionCountdown],
  );

  const changeLanguage = useCallback(
    async (next: SelectableLanguageCode): Promise<void> => {
      await selectLanguage(next);
      const active = sessionRef.current;
      if (!active) return;

      if (wsReadyRef.current && clientRef.current) {
        if (next === 'auto') {
          clientRef.current.sendJson({ type: 'language.auto_detect' });
        } else {
          clientRef.current.sendJson({ type: 'language.select', language: next });
        }
      } else {
        try {
          await updatePublicDemoLanguage({
            sessionId: active.session_id,
            demoToken: active.demo_token,
            preferredLanguage: next,
            mode: next === 'auto' ? 'auto' : 'manual',
            baseUrl: apiBaseUrl,
          });
        } catch {
          // Keep selected UI preference cleanly
        }
      }
    },
    [apiBaseUrl, selectLanguage],
  );

  const confirmDetectedLanguage = useCallback(
    async (lang: VoiceLanguageCode): Promise<void> => {
      await changeLanguage(lang);
    },
    [changeLanguage],
  );

  const toggleMute = useCallback((): void => {
    const nextMuted = !mic.isMuted;
    isMutedRef.current = nextMuted;
    mic.toggleMute();
    worklet.setMuted(nextMuted);
    if (wsReadyRef.current && clientRef.current) {
      clientRef.current.sendJson({ type: 'microphone.mute', muted: nextMuted });
    }
  }, [mic, worklet]);

  const interruptAssistant = useCallback((): void => {
    streamingAudio.cancelAndClear();
    playback.stop();
    setStreamingAssistantText('');
    if (wsReadyRef.current && clientRef.current) {
      clientRef.current.sendJson({ type: 'assistant.interrupt' });
    }
    setState('interrupted');
    interruptTimerRef.current = window.setTimeout(() => {
      if (stateRef.current === 'interrupted') {
        setState(mic.hasActiveStream ? 'listening' : 'idle');
      }
    }, 500);
  }, [mic.hasActiveStream, playback, streamingAudio]);

  const replayMessageAudio = useCallback(
    async (entry: DemoTranscriptMessage): Promise<void> => {
      if (!entry.audioBase64 || !entry.audioMimeType) return;
      setState('ai_speaking');
      await playback.playFromBase64(entry.audioBase64, entry.audioMimeType);
    },
    [playback],
  );

  const endCall = useCallback((): void => {
    stopActiveMediaAndSocket(true);
    setSession(null);
    setPartialUserText('');
    setStreamingAssistantText('');
    setState('ended');
  }, [stopActiveMediaAndSocket]);

  const resetDemo = useCallback((): void => {
    stopActiveMediaAndSocket(true);
    setSession(null);
    setMessages([]);
    setPartialUserText('');
    setStreamingAssistantText('');
    setTurnCount(0);
    setRemainingSeconds(demoStatus?.max_session_seconds ?? 120);
    setError(null);
    resetLanguageState();
    isMutedRef.current = false;
    setState('idle');
  }, [demoStatus?.max_session_seconds, resetLanguageState, stopActiveMediaAndSocket]);

  const cleanupOnClose = useCallback((): void => {
    stopActiveMediaAndSocket(true);
    setSession(null);
    setPartialUserText('');
    setStreamingAssistantText('');
    setState('idle');
    setError(null);
  }, [stopActiveMediaAndSocket]);

  const maxTurns = session?.max_turns ?? demoStatus?.max_turns ?? 6;
  const maxSessionSeconds = session?.max_session_seconds ?? demoStatus?.max_session_seconds ?? 120;
  const warningThresholdReached =
    session !== null && (remainingSeconds <= 20 || maxTurns - turnCount <= 1);
  const turnLimitReached = session !== null && turnCount >= maxTurns;

  return {
    state,
    transportMode,
    demoStatus,
    statusLoading,
    session,
    language,
    selectionMode,
    activeResponseLanguage,
    detectedLanguage,
    detectedProbability,
    mixedLanguageDetected,
    confirmationRequired,
    unsupportedNotice,
    isMuted: mic.isMuted,
    hasActiveMic: mic.hasActiveStream,
    isTurnRecording: recorder.isRecording,
    recordingElapsedSeconds: recorder.elapsedSeconds,
    partialUserText,
    streamingAssistantText,
    messages,
    turnCount,
    maxTurns,
    remainingSeconds,
    maxSessionSeconds,
    warningThresholdReached,
    turnLimitReached,
    error,
    micAnalyser: worklet.analyserNode ?? mic.analyserNode,
    playbackAnalyser: streamingAudio.analyserNode ?? playback.analyserNode,
    refreshStatus,
    startVoiceConversation,
    switchToVoice,
    toggleTurnRecording,
    sendTextTurn,
    changeLanguage,
    confirmDetectedLanguage,
    toggleMute,
    interruptAssistant,
    replayMessageAudio,
    endCall,
    resetDemo,
    cleanupOnClose,
    clearError: () => setError(null),
  };
}
