import { FRONTEND_ENV } from '@/config/env';
import type {
  RealtimeStatusApiResponse,
  RealtimeTokenApiResponse,
  ServerRealtimeEvent,
} from '../types/realtime.types';
import {
  type ParsedStreamingAudioFrame,
  parseFva1AudioFrame,
  toWebSocketBaseUrl,
} from '../utils/pcm';
import { VoiceApiError } from './voiceApi';

const MAX_WS_BUFFERED_BYTES = 256 * 1024;

function getBaseUrl(override?: string): string {
  return (override ?? FRONTEND_ENV.apiBaseUrl).replace(/\/+$/, '');
}

export async function fetchRealtimeStatus(options?: {
  baseUrl?: string;
  signal?: AbortSignal;
}): Promise<RealtimeStatusApiResponse> {
  const res = await fetch(`${getBaseUrl(options?.baseUrl)}/api/v1/ai/voice/realtime/status`, {
    method: 'GET',
    signal: options?.signal,
  });
  if (!res.ok) {
    throw new VoiceApiError({
      code: `HTTP_${res.status}`,
      message: 'Could not read real-time voice capability status.',
      statusCode: res.status,
    });
  }
  return (await res.json()) as RealtimeStatusApiResponse;
}

export async function requestRealtimeToken(params: {
  language: string;
  voiceProfile: string;
  baseUrl?: string;
  signal?: AbortSignal;
}): Promise<RealtimeTokenApiResponse> {
  const res = await fetch(`${getBaseUrl(params.baseUrl)}/api/v1/ai/voice/realtime/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      language: params.language,
      voice_profile: params.voiceProfile,
    }),
    signal: params.signal,
  });
  if (!res.ok) {
    let code = `HTTP_${res.status}`;
    let message = 'Could not authorize real-time voice session.';
    try {
      const data = (await res.json()) as { error?: { code?: string; message?: string } };
      if (data.error?.code) code = data.error.code;
      if (data.error?.message) message = data.error.message;
    } catch {
      // Ignore parse error
    }
    throw new VoiceApiError({ code, message, statusCode: res.status });
  }
  return (await res.json()) as RealtimeTokenApiResponse;
}

export interface RealtimeClientCallbacks {
  onOpen?: (connectMs: number) => void;
  onEvent: (event: ServerRealtimeEvent) => void;
  onAudioFrame: (frame: ParsedStreamingAudioFrame) => void;
  onClose?: (code: number, reason: string) => void;
  onError?: (err: VoiceApiError) => void;
}

export class RealtimeWebSocketClient {
  private ws: WebSocket | null = null;
  private heartbeatId: number | null = null;
  private readonly callbacks: RealtimeClientCallbacks;
  private closedByClient = false;

  constructor(callbacks: RealtimeClientCallbacks) {
    this.callbacks = callbacks;
  }

  connect(params: {
    tokenInfo: Pick<RealtimeTokenApiResponse, 'token' | 'websocket_path'>;
    language: string;
    voiceProfile: string;
    sessionId?: string;
    baseUrl?: string;
  }): void {
    this.close();
    this.closedByClient = false;

    const wsBase = toWebSocketBaseUrl(getBaseUrl(params.baseUrl));
    const qs = new URLSearchParams({
      token: params.tokenInfo.token,
      language: params.language,
      voice_profile: params.voiceProfile,
    });
    if (params.sessionId) {
      qs.set('session_id', params.sessionId);
    }
    const url = `${wsBase}${params.tokenInfo.websocket_path}?${qs.toString()}`;
    const startMs = performance.now();

    const ws = new window.WebSocket(url);
    ws.binaryType = 'arraybuffer';
    this.ws = ws;

    ws.onopen = () => {
      const connectMs = Math.max(1, Math.round(performance.now() - startMs));
      this.callbacks.onOpen?.(connectMs);
      this.sendJson({
        type: 'session.start',
        language: params.language,
        voice_profile: params.voiceProfile,
      });
      this.heartbeatId = window.setInterval(() => {
        this.sendJson({ type: 'ping', ts: Date.now() });
      }, 10000);
    };

    ws.onmessage = (event: MessageEvent) => {
      if (event.data instanceof ArrayBuffer) {
        const parsed = parseFva1AudioFrame(event.data);
        if (parsed) {
          this.callbacks.onAudioFrame(parsed);
        }
        return;
      }

      if (typeof event.data === 'string') {
        try {
          const parsed = JSON.parse(event.data) as ServerRealtimeEvent;
          if (parsed && typeof parsed.type === 'string') {
            this.callbacks.onEvent(parsed);
          }
        } catch {
          // Ignore unparseable server message cleanly
        }
      }
    };

    ws.onerror = () => {
      if (!this.closedByClient) {
        this.callbacks.onError?.(
          new VoiceApiError({
            code: 'WS_CONNECTION_ERROR',
            message: 'Real-time WebSocket connection encountered an interruption.',
            statusCode: 0,
          }),
        );
      }
    };

    ws.onclose = (ev: CloseEvent) => {
      this.clearHeartbeat();
      this.ws = null;
      this.callbacks.onClose?.(ev.code, ev.reason || '');
    };
  }

  private clearHeartbeat(): void {
    if (this.heartbeatId !== null) {
      window.clearInterval(this.heartbeatId);
      this.heartbeatId = null;
    }
  }

  sendJson(payload: Record<string, unknown>): void {
    if (!this.ws || this.ws.readyState !== window.WebSocket.OPEN) return;
    this.ws.send(JSON.stringify(payload));
  }

  sendAudioBytes(pcmBytes: Uint8Array): boolean {
    if (!this.ws || this.ws.readyState !== window.WebSocket.OPEN) return false;
    // Backpressure guard: drop frame cleanly rather than blowing memory queue
    if (this.ws.bufferedAmount > MAX_WS_BUFFERED_BYTES) {
      return false;
    }
    this.ws.send(pcmBytes.buffer);
    return true;
  }

  close(): void {
    this.closedByClient = true;
    this.clearHeartbeat();
    const active = this.ws;
    this.ws = null;
    if (active) {
      try {
        if (
          active.readyState === window.WebSocket.OPEN ||
          active.readyState === window.WebSocket.CONNECTING
        ) {
          active.close(1000, 'Client terminated session');
        }
      } catch {
        // Ignore close errors cleanly
      }
    }
  }
}
