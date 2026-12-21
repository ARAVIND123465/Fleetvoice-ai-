import type { SupportedRecordingFormat, VoiceLanguageCode } from '../types/voice.types';

export const MAX_RECORDING_SECONDS = 30;
export const MAX_AUDIO_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MIN_AUDIO_BLOB_BYTES = 64;
export const MAX_DECODED_AUDIO_BYTES = 7 * 1024 * 1024;

const ALLOWED_PLAYBACK_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/wave',
  'audio/x-wav',
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/m4a',
  'audio/aac',
  'audio/pcm',
  'audio/basic',
]);

// Ordered list of MediaRecorder MIME formats accepted by our FastAPI validator & ElevenLabs STT
const CANDIDATE_FORMATS: ReadonlyArray<SupportedRecordingFormat> = [
  {
    mimeType: 'audio/webm;codecs=opus',
    normalizedMime: 'audio/webm',
    extension: 'webm',
    label: 'WebM (Opus)',
  },
  {
    mimeType: 'audio/webm',
    normalizedMime: 'audio/webm',
    extension: 'webm',
    label: 'WebM',
  },
  {
    mimeType: 'audio/ogg;codecs=opus',
    normalizedMime: 'audio/ogg',
    extension: 'ogg',
    label: 'OGG (Opus)',
  },
  {
    mimeType: 'audio/mp4;codecs=mp4a.40.2',
    normalizedMime: 'audio/mp4',
    extension: 'm4a',
    label: 'M4A (AAC)',
  },
  {
    mimeType: 'audio/mp4',
    normalizedMime: 'audio/mp4',
    extension: 'm4a',
    label: 'M4A',
  },
  {
    mimeType: 'audio/wav',
    normalizedMime: 'audio/wav',
    extension: 'wav',
    label: 'WAV',
  },
];

export function isSecureMicrophoneContext(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.isSecureContext) return true;
  const host = window.location?.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

export function selectSupportedRecordingFormat(): SupportedRecordingFormat | null {
  if (typeof window === 'undefined' || typeof window.MediaRecorder === 'undefined') {
    return null;
  }

  const recorderCtor = window.MediaRecorder;
  if (typeof recorderCtor.isTypeSupported !== 'function') {
    return null;
  }

  for (const candidate of CANDIDATE_FORMATS) {
    try {
      if (recorderCtor.isTypeSupported(candidate.mimeType)) {
        return candidate;
      }
    } catch {
      // Ignore browser-specific isTypeSupported quirks
    }
  }
  return null;
}

export function buildAudioFilename(extension: string): string {
  const safeExt = extension.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'webm';
  return `driver-voice-turn.${safeExt}`;
}

export function normalizeBaseMime(mimeType: string): string {
  return mimeType.split(';')[0].trim().toLowerCase();
}

export interface AudioBlobValidationResult {
  ok: boolean;
  code?: string;
  message?: string;
}

export function validateRecordedBlob(
  blob: Blob | null,
  durationSeconds: number,
  maxBytes: number = MAX_AUDIO_UPLOAD_BYTES,
): AudioBlobValidationResult {
  if (!blob || blob.size < MIN_AUDIO_BLOB_BYTES || durationSeconds <= 0.1) {
    return {
      ok: false,
      code: 'EMPTY_RECORDING',
      message: 'Recording was empty or too short. Hold and speak briefly before stopping.',
    };
  }
  if (durationSeconds > MAX_RECORDING_SECONDS + 0.5) {
    return {
      ok: false,
      code: 'AUDIO_DURATION_EXCEEDED',
      message: `Recording exceeds the ${MAX_RECORDING_SECONDS}-second limit.`,
    };
  }
  if (blob.size > maxBytes) {
    return {
      ok: false,
      code: 'AUDIO_TOO_LARGE',
      message: 'Recorded audio exceeds the 10 MB upload limit.',
    };
  }
  return { ok: true };
}

export interface DecodedAudioBlobUrl {
  url: string;
  blob: Blob;
  byteLength: number;
}

export function base64AudioToBlobUrl(
  base64: string,
  mimeType: string,
  maxDecodedBytes: number = MAX_DECODED_AUDIO_BYTES,
): DecodedAudioBlobUrl {
  const baseMime = normalizeBaseMime(mimeType);
  if (!ALLOWED_PLAYBACK_MIMES.has(baseMime)) {
    throw new Error(`Unsupported playback audio MIME type: ${baseMime}`);
  }

  const trimmed = base64.trim();
  if (!trimmed) {
    throw new Error('Generated audio payload is empty.');
  }

  const approxBytes = Math.floor((trimmed.length * 3) / 4);
  if (approxBytes > maxDecodedBytes) {
    throw new Error('Generated audio exceeds client playback size limit.');
  }

  const binary = window.atob(trimmed);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }

  if (bytes.byteLength === 0 || bytes.byteLength > maxDecodedBytes) {
    throw new Error('Decoded audio payload failed size validation.');
  }

  const blob = new Blob([bytes], { type: baseMime });
  const url = URL.createObjectURL(blob);
  return { url, blob, byteLength: bytes.byteLength };
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return window.btoa(binary);
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function toGeminiLanguageLabel(
  code: string,
): 'English' | 'Tamil' | 'Hindi' | 'Kannada' | 'auto' {
  const normalized = code.trim().toLowerCase();
  if (normalized === 'auto') return 'auto';
  if (normalized === 'ta-in' || normalized === 'ta' || normalized === 'tam') return 'Tamil';
  if (normalized === 'hi-in' || normalized === 'hi' || normalized === 'hin') return 'Hindi';
  if (normalized === 'kn-in' || normalized === 'kn' || normalized === 'kan') return 'Kannada';
  return 'English';
}

export function normalizeToSelectableLanguage(code: string): VoiceLanguageCode {
  const normalized = code.trim().toLowerCase();
  if (
    normalized === 'ta-in' ||
    normalized === 'ta' ||
    normalized === 'tam' ||
    normalized === 'tamil'
  ) {
    return 'ta-IN';
  }
  if (
    normalized === 'hi-in' ||
    normalized === 'hi' ||
    normalized === 'hin' ||
    normalized === 'hindi'
  ) {
    return 'hi-IN';
  }
  if (
    normalized === 'kn-in' ||
    normalized === 'kn' ||
    normalized === 'kan' ||
    normalized === 'kannada'
  ) {
    return 'kn-IN';
  }
  return 'en-IN';
}

export function formatLanguageDisplayName(code: string): string {
  const normalized = code.trim().toLowerCase();
  if (normalized === 'auto') return 'Auto Detect';
  if (normalized === 'en-in' || normalized === 'english' || normalized === 'en') return 'English';
  if (normalized === 'ta-in' || normalized === 'tamil' || normalized === 'ta')
    return 'Tamil (தமிழ்)';
  if (normalized === 'hi-in' || normalized === 'hindi' || normalized === 'hi')
    return 'Hindi (हिन्दी)';
  if (normalized === 'kn-in' || normalized === 'kannada' || normalized === 'kn')
    return 'Kannada (ಕನ್ನಡ)';
  return code;
}
