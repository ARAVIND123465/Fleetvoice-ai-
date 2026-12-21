import { FRONTEND_ENV } from '@/config/env';
import { VoiceApiError } from '@/features/voice-ai/services/voiceApi';
import type { LanguageSelectionMode } from '@/features/voice-ai/types/language.types';
import type {
  CreateDemoSessionApiResponse,
  DeleteDemoSessionApiResponse,
  DemoSessionDetailsApiResponse,
  DemoStatusApiResponse,
  DemoTextTurnApiResponse,
  DemoVoiceTurnApiResponse,
  UpdateDemoLanguageApiResponse,
} from '../types/demo.types';

function getBaseUrl(override?: string): string {
  return (override ?? FRONTEND_ENV.apiBaseUrl).replace(/\/+$/, '');
}

async function parseErrorResponse(res: Response, fallbackMessage: string): Promise<VoiceApiError> {
  let code = `HTTP_${res.status}`;
  let message = fallbackMessage;
  try {
    const body = (await res.json()) as { error?: { code?: string; message?: string } };
    if (body.error?.code) code = body.error.code;
    if (body.error?.message) message = body.error.message;
  } catch {
    // Preserve HTTP status code fallback when error payload is non-JSON.
  }
  return new VoiceApiError({ code, message, statusCode: res.status });
}

function handleNetworkFailure(err: unknown): never {
  if (err instanceof VoiceApiError) throw err;
  if (err instanceof DOMException && err.name === 'AbortError') {
    throw new VoiceApiError({
      code: 'REQUEST_CANCELLED',
      message: 'Demo request cancelled.',
      statusCode: 0,
    });
  }
  throw new VoiceApiError({
    code: 'BACKEND_UNREACHABLE',
    message:
      'Could not reach the FleetVoice AI demo service. Check your connection or try text fallback shortly.',
    statusCode: 0,
  });
}

export async function fetchPublicDemoStatus(options?: {
  baseUrl?: string;
  signal?: AbortSignal;
}): Promise<DemoStatusApiResponse> {
  try {
    const res = await fetch(`${getBaseUrl(options?.baseUrl)}/api/v1/demo/status`, {
      method: 'GET',
      signal: options?.signal,
    });
    if (!res.ok) {
      throw await parseErrorResponse(res, 'Could not retrieve public voice demo status.');
    }
    return (await res.json()) as DemoStatusApiResponse;
  } catch (err) {
    handleNetworkFailure(err);
  }
}

export async function createPublicDemoSession(params: {
  language: string;
  voiceProfile?: string;
  scenario?: string;
  baseUrl?: string;
  signal?: AbortSignal;
}): Promise<CreateDemoSessionApiResponse> {
  try {
    const res = await fetch(`${getBaseUrl(params.baseUrl)}/api/v1/demo/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        language: params.language,
        voice_profile: params.voiceProfile ?? 'logistics_assistant',
        scenario: params.scenario ?? null,
      }),
      signal: params.signal,
    });
    if (!res.ok) {
      throw await parseErrorResponse(res, 'Unable to start a public voice demo session right now.');
    }
    return (await res.json()) as CreateDemoSessionApiResponse;
  } catch (err) {
    handleNetworkFailure(err);
  }
}

export async function getPublicDemoSession(params: {
  sessionId: string;
  demoToken: string;
  baseUrl?: string;
  signal?: AbortSignal;
}): Promise<DemoSessionDetailsApiResponse> {
  try {
    const res = await fetch(
      `${getBaseUrl(params.baseUrl)}/api/v1/demo/sessions/${encodeURIComponent(params.sessionId)}`,
      {
        method: 'GET',
        headers: { 'X-Demo-Token': params.demoToken },
        signal: params.signal,
      },
    );
    if (!res.ok) {
      throw await parseErrorResponse(res, 'Could not load public demo session state.');
    }
    return (await res.json()) as DemoSessionDetailsApiResponse;
  } catch (err) {
    handleNetworkFailure(err);
  }
}

export async function updatePublicDemoLanguage(params: {
  sessionId: string;
  demoToken: string;
  preferredLanguage: string;
  mode?: LanguageSelectionMode;
  voiceProfile?: string;
  baseUrl?: string;
  signal?: AbortSignal;
}): Promise<UpdateDemoLanguageApiResponse> {
  try {
    const res = await fetch(
      `${getBaseUrl(params.baseUrl)}/api/v1/demo/sessions/${encodeURIComponent(params.sessionId)}/language`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-Demo-Token': params.demoToken,
        },
        body: JSON.stringify({
          preferred_language: params.preferredLanguage,
          mode: params.mode ?? null,
          voice_profile: params.voiceProfile ?? null,
        }),
        signal: params.signal,
      },
    );
    if (!res.ok) {
      throw await parseErrorResponse(res, 'Could not update conversation language.');
    }
    return (await res.json()) as UpdateDemoLanguageApiResponse;
  } catch (err) {
    handleNetworkFailure(err);
  }
}

export async function sendDemoTextTurn(params: {
  sessionId: string;
  demoToken: string;
  message: string;
  language?: string;
  languageMode?: LanguageSelectionMode;
  baseUrl?: string;
  signal?: AbortSignal;
}): Promise<DemoTextTurnApiResponse> {
  try {
    const res = await fetch(
      `${getBaseUrl(params.baseUrl)}/api/v1/demo/sessions/${encodeURIComponent(params.sessionId)}/text-turn`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Demo-Token': params.demoToken,
        },
        body: JSON.stringify({
          message: params.message,
          language: params.language ?? null,
          language_mode: params.languageMode ?? null,
        }),
        signal: params.signal,
      },
    );
    if (!res.ok) {
      throw await parseErrorResponse(res, 'Could not process text turn in demo session.');
    }
    return (await res.json()) as DemoTextTurnApiResponse;
  } catch (err) {
    handleNetworkFailure(err);
  }
}

export async function sendDemoVoiceTurn(params: {
  sessionId: string;
  demoToken: string;
  audioBlob: Blob;
  filename: string;
  language?: string;
  baseUrl?: string;
  signal?: AbortSignal;
}): Promise<DemoVoiceTurnApiResponse> {
  const form = new FormData();
  form.append('audio', params.audioBlob, params.filename);
  if (params.language && params.language !== 'auto') {
    form.append('language', params.language);
  }

  try {
    const res = await fetch(
      `${getBaseUrl(params.baseUrl)}/api/v1/demo/sessions/${encodeURIComponent(params.sessionId)}/voice-turn`,
      {
        method: 'POST',
        headers: { 'X-Demo-Token': params.demoToken },
        body: form,
        signal: params.signal,
      },
    );
    if (!res.ok) {
      throw await parseErrorResponse(res, 'Could not process demo voice turn.');
    }
    return (await res.json()) as DemoVoiceTurnApiResponse;
  } catch (err) {
    handleNetworkFailure(err);
  }
}

export async function deletePublicDemoSession(params: {
  sessionId: string;
  demoToken: string;
  baseUrl?: string;
}): Promise<DeleteDemoSessionApiResponse | null> {
  try {
    const res = await fetch(
      `${getBaseUrl(params.baseUrl)}/api/v1/demo/sessions/${encodeURIComponent(params.sessionId)}`,
      {
        method: 'DELETE',
        headers: { 'X-Demo-Token': params.demoToken },
        keepalive: true,
      },
    );
    if (!res.ok) return null;
    return (await res.json()) as DeleteDemoSessionApiResponse;
  } catch {
    return null;
  }
}
