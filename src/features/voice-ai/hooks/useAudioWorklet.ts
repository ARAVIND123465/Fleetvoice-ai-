import { useCallback, useEffect, useRef, useState } from 'react';
import type { VoiceErrorInfo } from '../types/voice.types';
import { float32ToPcm16Bytes, resampleFloat32ToMono } from '../utils/pcm';

interface UseAudioWorkletOptions {
  targetSampleRate?: number;
  chunkMs?: number;
  onPcmChunk: (bytes: Uint8Array) => void;
  onError?: (err: VoiceErrorInfo) => void;
}

export interface UseAudioWorkletReturn {
  isCapturing: boolean;
  analyserNode: AnalyserNode | null;
  activeSampleRate: number | null;
  usingWorklet: boolean;
  startCapture: (stream: MediaStream) => Promise<boolean>;
  stopCapture: () => void;
  setMuted: (muted: boolean) => void;
  setPaused: (paused: boolean) => void;
}

export function useAudioWorklet(options: UseAudioWorkletOptions): UseAudioWorkletReturn {
  const targetSampleRate = options.targetSampleRate ?? 16000;
  const chunkMs = options.chunkMs ?? 100;

  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);
  const [activeSampleRate, setActiveSampleRate] = useState<number | null>(null);
  const [usingWorklet, setUsingWorklet] = useState<boolean>(true);

  const ctxRef = useRef<AudioContext | null>(null);
  const workletNodeRef = useRef<AudioWorkletNode | null>(null);
  const scriptNodeRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const mutedRef = useRef<boolean>(false);
  const pausedRef = useRef<boolean>(false);

  const onChunkRef = useRef(options.onPcmChunk);
  const onErrorRef = useRef(options.onError);
  onChunkRef.current = options.onPcmChunk;
  onErrorRef.current = options.onError;

  const stopCapture = useCallback((): void => {
    if (workletNodeRef.current) {
      workletNodeRef.current.port.onmessage = null;
      workletNodeRef.current.disconnect();
      workletNodeRef.current = null;
    }
    if (scriptNodeRef.current) {
      scriptNodeRef.current.onaudioprocess = null;
      scriptNodeRef.current.disconnect();
      scriptNodeRef.current = null;
    }
    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }
    if (ctxRef.current) {
      const ctx = ctxRef.current;
      ctxRef.current = null;
      if (typeof ctx.close === 'function' && ctx.state !== 'closed') {
        void ctx.close().catch(() => undefined);
      }
    }
    setAnalyserNode(null);
    setActiveSampleRate(null);
    setIsCapturing(false);
  }, []);

  const setMuted = useCallback((muted: boolean): void => {
    mutedRef.current = muted;
    workletNodeRef.current?.port.postMessage({ type: 'mute', muted });
  }, []);

  const setPaused = useCallback((paused: boolean): void => {
    pausedRef.current = paused;
    workletNodeRef.current?.port.postMessage({ type: 'pause', paused });
  }, []);

  const startCapture = useCallback(
    async (stream: MediaStream): Promise<boolean> => {
      stopCapture();

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        onErrorRef.current?.({
          code: 'WEBAUDIO_UNSUPPORTED',
          message: 'Web Audio API is unavailable in this browser.',
          recoverable: false,
          stage: 'recorder',
        });
        return false;
      }

      try {
        const ctx = new AudioCtx({ sampleRate: targetSampleRate });
        ctxRef.current = ctx;
        if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
          await ctx.resume().catch(() => undefined);
        }

        const source = ctx.createMediaStreamSource(stream);
        sourceRef.current = source;

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.75;
        // Connect mic -> analyser ONLY (never to destination to prevent acoustic echo)
        source.connect(analyser);
        setAnalyserNode(analyser);
        setActiveSampleRate(ctx.sampleRate);

        const supportsWorklet =
          typeof AudioWorkletNode !== 'undefined' &&
          Boolean(ctx.audioWorklet && typeof ctx.audioWorklet.addModule === 'function');

        if (supportsWorklet) {
          await ctx.audioWorklet.addModule('/audio-worklets/pcm-processor.js');
          const node = new AudioWorkletNode(ctx, 'fleetvoice-pcm-processor', {
            numberOfInputs: 1,
            numberOfOutputs: 0,
            processorOptions: {
              targetSampleRate,
              chunkMs,
            },
          });
          node.port.onmessage = (event: MessageEvent<{ type?: string; buffer?: ArrayBuffer }>) => {
            if (mutedRef.current || pausedRef.current) return;
            if (event.data?.type === 'pcm16' && event.data.buffer instanceof ArrayBuffer) {
              onChunkRef.current(new Uint8Array(event.data.buffer));
            }
          };
          source.connect(node);
          workletNodeRef.current = node;
          setUsingWorklet(true);
        } else if (typeof ctx.createScriptProcessor === 'function') {
          // Legacy browser fallback resampling directly to 16kHz signed PCM16 LE
          const scriptNode = ctx.createScriptProcessor(2048, 1, 1);
          scriptNode.onaudioprocess = (ev: AudioProcessingEvent) => {
            if (mutedRef.current || pausedRef.current) return;
            const channel = ev.inputBuffer.getChannelData(0);
            const resampled = resampleFloat32ToMono(channel, ctx.sampleRate, targetSampleRate);
            onChunkRef.current(float32ToPcm16Bytes(resampled));
          };
          source.connect(scriptNode);
          scriptNodeRef.current = scriptNode;
          setUsingWorklet(false);
        } else {
          throw new Error('No real-time audio capture processor available in this browser.');
        }

        setIsCapturing(true);
        return true;
      } catch {
        stopCapture();
        onErrorRef.current?.({
          code: 'AUDIO_WORKLET_FAILED',
          message:
            'Could not initialize real-time browser PCM audio capture. Switch to Turn-Based fallback below.',
          recoverable: true,
          stage: 'recorder',
        });
        return false;
      }
    },
    [chunkMs, stopCapture, targetSampleRate],
  );

  useEffect(() => () => stopCapture(), [stopCapture]);

  return {
    isCapturing,
    analyserNode,
    activeSampleRate,
    usingWorklet,
    startCapture,
    stopCapture,
    setMuted,
    setPaused,
  };
}
