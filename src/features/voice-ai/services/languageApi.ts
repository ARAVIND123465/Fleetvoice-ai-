import { FRONTEND_ENV } from '@/config/env';
import type {
  LanguageSelectionMode,
  LanguagesListApiResponse,
  SelectableLanguageCode,
  UpdateSessionLanguageApiResponse,
} from '../types/language.types';
import { VoiceApiError } from './voiceApi';

function getBaseUrl(override?: string): string {
  return (override ?? FRONTEND_ENV.apiBaseUrl).replace(/\/+$/, '');
}

export async function fetchSupportedLanguages(options?: {
  baseUrl?: string;
  signal?: AbortSignal;
}): Promise<LanguagesListApiResponse | null> {
  const res = await fetch(`${getBaseUrl(options?.baseUrl)}/api/v1/ai/languages`, {
    method: 'GET',
    signal: options?.signal,
  });
  if (!res.ok) {
    throw new VoiceApiError({
      code: `HTTP_${res.status}`,
      message: 'Could not load supported language capabilities from backend.',
      statusCode: res.status,
    });
  }
  const parsed = (await res.json()) as Partial<LanguagesListApiResponse>;
  if (!parsed || !Array.isArray(parsed.languages)) {
    return null;
  }
  return parsed as LanguagesListApiResponse;
}

export async function updateSessionLanguage(params: {
  sessionId: string;
  preferredLanguage: SelectableLanguageCode;
  mode?: LanguageSelectionMode;
  voiceProfile?: string;
  baseUrl?: string;
  signal?: AbortSignal;
}): Promise<UpdateSessionLanguageApiResponse> {
  const res = await fetch(
    `${getBaseUrl(params.baseUrl)}/api/v1/ai/sessions/${encodeURIComponent(params.sessionId)}/language`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        preferred_language: params.preferredLanguage,
        mode: params.mode,
        voice_profile: params.voiceProfile,
      }),
      signal: params.signal,
    },
  );
  if (!res.ok) {
    let code = `HTTP_${res.status}`;
    let message = 'Could not update session language preference.';
    try {
      const errBody = (await res.json()) as { error?: { code?: string; message?: string } };
      if (errBody.error?.code) code = errBody.error.code;
      if (errBody.error?.message) message = errBody.error.message;
    } catch {
      // Preserve clean fallback error message
    }
    throw new VoiceApiError({ code, message, statusCode: res.status });
  }
  return (await res.json()) as UpdateSessionLanguageApiResponse;
}
