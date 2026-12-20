import { useCallback, useEffect, useRef, useState } from 'react';
import type { MicrophonePermissionState, VoiceErrorInfo } from '../types/voice.types';
import { isSecureMicrophoneContext } from '../utils/audio';

interface UseMicrophoneOptions {
  onUnexpectedDisconnect?: (err: VoiceErrorInfo) => void;
}

export interface UseMicrophoneReturn {
  permissionState: MicrophonePermissionState;
  isMuted: boolean;
  hasActiveStream: boolean;
  stream: MediaStream | null;
  analyserNode: AnalyserNode | null;
  error: VoiceErrorInfo | null;
  requestMicrophone: () => Promise<MediaStream | null>;
  toggleMute: () => void;
  stopMicrophone: () => void;
  clearError: () => void;
}

function mapMediaDeviceError(err: unknown): {
  permission: MicrophonePermissionState;
  error: VoiceErrorInfo;
} {
  const name = err instanceof DOMException || err instanceof Error ? err.name : 'UnknownError';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
    return {
      permission: 'denied',
      error: {
        code: 'MIC_PERMISSION_DENIED',
        message:
          'Microphone permission was denied. Enable microphone access in your browser site settings or continue with text chat.',
        recoverable: true,
        stage: 'permission',
      },
    };
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return {
      permission: 'unavailable',
      error: {
        code: 'MIC_UNAVAILABLE',
        message:
          'No microphone input device was found. Connect a microphone or use text chat instead.',
        recoverable: true,
        stage: 'permission',
      },
    };
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return {
      permission: 'in_use',
      error: {
        code: 'MIC_IN_USE',
        message:
          'Your microphone appears to be busy or locked by another application. Close other audio apps and retry.',
        recoverable: true,
        stage: 'permission',
      },
    };
  }
  return {
    permission: 'unavailable',
    error: {
      code: 'MIC_ACCESS_FAILED',
      message: 'Could not initialize the microphone on this device.',
      recoverable: true,
      stage: 'permission',
    },
  };
}

export function useMicrophone(options?: UseMicrophoneOptions): UseMicrophoneReturn {
  const [permissionState, setPermissionState] = useState<MicrophonePermissionState>('prompt');
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);
  const [error, setError] = useState<VoiceErrorInfo | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const onDisconnectRef = useRef(options?.onUnexpectedDisconnect);
  onDisconnectRef.current = options?.onUnexpectedDisconnect;

  const teardownStream = useCallback((nextPermission?: MicrophonePermissionState): void => {
    const activeStream = streamRef.current;
    if (activeStream) {
      activeStream.getTracks().forEach((track) => {
        track.onended = null;
        track.stop();
      });
      streamRef.current = null;
    }

    const ctx = audioCtxRef.current;
    if (ctx) {
      audioCtxRef.current = null;
      if (typeof ctx.close === 'function' && ctx.state !== 'closed') {
        void ctx.close().catch(() => undefined);
      }
    }

    setStream(null);
    setAnalyserNode(null);
    setIsMuted(false);
    if (nextPermission) {
      setPermissionState(nextPermission);
    }
  }, []);

  const stopMicrophone = useCallback((): void => {
    teardownStream('prompt');
  }, [teardownStream]);

  const attachAudioAnalyser = useCallback((mediaStream: MediaStream): AnalyserNode | null => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        void ctx.resume().catch(() => undefined);
      }
      const source = ctx.createMediaStreamSource(mediaStream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.75;
      // Never connect analyser to ctx.destination to avoid live mic echo feedback
      source.connect(analyser);
      audioCtxRef.current = ctx;
      return analyser;
    } catch {
      return null;
    }
  }, []);

  const requestMicrophone = useCallback(async (): Promise<MediaStream | null> => {
    setError(null);

    if (!isSecureMicrophoneContext()) {
      const err: VoiceErrorInfo = {
        code: 'INSECURE_CONTEXT',
        message: 'Microphone access requires HTTPS or localhost.',
        recoverable: false,
        stage: 'permission',
      };
      setPermissionState('insecure_context');
      setError(err);
      return null;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      const err: VoiceErrorInfo = {
        code: 'BROWSER_UNSUPPORTED',
        message:
          'This browser does not support microphone capture (MediaDevices API). You can continue with text chat.',
        recoverable: false,
        stage: 'permission',
      };
      setPermissionState('unsupported');
      setError(err);
      return null;
    }

    if (streamRef.current) {
      const liveTracks = streamRef.current.getAudioTracks().filter((t) => t.readyState === 'live');
      if (liveTracks.length > 0) {
        setPermissionState('granted');
        return streamRef.current;
      }
      teardownStream();
    }

    try {
      const acquired = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      streamRef.current = acquired;
      acquired.getAudioTracks().forEach((track) => {
        track.enabled = true;
        track.onended = () => {
          const disconnectErr: VoiceErrorInfo = {
            code: 'MIC_DISCONNECTED',
            message:
              'Microphone was disconnected or stopped externally. Reconnect and grant access to resume.',
            recoverable: true,
            stage: 'permission',
          };
          teardownStream('disconnected');
          setError(disconnectErr);
          onDisconnectRef.current?.(disconnectErr);
        };
      });

      const analyser = attachAudioAnalyser(acquired);
      setAnalyserNode(analyser);
      setStream(acquired);
      setIsMuted(false);
      setPermissionState('granted');
      return acquired;
    } catch (err) {
      const mapped = mapMediaDeviceError(err);
      teardownStream(mapped.permission);
      setError(mapped.error);
      return null;
    }
  }, [attachAudioAnalyser, teardownStream]);

  const toggleMute = useCallback((): void => {
    const active = streamRef.current;
    if (!active) return;
    setIsMuted((prev) => {
      const next = !prev;
      active.getAudioTracks().forEach((track) => {
        track.enabled = !next;
      });
      return next;
    });
  }, []);

  const clearError = useCallback((): void => setError(null), []);

  useEffect(() => () => teardownStream(), [teardownStream]);

  return {
    permissionState,
    isMuted,
    hasActiveStream: Boolean(stream),
    stream,
    analyserNode,
    error,
    requestMicrophone,
    toggleMute,
    stopMicrophone,
    clearError,
  };
}
