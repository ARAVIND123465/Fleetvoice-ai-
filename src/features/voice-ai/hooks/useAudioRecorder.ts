import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SupportedRecordingFormat, VoiceErrorInfo } from '../types/voice.types';
import {
  MAX_RECORDING_SECONDS,
  selectSupportedRecordingFormat,
  validateRecordedBlob,
} from '../utils/audio';

export interface RecordedAudioPayload {
  blob: Blob;
  durationSeconds: number;
  format: SupportedRecordingFormat;
}

interface UseAudioRecorderOptions {
  onAutoStop?: (result: RecordedAudioPayload) => void;
  onRecordError?: (error: VoiceErrorInfo) => void;
}

export interface UseAudioRecorderReturn {
  isRecording: boolean;
  elapsedSeconds: number;
  supportedFormat: SupportedRecordingFormat | null;
  error: VoiceErrorInfo | null;
  startRecording: (stream: MediaStream) => boolean;
  stopRecording: () => Promise<RecordedAudioPayload | null>;
  cancelRecording: () => void;
  clearError: () => void;
}

export function useAudioRecorder(options?: UseAudioRecorderOptions): UseAudioRecorderReturn {
  const supportedFormat = useMemo(() => selectSupportedRecordingFormat(), []);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [error, setError] = useState<VoiceErrorInfo | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const cancelledRef = useRef<boolean>(false);
  const autoStopTriggeredRef = useRef<boolean>(false);
  const pendingStopResolverRef = useRef<((value: RecordedAudioPayload | null) => void) | null>(
    null,
  );

  const onAutoStopRef = useRef(options?.onAutoStop);
  const onRecordErrorRef = useRef(options?.onRecordError);
  onAutoStopRef.current = options?.onAutoStop;
  onRecordErrorRef.current = options?.onRecordError;

  const clearTimer = useCallback((): void => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const finalizeCleanup = useCallback((): void => {
    clearTimer();
    recorderRef.current = null;
    chunksRef.current = [];
    setIsRecording(false);
    setElapsedSeconds(0);
  }, [clearTimer]);

  const stopRecording = useCallback((): Promise<RecordedAudioPayload | null> => {
    const rec = recorderRef.current;
    if (!rec || rec.state === 'inactive') {
      return Promise.resolve(null);
    }

    return new Promise((resolve) => {
      pendingStopResolverRef.current = resolve;
      try {
        if (rec.state === 'recording' && typeof rec.requestData === 'function') {
          rec.requestData();
        }
        rec.stop();
      } catch {
        finalizeCleanup();
        pendingStopResolverRef.current = null;
        resolve(null);
      }
    });
  }, [finalizeCleanup]);

  const cancelRecording = useCallback((): void => {
    cancelledRef.current = true;
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch {
        // Ignore browser state exceptions while cancelling
      }
    }
    const pending = pendingStopResolverRef.current;
    pendingStopResolverRef.current = null;
    finalizeCleanup();
    pending?.(null);
  }, [finalizeCleanup]);

  const startRecording = useCallback(
    (stream: MediaStream): boolean => {
      setError(null);

      if (recorderRef.current && recorderRef.current.state === 'recording') {
        return false;
      }

      if (!supportedFormat || typeof window.MediaRecorder === 'undefined') {
        const formatErr: VoiceErrorInfo = {
          code: 'UNSUPPORTED_RECORDING_FORMAT',
          message:
            'No compatible browser audio recording format (WebM, OGG, M4A/MP4, WAV) was detected. Use text chat below instead.',
          recoverable: false,
          stage: 'recorder',
        };
        setError(formatErr);
        onRecordErrorRef.current?.(formatErr);
        return false;
      }

      try {
        cancelledRef.current = false;
        autoStopTriggeredRef.current = false;
        chunksRef.current = [];

        const recorder = new window.MediaRecorder(stream, {
          mimeType: supportedFormat.mimeType,
        });

        recorder.ondataavailable = (event: BlobEvent) => {
          if (event.data && event.data.size > 0) {
            chunksRef.current.push(event.data);
          }
        };

        recorder.onerror = () => {
          const recErr: VoiceErrorInfo = {
            code: 'RECORDING_FAILED',
            message: 'An error occurred while recording audio. Please try again.',
            recoverable: true,
            stage: 'recorder',
          };
          const pending = pendingStopResolverRef.current;
          pendingStopResolverRef.current = null;
          finalizeCleanup();
          setError(recErr);
          onRecordErrorRef.current?.(recErr);
          pending?.(null);
        };

        recorder.onstop = () => {
          const rawElapsedSec = Math.max(0, (performance.now() - startTimeRef.current) / 1000);
          const wasAutoStop = autoStopTriggeredRef.current;
          const elapsedSec = wasAutoStop
            ? Math.min(rawElapsedSec, MAX_RECORDING_SECONDS)
            : rawElapsedSec;
          const recordedChunks = chunksRef.current;
          const resolver = pendingStopResolverRef.current;
          pendingStopResolverRef.current = null;
          const wasCancelled = cancelledRef.current;

          finalizeCleanup();

          if (wasCancelled) {
            resolver?.(null);
            return;
          }

          const blobType = recordedChunks[0]?.type || supportedFormat.normalizedMime;
          const blob = new Blob(recordedChunks, { type: blobType });
          const check = validateRecordedBlob(blob, elapsedSec);

          if (!check.ok) {
            const valErr: VoiceErrorInfo = {
              code: check.code ?? 'INVALID_RECORDING',
              message: check.message ?? 'Recorded audio could not be submitted.',
              recoverable: true,
              stage: 'recorder',
            };
            setError(valErr);
            onRecordErrorRef.current?.(valErr);
            resolver?.(null);
            return;
          }

          const result: RecordedAudioPayload = {
            blob,
            durationSeconds: Number(elapsedSec.toFixed(2)),
            format: supportedFormat,
          };

          if (resolver) {
            resolver(result);
          } else if (wasAutoStop) {
            onAutoStopRef.current?.(result);
          }
        };

        recorderRef.current = recorder;
        startTimeRef.current = performance.now();
        setElapsedSeconds(0);
        setIsRecording(true);
        recorder.start(250);

        timerRef.current = window.setInterval(() => {
          const secs = (performance.now() - startTimeRef.current) / 1000;
          setElapsedSeconds(Math.min(MAX_RECORDING_SECONDS, Math.floor(secs)));
          if (secs >= MAX_RECORDING_SECONDS && !autoStopTriggeredRef.current) {
            autoStopTriggeredRef.current = true;
            const active = recorderRef.current;
            if (active && active.state === 'recording') {
              try {
                active.stop();
              } catch {
                // Ignore if already stopping
              }
            }
          }
        }, 200);

        return true;
      } catch {
        finalizeCleanup();
        const startErr: VoiceErrorInfo = {
          code: 'RECORDER_INIT_FAILED',
          message: 'Failed to start browser audio recorder. Check microphone permissions.',
          recoverable: true,
          stage: 'recorder',
        };
        setError(startErr);
        onRecordErrorRef.current?.(startErr);
        return false;
      }
    },
    [finalizeCleanup, supportedFormat],
  );

  const clearError = useCallback((): void => setError(null), []);

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      const rec = recorderRef.current;
      if (rec && rec.state !== 'inactive') {
        try {
          rec.stop();
        } catch {
          // Ignore unmount stop errors
        }
      }
      clearTimer();
    };
  }, [clearTimer]);

  return {
    isRecording,
    elapsedSeconds,
    supportedFormat,
    error,
    startRecording,
    stopRecording,
    cancelRecording,
    clearError,
  };
}
