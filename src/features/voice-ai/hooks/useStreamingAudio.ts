import { useCallback, useEffect, useRef, useState } from 'react';
import type { VoiceErrorInfo } from '../types/voice.types';
import { type ParsedStreamingAudioFrame, pcm16BytesToFloat32 } from '../utils/pcm';

const MAX_COMPRESSED_STREAM_BYTES = 5 * 1024 * 1024;

export interface StreamingAudioStartParams {
  audioStreamId: number;
  outputFormat: string;
  mimeType: string;
  sampleRate: number;
  turnCommittedPerfMs?: number | null;
}

interface UseStreamingAudioOptions {
  onFirstPlayback?: (audioStreamId: number, clientTimeToPlaybackMs: number) => void;
  onPlaybackComplete?: (audioStreamId: number) => void;
  onPlaybackError?: (err: VoiceErrorInfo) => void;
}

export interface UseStreamingAudioReturn {
  isPlaying: boolean;
  volume: number;
  underrunCount: number;
  analyserNode: AnalyserNode | null;
  startStream: (params: StreamingAudioStartParams) => void;
  enqueueFrame: (frame: ParsedStreamingAudioFrame) => void;
  markStreamEnded: (audioStreamId: number) => void;
  cancelAndClear: () => void;
  setVolume: (val: number) => void;
}

export function useStreamingAudio(options?: UseStreamingAudioOptions): UseStreamingAudioReturn {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [volume, setVolumeState] = useState<number>(0.9);
  const [underrunCount, setUnderrunCount] = useState<number>(0);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);

  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextPlayTimeRef = useRef<number>(0);

  const activeStreamIdRef = useRef<number | null>(null);
  const streamMetaRef = useRef<StreamingAudioStartParams | null>(null);
  const streamEndedRef = useRef<boolean>(false);
  const firstPlayedRef = useRef<boolean>(false);

  const compressedChunksRef = useRef<Uint8Array[]>([]);
  const compressedBytesRef = useRef<number>(0);
  const compressedAudioElRef = useRef<HTMLAudioElement | null>(null);
  const compressedUrlRef = useRef<string | null>(null);

  const onFirstRef = useRef(options?.onFirstPlayback);
  const onCompleteRef = useRef(options?.onPlaybackComplete);
  const onErrorRef = useRef(options?.onPlaybackError);
  onFirstRef.current = options?.onFirstPlayback;
  onCompleteRef.current = options?.onPlaybackComplete;
  onErrorRef.current = options?.onPlaybackError;

  const ensureAudioGraph = useCallback((): AudioContext | null => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      if (!ctxRef.current || ctxRef.current.state === 'closed') {
        const ctx = new AudioCtx();
        const gain = ctx.createGain();
        gain.gain.value = volume;

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.78;

        gain.connect(analyser);
        analyser.connect(ctx.destination);

        ctxRef.current = ctx;
        gainRef.current = gain;
        setAnalyserNode(analyser);
      }

      if (ctxRef.current.state === 'suspended' && typeof ctxRef.current.resume === 'function') {
        void ctxRef.current.resume().catch(() => undefined);
      }
      return ctxRef.current;
    } catch {
      return null;
    }
  }, [volume]);

  const revokeCompressedUrl = useCallback((): void => {
    if (compressedUrlRef.current) {
      URL.revokeObjectURL(compressedUrlRef.current);
      compressedUrlRef.current = null;
    }
  }, []);

  const cancelAndClear = useCallback((): void => {
    activeStreamIdRef.current = null;
    streamMetaRef.current = null;
    streamEndedRef.current = false;
    firstPlayedRef.current = false;
    nextPlayTimeRef.current = 0;

    activeSourcesRef.current.forEach((src) => {
      src.onended = null;
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Source already stopped
      }
    });
    activeSourcesRef.current.clear();

    compressedChunksRef.current = [];
    compressedBytesRef.current = 0;

    if (compressedAudioElRef.current) {
      compressedAudioElRef.current.onended = null;
      compressedAudioElRef.current.onerror = null;
      compressedAudioElRef.current.pause();
      compressedAudioElRef.current = null;
    }
    revokeCompressedUrl();
    setIsPlaying(false);
  }, [revokeCompressedUrl]);

  const startStream = useCallback(
    (params: StreamingAudioStartParams): void => {
      cancelAndClear();
      activeStreamIdRef.current = params.audioStreamId;
      streamMetaRef.current = params;
      streamEndedRef.current = false;
      firstPlayedRef.current = false;
      ensureAudioGraph();
    },
    [cancelAndClear, ensureAudioGraph],
  );

  const enqueueFrame = useCallback(
    (frame: ParsedStreamingAudioFrame): void => {
      if (
        activeStreamIdRef.current === null ||
        frame.audioStreamId !== activeStreamIdRef.current ||
        !streamMetaRef.current
      ) {
        // Discard stale frames from interrupted/previous turns cleanly
        return;
      }

      const meta = streamMetaRef.current;
      const isPcm = meta.outputFormat.toLowerCase().startsWith('pcm_');

      if (!isPcm) {
        // Never attempt per-chunk decodeAudioData on arbitrary compressed MP3 fragments
        if (compressedBytesRef.current + frame.payload.byteLength > MAX_COMPRESSED_STREAM_BYTES) {
          cancelAndClear();
          onErrorRef.current?.({
            code: 'GENERATED_AUDIO_TOO_LARGE',
            message: 'Streamed compressed audio exceeded bounded client buffer limit.',
            recoverable: true,
            stage: 'playback',
          });
          return;
        }
        compressedChunksRef.current.push(new Uint8Array(frame.payload));
        compressedBytesRef.current += frame.payload.byteLength;
        return;
      }

      const ctx = ensureAudioGraph();
      const gain = gainRef.current;
      if (!ctx || !gain) return;

      const float32 = pcm16BytesToFloat32(frame.payload);
      if (float32.length === 0) return;

      const buffer = ctx.createBuffer(1, float32.length, meta.sampleRate || 16000);
      buffer.copyToChannel(float32, 0);

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(gain);

      const now = ctx.currentTime;
      if (
        firstPlayedRef.current &&
        nextPlayTimeRef.current > 0 &&
        now > nextPlayTimeRef.current + 0.025
      ) {
        setUnderrunCount((c) => c + 1);
      }

      const scheduleAt = Math.max(now + 0.01, nextPlayTimeRef.current);
      nextPlayTimeRef.current = scheduleAt + buffer.duration;
      activeSourcesRef.current.add(src);
      setIsPlaying(true);

      if (!firstPlayedRef.current) {
        firstPlayedRef.current = true;
        const playbackMs =
          meta.turnCommittedPerfMs != null
            ? Math.max(1, Math.round(performance.now() - meta.turnCommittedPerfMs))
            : 1;
        onFirstRef.current?.(frame.audioStreamId, playbackMs);
      }

      src.onended = () => {
        activeSourcesRef.current.delete(src);
        src.disconnect();
        if (
          activeStreamIdRef.current === frame.audioStreamId &&
          streamEndedRef.current &&
          activeSourcesRef.current.size === 0
        ) {
          activeStreamIdRef.current = null;
          setIsPlaying(false);
          onCompleteRef.current?.(frame.audioStreamId);
        }
      };

      src.start(scheduleAt);
    },
    [cancelAndClear, ensureAudioGraph],
  );

  const markStreamEnded = useCallback(
    (audioStreamId: number): void => {
      if (activeStreamIdRef.current !== audioStreamId || !streamMetaRef.current) {
        return;
      }

      streamEndedRef.current = true;
      const meta = streamMetaRef.current;
      const isPcm = meta.outputFormat.toLowerCase().startsWith('pcm_');

      if (isPcm) {
        if (activeSourcesRef.current.size === 0) {
          activeStreamIdRef.current = null;
          setIsPlaying(false);
          onCompleteRef.current?.(audioStreamId);
        }
        return;
      }

      // Compressed fallback: play complete buffered turn once cleanly
      const total = compressedBytesRef.current;
      if (total === 0) {
        activeStreamIdRef.current = null;
        setIsPlaying(false);
        onCompleteRef.current?.(audioStreamId);
        return;
      }

      const merged = new Uint8Array(total);
      let offset = 0;
      for (const part of compressedChunksRef.current) {
        merged.set(part, offset);
        offset += part.byteLength;
      }
      compressedChunksRef.current = [];
      compressedBytesRef.current = 0;

      revokeCompressedUrl();
      const blob = new Blob([merged], { type: meta.mimeType || 'audio/mpeg' });
      const url = URL.createObjectURL(blob);
      compressedUrlRef.current = url;

      const el = new window.Audio(url);
      el.volume = volume;
      compressedAudioElRef.current = el;
      setIsPlaying(true);

      el.onended = () => {
        revokeCompressedUrl();
        compressedAudioElRef.current = null;
        if (activeStreamIdRef.current === audioStreamId) {
          activeStreamIdRef.current = null;
          setIsPlaying(false);
          onCompleteRef.current?.(audioStreamId);
        }
      };
      el.onerror = () => {
        revokeCompressedUrl();
        compressedAudioElRef.current = null;
        activeStreamIdRef.current = null;
        setIsPlaying(false);
        onErrorRef.current?.({
          code: 'AUDIO_PLAYBACK_FAILED',
          message: 'Failed to play streamed audio response.',
          recoverable: true,
          stage: 'playback',
        });
      };

      void el.play().catch(() => {
        activeStreamIdRef.current = null;
        setIsPlaying(false);
        onCompleteRef.current?.(audioStreamId);
      });
    },
    [revokeCompressedUrl, volume],
  );

  const setVolume = useCallback((val: number): void => {
    const clamped = Math.max(0, Math.min(1, val));
    setVolumeState(clamped);
    if (gainRef.current) {
      gainRef.current.gain.value = clamped;
    }
    if (compressedAudioElRef.current) {
      compressedAudioElRef.current.volume = clamped;
    }
  }, []);

  useEffect(() => {
    return () => {
      cancelAndClear();
      if (ctxRef.current && ctxRef.current.state !== 'closed') {
        void ctxRef.current.close().catch(() => undefined);
        ctxRef.current = null;
      }
    };
  }, [cancelAndClear]);

  return {
    isPlaying,
    volume,
    underrunCount,
    analyserNode,
    startStream,
    enqueueFrame,
    markStreamEnded,
    cancelAndClear,
    setVolume,
  };
}
