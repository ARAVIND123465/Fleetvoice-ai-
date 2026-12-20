import { useCallback, useEffect, useRef, useState } from 'react';
import type { AudioPlaybackState, VoiceErrorInfo } from '../types/voice.types';
import { base64AudioToBlobUrl } from '../utils/audio';

interface UseAudioPlaybackOptions {
  onPlaybackEnded?: () => void;
  onPlaybackError?: (err: VoiceErrorInfo) => void;
}

export interface UseAudioPlaybackReturn {
  playbackState: AudioPlaybackState;
  volume: number;
  hasReplayableAudio: boolean;
  analyserNode: AnalyserNode | null;
  error: VoiceErrorInfo | null;
  playFromBase64: (base64: string, mimeType: string) => Promise<boolean>;
  pause: () => void;
  resume: () => Promise<boolean>;
  replayLast: () => Promise<boolean>;
  stop: () => void;
  setVolume: (value: number) => void;
  clearError: () => void;
}

export function useAudioPlayback(options?: UseAudioPlaybackOptions): UseAudioPlaybackReturn {
  const [playbackState, setPlaybackState] = useState<AudioPlaybackState>('idle');
  const [volume, setVolumeState] = useState<number>(0.9);
  const [hasReplayableAudio, setHasReplayableAudio] = useState<boolean>(false);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);
  const [error, setError] = useState<VoiceErrorInfo | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const lastAudioRef = useRef<{ base64: string; mimeType: string } | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const connectedSourceRef = useRef<boolean>(false);

  const onEndedRef = useRef(options?.onPlaybackEnded);
  const onErrorRef = useRef(options?.onPlaybackError);
  onEndedRef.current = options?.onPlaybackEnded;
  onErrorRef.current = options?.onPlaybackError;

  const revokeObjectUrl = useCallback((): void => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  const ensureAudioElement = useCallback((): HTMLAudioElement => {
    if (audioRef.current) return audioRef.current;

    const audio = new window.Audio();
    audio.volume = volume;

    audio.onplay = () => {
      setError(null);
      setPlaybackState('playing');
    };
    audio.onpause = () => {
      if (!audio.ended && audio.currentTime > 0 && objectUrlRef.current) {
        setPlaybackState('paused');
      }
    };
    audio.onended = () => {
      setPlaybackState('ended');
      revokeObjectUrl();
      onEndedRef.current?.();
    };
    audio.onerror = () => {
      const playErr: VoiceErrorInfo = {
        code: 'AUDIO_PLAYBACK_FAILED',
        message: 'Browser failed to decode or play the AI audio response.',
        recoverable: true,
        stage: 'playback',
      };
      setPlaybackState('error');
      setError(playErr);
      revokeObjectUrl();
      onErrorRef.current?.(playErr);
    };

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx && !connectedSourceRef.current) {
        const ctx = new AudioCtx();
        if (typeof ctx.createMediaElementSource === 'function') {
          const source = ctx.createMediaElementSource(audio);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 128;
          analyser.smoothingTimeConstant = 0.78;
          source.connect(analyser);
          analyser.connect(ctx.destination);
          ctxRef.current = ctx;
          connectedSourceRef.current = true;
          setAnalyserNode(analyser);
        } else {
          void ctx.close().catch(() => undefined);
        }
      }
    } catch {
      // Fallback cleanly to standard HTMLAudioElement playback without analyser
    }

    audioRef.current = audio;
    return audio;
  }, [revokeObjectUrl, volume]);

  const startPlayElement = useCallback(async (audio: HTMLAudioElement): Promise<boolean> => {
    try {
      if (ctxRef.current && ctxRef.current.state === 'suspended') {
        await ctxRef.current.resume().catch(() => undefined);
      }
      await audio.play();
      setPlaybackState('playing');
      return true;
    } catch (err) {
      const name = err instanceof DOMException || err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError') {
        setPlaybackState('blocked');
        setError({
          code: 'AUTOPLAY_BLOCKED',
          message: 'Browser blocked automatic audio playback. Press Play AI Audio below to listen.',
          recoverable: true,
          stage: 'playback',
        });
        return false;
      }
      const failErr: VoiceErrorInfo = {
        code: 'AUDIO_PLAYBACK_FAILED',
        message: 'Unable to start audio playback in this browser.',
        recoverable: true,
        stage: 'playback',
      };
      setPlaybackState('error');
      setError(failErr);
      onErrorRef.current?.(failErr);
      return false;
    }
  }, []);

  const playFromBase64 = useCallback(
    async (base64: string, mimeType: string): Promise<boolean> => {
      setError(null);
      setPlaybackState('loading');
      revokeObjectUrl();

      try {
        const decoded = base64AudioToBlobUrl(base64, mimeType);
        objectUrlRef.current = decoded.url;
        lastAudioRef.current = { base64, mimeType };
        setHasReplayableAudio(true);

        const audio = ensureAudioElement();
        audio.src = decoded.url;
        audio.currentTime = 0;
        audio.volume = volume;
        return await startPlayElement(audio);
      } catch (err) {
        revokeObjectUrl();
        const decodeErr: VoiceErrorInfo = {
          code: 'INVALID_PLAYBACK_AUDIO',
          message:
            err instanceof Error ? err.message : 'Generated audio payload could not be decoded.',
          recoverable: true,
          stage: 'playback',
        };
        setPlaybackState('error');
        setError(decodeErr);
        onErrorRef.current?.(decodeErr);
        return false;
      }
    },
    [ensureAudioElement, revokeObjectUrl, startPlayElement, volume],
  );

  const pause = useCallback((): void => {
    const audio = audioRef.current;
    if (!audio || audio.paused) return;
    audio.pause();
    setPlaybackState('paused');
  }, []);

  const resume = useCallback(async (): Promise<boolean> => {
    const audio = audioRef.current;
    if (!audio || !objectUrlRef.current) {
      if (lastAudioRef.current) {
        return playFromBase64(lastAudioRef.current.base64, lastAudioRef.current.mimeType);
      }
      return false;
    }
    return startPlayElement(audio);
  }, [playFromBase64, startPlayElement]);

  const replayLast = useCallback(async (): Promise<boolean> => {
    if (!lastAudioRef.current) return false;
    return playFromBase64(lastAudioRef.current.base64, lastAudioRef.current.mimeType);
  }, [playFromBase64]);

  const stop = useCallback((): void => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      try {
        audio.currentTime = 0;
        audio.removeAttribute('src');
        if (typeof audio.load === 'function') audio.load();
      } catch {
        // Ignore cleanup errors
      }
    }
    revokeObjectUrl();
    setPlaybackState('idle');
  }, [revokeObjectUrl]);

  const setVolume = useCallback((value: number): void => {
    const clamped = Math.max(0, Math.min(1, value));
    setVolumeState(clamped);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
  }, []);

  const clearError = useCallback((): void => setError(null), []);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.onplay = null;
        audioRef.current.onpause = null;
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
        audioRef.current.pause();
        audioRef.current = null;
      }
      revokeObjectUrl();
      if (ctxRef.current && ctxRef.current.state !== 'closed') {
        void ctxRef.current.close().catch(() => undefined);
        ctxRef.current = null;
      }
    };
  }, [revokeObjectUrl]);

  return {
    playbackState,
    volume,
    hasReplayableAudio,
    analyserNode,
    error,
    playFromBase64,
    pause,
    resume,
    replayLast,
    stop,
    setVolume,
    clearError,
  };
}
