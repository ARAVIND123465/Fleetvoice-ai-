import { FRONTEND_ENV } from '@/config/env';
import type {
  BackendHealthStatus,
  GeminiChatLanguage,
  TextChatApiResponse,
  VoiceConverseApiResponse,
  VoicesListApiResponse,
} from '../types/voice.types';
import { normalizeBaseMime } from '../utils/audio';

export class VoiceApiError extends Error {
  readonly code: string;
  readonly statusCode: number;
  readonly preservedTranscript?: string;
  readonly preservedLanguage?: string;

  constructor(params: {
    code: string;
    message: string;
    statusCode: number;
    preservedTranscript?: string;
    preservedLanguage?: string;
  }) {
    super(params.message);
    this.name = 'VoiceApiError';
    this.code = params.code;
    this.statusCode = params.statusCode;
    this.preservedTranscript = params.preservedTranscript;
    this.preservedLanguage = params.preservedLanguage;
  }
}

interface BackendErrorEnvelope {
  error?: {
    code?: string;
    message?: string;
    details?: Array<{ transcript?: string; language?: string }>;
  };
}

function getBaseUrl(override?: string): string {
  return (override ?? FRONTEND_ENV.apiBaseUrl).replace(/\/+$/, '');
}

function createMergedAbortController(
  externalSignal?: AbortSignal,
  timeoutMs: number = 45000,
): { signal: AbortSignal; cleanup: () => void; didTimeout: () => boolean } {
  const controller = new AbortController();
  let timedOut = false;

  const timerId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = (): void => {
    controller.abort();
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      window.clearTimeout(timerId);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    },
  };
}

function mapFriendlyApiError(
  statusCode: number,
  code: string,
  backendMessage: string,
  details?: Array<{ transcript?: string; language?: string }>,
): VoiceApiError {
  const firstDetail = Array.isArray(details) && details.length > 0 ? details[0] : undefined;

  const friendlyByCode: Record<string, string> = {
    STT_CREDITS_EXHAUSTED:
      'Speech service credits on the backend account are exhausted. You can retry later or use text chat.',
    TTS_CREDITS_EXHAUSTED:
      'Voice synthesis credits are exhausted on the backend account. Text reply remains available.',
    STT_NOT_CONFIGURED: 'Speech-to-Text credentials are not configured on the backend server yet.',
    TTS_NOT_CONFIGURED:
      'Text-to-Speech credentials or voice ID are not configured on the backend server.',
    LLM_NOT_CONFIGURED: 'Gemini AI credentials are not configured on the backend server yet.',
    LLM_QUOTA_EXCEEDED: 'Gemini AI usage quota has been temporarily reached.',
    STT_RATE_LIMIT_EXCEEDED: 'Too many speech requests right now. Please wait a moment and retry.',
    TTS_RATE_LIMIT_EXCEEDED: 'Too many audio synthesis requests right now. Please wait briefly.',
    RATE_LIMIT_EXCEEDED: 'Too many requests in a short window. Please wait a moment.',
    AUDIO_DURATION_EXCEEDED: 'Uploaded audio exceeds the 30-second backend limit.',
    AUDIO_TOO_LARGE: 'Uploaded audio exceeds the 10 MB backend limit.',
    UNSUPPORTED_AUDIO_FORMAT:
      'Your browser audio format was rejected by the backend. Try switching browsers or using text chat.',
    EMPTY_TRANSCRIPTION:
      'No clear speech was detected in the recording. Please try speaking again.',
  };

  return new VoiceApiError({
    code,
    message: friendlyByCode[code] ?? backendMessage,
    statusCode,
    preservedTranscript: firstDetail?.transcript,
    preservedLanguage: firstDetail?.language,
  });
}

async function parseErrorResponse(res: Response): Promise<VoiceApiError> {
  try {
    const json = (await res.json()) as BackendErrorEnvelope;
    const code = json?.error?.code ?? `HTTP_${res.status}`;
    const message = json?.error?.message ?? `Request failed (${res.status}).`;
    return mapFriendlyApiError(res.status, code, message, json?.error?.details);
  } catch {
    return new VoiceApiError({
      code: `HTTP_${res.status}`,
      message: `Backend returned unexpected status (${res.status}).`,
      statusCode: res.status,
    });
  }
}

function handleFetchException(err: unknown, didTimeout: boolean): never {
  if (err instanceof VoiceApiError) throw err;
  if (err instanceof DOMException && err.name === 'AbortError') {
    if (didTimeout) {
      throw new VoiceApiError({
        code: 'REQUEST_TIMEOUT',
        message: 'The voice request timed out before the server responded.',
        statusCode: 504,
      });
    }
    throw new VoiceApiError({
      code: 'REQUEST_CANCELLED',
      message: 'Voice request was cancelled.',
      statusCode: 0,
    });
  }
  throw new VoiceApiError({
    code: 'NETWORK_UNAVAILABLE',
    message:
      'Could not reach the FleetVoice backend server. Check that FastAPI is running on the configured URL.',
    statusCode: 0,
  });
}

export async function fetchVoiceBackendHealth(options?: {
  baseUrl?: string;
  signal?: AbortSignal;
}): Promise<BackendHealthStatus> {
  const { signal, didTimeout, cleanup } = createMergedAbortController(options?.signal, 10000);
  try {
    const res = await fetch(`${getBaseUrl(options?.baseUrl)}/api/v1/health`, {
      method: 'GET',
      signal,
    });
    if (!res.ok) throw await parseErrorResponse(res);
    return (await res.json()) as BackendHealthStatus;
  } catch (err) {
    return handleFetchException(err, didTimeout());
  } finally {
    cleanup();
  }
}

export async function fetchVoiceProfiles(options?: {
  baseUrl?: string;
  signal?: AbortSignal;
}): Promise<VoicesListApiResponse> {
  const { signal, didTimeout, cleanup } = createMergedAbortController(options?.signal, 10000);
  try {
    const res = await fetch(`${getBaseUrl(options?.baseUrl)}/api/v1/ai/speech/voices`, {
      method: 'GET',
      signal,
    });
    if (!res.ok) throw await parseErrorResponse(res);
    return (await res.json()) as VoicesListApiResponse;
  } catch (err) {
    return handleFetchException(err, didTimeout());
  } finally {
    cleanup();
  }
}

export interface ConverseVoiceParams {
  audioBlob: Blob;
  filename: string;
  language?: string;
  sessionId?: string | null;
  voiceProfile?: string | null;
  baseUrl?: string;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export async function converseWithVoiceBackend(
  params: ConverseVoiceParams,
): Promise<VoiceConverseApiResponse> {
  const { signal, didTimeout, cleanup } = createMergedAbortController(
    params.signal,
    params.timeoutMs ?? 45000,
  );
  try {
    const formData = new FormData();
    formData.append('audio', params.audioBlob, params.filename);
    if (params.language) formData.append('language', params.language);
    if (params.sessionId) formData.append('session_id', params.sessionId);
    if (params.voiceProfile) formData.append('voice_profile', params.voiceProfile);

    const res = await fetch(`${getBaseUrl(params.baseUrl)}/api/v1/ai/speech/converse`, {
      method: 'POST',
      body: formData,
      signal,
    });
    if (!res.ok) throw await parseErrorResponse(res);
    return (await res.json()) as VoiceConverseApiResponse;
  } catch (err) {
    return handleFetchException(err, didTimeout());
  } finally {
    cleanup();
  }
}

export interface SynthesizeSpeechParams {
  text: string;
  language: string;
  voiceProfile?: string | null;
  baseUrl?: string;
  signal?: AbortSignal;
}

export async function synthesizeSpeechAudio(
  params: SynthesizeSpeechParams,
): Promise<{ base64: string; mimeType: string }> {
  const { signal, didTimeout, cleanup } = createMergedAbortController(params.signal, 35000);
  try {
    const body: Record<string, string> = {
      text: params.text,
      language: params.language,
    };
    if (params.voiceProfile) {
      body.voice_profile = params.voiceProfile;
    }

    const res = await fetch(`${getBaseUrl(params.baseUrl)}/api/v1/ai/speech/synthesize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    });
    if (!res.ok) throw await parseErrorResponse(res);

    const buffer = await res.arrayBuffer();
    if (buffer.byteLength === 0) {
      throw new VoiceApiError({
        code: 'INVALID_GENERATED_AUDIO',
        message: 'Backend returned empty audio data.',
        statusCode: 502,
      });
    }
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    const base64 = window.btoa(binary);
    const contentType = normalizeBaseMime(res.headers.get('content-type') || 'audio/mpeg');
    return { base64, mimeType: contentType };
  } catch (err) {
    return handleFetchException(err, didTimeout());
  } finally {
    cleanup();
  }
}

export async function sendTextChatTurn(params: {
  message: string;
  language: GeminiChatLanguage | 'auto';
  languageMode?: 'auto' | 'manual';
  sessionId?: string | null;
  baseUrl?: string;
  signal?: AbortSignal;
}): Promise<TextChatApiResponse> {
  const { signal, didTimeout, cleanup } = createMergedAbortController(params.signal, 35000);
  try {
    const payload: Record<string, string> = {
      message: params.message,
      language: params.language,
    };
    if (params.languageMode) {
      payload.language_mode = params.languageMode;
    }
    if (params.sessionId) {
      payload.session_id = params.sessionId;
    }
    const res = await fetch(`${getBaseUrl(params.baseUrl)}/api/v1/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    });
    if (!res.ok) throw await parseErrorResponse(res);
    return (await res.json()) as TextChatApiResponse;
  } catch (err) {
    return handleFetchException(err, didTimeout());
  } finally {
    cleanup();
  }
}

export async function resetVoiceSession(
  sessionId: string,
  options?: { baseUrl?: string; signal?: AbortSignal },
): Promise<void> {
  const { signal, cleanup } = createMergedAbortController(options?.signal, 5000);
  try {
    await fetch(
      `${getBaseUrl(options?.baseUrl)}/api/v1/ai/sessions/${encodeURIComponent(sessionId)}`,
      {
        method: 'DELETE',
        signal,
      },
    );
  } catch {
    // Non-fatal cleanup: client state resets regardless of network availability
  } finally {
    cleanup();
  }
}
