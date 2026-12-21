import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RealtimeVoiceConversation } from '@/features/voice-ai/components/RealtimeVoiceConversation';
import { VoiceConversation } from '@/features/voice-ai/components/VoiceConversation';

class FakeWebSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;
  static instances: FakeWebSocket[] = [];

  readyState = FakeWebSocket.OPEN;
  binaryType = 'arraybuffer';
  bufferedAmount = 0;
  onopen: (() => void) | null = null;
  onmessage: ((ev: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  onclose: ((ev: { code: number; reason: string }) => void) | null = null;
  sentJson: Array<Record<string, unknown>> = [];

  constructor(readonly url: string) {
    FakeWebSocket.instances.push(this);
    queueMicrotask(() => this.onopen?.());
  }

  send(data: unknown): void {
    if (typeof data === 'string') {
      this.sentJson.push(JSON.parse(data) as Record<string, unknown>);
    }
  }

  close(code: number = 1000, reason: string = ''): void {
    this.readyState = FakeWebSocket.CLOSED;
    this.onclose?.({ code, reason });
  }

  emitServerJson(payload: Record<string, unknown>): void {
    this.onmessage?.({ data: JSON.stringify(payload) });
  }
}

function makeLanguagesPayload(
  kannadaStatus: 'ready_unverified' | 'text_only' = 'ready_unverified',
) {
  return {
    default_language: 'en-IN',
    auto_language_detection: true,
    code_switching_enabled: true,
    language_switch_confirmation: true,
    realtime_multilingual_mode: true,
    stt_model: 'scribe_v3',
    realtime_stt_model: 'scribe_v3_live',
    tts_model: 'eleven_flash_v2_5',
    multilingual_tts_model: 'eleven_v3',
    languages: [
      {
        code: 'en-IN',
        display_name: 'English',
        native_name: 'English',
        llm_name: 'English',
        provider_codes: {
          application_code: 'en-IN',
          stt_code: 'eng',
          realtime_stt_code: 'en',
          tts_code: 'en',
        },
        supported_stt_models: ['scribe_v3', 'scribe_v3_live'],
        supported_tts_models: ['eleven_v3', 'eleven_flash_v2_5'],
        voice_profiles: ['logistics_assistant'],
        availability_status: 'ready_unverified',
        fallback_behavior: 'Respond cleanly in English.',
        unicode_script: 'Latin',
      },
      {
        code: 'ta-IN',
        display_name: 'Tamil',
        native_name: 'தமிழ்',
        llm_name: 'Tamil',
        provider_codes: {
          application_code: 'ta-IN',
          stt_code: 'tam',
          realtime_stt_code: 'ta',
          tts_code: 'ta',
        },
        supported_stt_models: ['scribe_v3', 'scribe_v3_live'],
        supported_tts_models: ['eleven_v3', 'eleven_flash_v2_5'],
        voice_profiles: ['logistics_assistant'],
        availability_status: 'ready_unverified',
        fallback_behavior: 'Respond cleanly in Tamil.',
        unicode_script: 'Tamil',
      },
      {
        code: 'hi-IN',
        display_name: 'Hindi',
        native_name: 'हिन्दी',
        llm_name: 'Hindi',
        provider_codes: {
          application_code: 'hi-IN',
          stt_code: 'hin',
          realtime_stt_code: 'hi',
          tts_code: 'hi',
        },
        supported_stt_models: ['scribe_v3', 'scribe_v3_live'],
        supported_tts_models: ['eleven_v3', 'eleven_flash_v2_5'],
        voice_profiles: ['logistics_assistant'],
        availability_status: 'ready_unverified',
        fallback_behavior: 'Respond cleanly in Hindi.',
        unicode_script: 'Devanagari',
      },
      {
        code: 'kn-IN',
        display_name: 'Kannada',
        native_name: 'ಕನ್ನಡ',
        llm_name: 'Kannada',
        provider_codes: {
          application_code: 'kn-IN',
          stt_code: 'kan',
          realtime_stt_code: 'kn',
          tts_code: 'kn',
        },
        supported_stt_models: ['scribe_v3', 'scribe_v3_live'],
        supported_tts_models: ['eleven_v3'],
        voice_profiles: ['logistics_assistant'],
        availability_status: kannadaStatus,
        fallback_behavior: 'Streaming model omits kn-IN; route via eleven_v3 or text fallback.',
        unicode_script: 'Kannada',
      },
    ],
  };
}

describe('AI Task 06 — Multilingual Voice Intelligence, Language Detection & UI', () => {
  let fetchSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    FakeWebSocket.instances = [];

    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      writable: true,
      configurable: true,
      value: () => ({ clearRect: vi.fn(), fillRect: vi.fn(), fillStyle: '' }),
    });

    Object.defineProperty(window, 'isSecureContext', {
      writable: true,
      configurable: true,
      value: true,
    });

    const fakeTrack = { enabled: true, readyState: 'live', onended: null, stop: vi.fn() };
    const fakeStream = {
      getTracks: () => [fakeTrack],
      getAudioTracks: () => [fakeTrack],
    } as unknown as MediaStream;
    Object.defineProperty(navigator, 'mediaDevices', {
      writable: true,
      configurable: true,
      value: { getUserMedia: vi.fn().mockResolvedValue(fakeStream) },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders Auto Detect + EN/TA/HI/KN, displays detected/mixed badges, switches language preserving history, and surfaces text-only warnings', async () => {
    const user = userEvent.setup();
    const patchCalls: Array<{ url: string; body: Record<string, unknown> }> = [];
    let chatTurn = 0;

    fetchSpy = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('/api/v1/health')) {
        return new Response(
          JSON.stringify({
            status: 'healthy',
            service: 'FleetVoice AI API',
            version: '0.1.0',
            environment: 'development',
            llm_provider: {
              provider: 'gemini',
              model: 'gemini-2.5-flash',
              configured: true,
              connectivity_verified: false,
              status: 'configured_unverified',
            },
            stt_provider: {
              provider: 'elevenlabs',
              model: 'scribe_v3',
              configured: true,
              connectivity_verified: false,
              status: 'configured_unverified',
            },
            tts_provider: {
              provider: 'elevenlabs',
              model: 'eleven_flash_v2_5',
              output_format: 'mp3_44100_128',
              configured: true,
              voice_configured: true,
              connectivity_verified: false,
              status: 'configured_unverified',
            },
          }),
          { status: 200 },
        );
      }
      if (url.endsWith('/api/v1/ai/speech/voices')) {
        return new Response(
          JSON.stringify({
            provider: 'elevenlabs',
            model: 'eleven_flash_v2_5',
            voices: [
              {
                profile_id: 'logistics_assistant',
                display_name: 'Professional Logistics Assistant',
                description: 'Logistics voice',
                supported_languages: ['en-IN', 'ta-IN', 'hi-IN'],
                availability: 'available',
              },
            ],
          }),
          { status: 200 },
        );
      }
      if (url.endsWith('/api/v1/ai/languages')) {
        return new Response(JSON.stringify(makeLanguagesPayload('text_only')), { status: 200 });
      }
      if (url.includes('/api/v1/ai/sessions/') && url.endsWith('/language')) {
        patchCalls.push({
          url,
          body: JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>,
        });
        return new Response(
          JSON.stringify({
            session_id: 'sess_multi_01',
            preferred_language: 'kn-IN',
            language_mode: 'manual',
            supported: true,
            voice_available: false,
            tts_model: 'eleven_flash_v2_5',
            streaming_supported: false,
            limitation_note:
              'Speech synthesis unavailable for kn-IN on eleven_flash_v2_5; using text reply.',
          }),
          { status: 200 },
        );
      }
      if (url.endsWith('/api/v1/ai/chat')) {
        chatTurn += 1;
        if (chatTurn === 1) {
          return new Response(
            JSON.stringify({
              session_id: 'sess_multi_01',
              response: 'வண்டி பாதுகாப்பாக நிறுத்தப்பட்டுள்ளதா? SHP-4812 சேலம் விபரம் பதிவானது.',
              language: 'Tamil',
              model: 'gemini-2.5-flash',
              latency_ms: 95,
              multilingual: {
                detected_language: 'ta-IN',
                preferred_language: 'ta-IN',
                response_language: 'ta-IN',
                language_source: 'text_script_hint',
                language_mode: 'auto',
                language_switch_requested: true,
                language_confirmation_required: false,
                mixed_language_detected: true,
                detected_language_probability: null,
                preserved_identifiers: ['SHP-4812'],
              },
              disclaimer: 'Simulated guidance only.',
            }),
            { status: 200 },
          );
        }
        return new Response(
          JSON.stringify({
            session_id: 'sess_multi_01',
            response: 'Continuing SHP-4812 in English. Share your highway landmark.',
            language: 'English',
            model: 'gemini-2.5-flash',
            latency_ms: 82,
            multilingual: {
              detected_language: 'en-IN',
              preferred_language: 'en-IN',
              response_language: 'en-IN',
              language_source: 'explicit_command',
              language_mode: 'manual',
              language_switch_requested: true,
              language_confirmation_required: false,
              mixed_language_detected: false,
              detected_language_probability: null,
              preserved_identifiers: ['SHP-4812'],
            },
            disclaimer: 'Simulated guidance only.',
          }),
          { status: 200 },
        );
      }
      return new Response('{}', { status: 200 });
    });
    vi.stubGlobal('fetch', fetchSpy);

    render(<VoiceConversation apiBaseUrl="http://localhost:8000" />);

    // Verify all 5 required language buttons appear
    expect(await screen.findByRole('button', { name: 'Auto Detect' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'English' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'தமிழ்' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'हिन्दी' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'ಕನ್ನಡ' })).toBeInTheDocument();

    // Switch to Auto Detect and send mixed Tamil-English utterance
    await user.click(screen.getByRole('button', { name: 'Auto Detect' }));
    expect(screen.getByText(/Auto Detect Active/i)).toBeInTheDocument();

    const input = screen.getByLabelText(/Send logistics text fallback message/i);
    await user.type(input, 'என்னோட truck Salem பக்கத்துல SHP-4812 breakdown ஆயிடுச்சு.');
    await user.click(screen.getByRole('button', { name: /Send Text/i }));

    expect(
      await screen.findByText(/வண்டி பாதுகாப்பாக நிறுத்தப்பட்டுள்ளதா\? SHP-4812/i),
    ).toBeInTheDocument();
    expect(screen.getByTestId('detected-language-badge')).toHaveTextContent(/Tamil \(தமிழ்\)/);
    expect(screen.getByTestId('mixed-language-badge')).toBeInTheDocument();

    // Switch language mid-conversation via text command -> preserves previous Tamil message!
    await user.type(input, 'Please speak in English.');
    await user.click(screen.getByRole('button', { name: /Send Text/i }));

    expect(await screen.findByText(/Continuing SHP-4812 in English/i)).toBeInTheDocument();
    expect(
      screen.getByText(/என்னோட truck Salem பக்கத்துல SHP-4812 breakdown ஆயிடுச்சு\./),
    ).toBeInTheDocument();

    // Selecting Kannada on active session triggers PATCH /sessions/{id}/language & displays voice note
    await user.click(screen.getByRole('button', { name: 'ಕನ್ನಡ' }));
    await waitFor(() => expect(patchCalls).toHaveLength(1));
    expect(patchCalls[0].url).toContain('/api/v1/ai/sessions/sess_multi_01/language');
    expect(patchCalls[0].body.preferred_language).toBe('kn-IN');
    expect(await screen.findByRole('alert')).toHaveTextContent(/kn-IN/i);

    // Resetting session clears detected/mixed/warning badges
    await user.click(screen.getByRole('button', { name: /Reset Session/i }));
    await waitFor(() => {
      expect(screen.queryByTestId('detected-language-badge')).not.toBeInTheDocument();
      expect(screen.queryByTestId('mixed-language-badge')).not.toBeInTheDocument();
    });
  });

  it('handles realtime WS language.detected, confirmation_required, language.unsupported, and language.select', async () => {
    const user = userEvent.setup();

    class FakeAudioWorkletNode {
      port = { onmessage: null, postMessage: vi.fn() };
      disconnect = vi.fn();
    }
    class FakeAudioContext {
      sampleRate = 16000;
      currentTime = 0;
      state = 'running';
      audioWorklet = { addModule: vi.fn().mockResolvedValue(undefined) };
      destination = {};
      close = vi.fn().mockResolvedValue(undefined);
      resume = vi.fn().mockResolvedValue(undefined);
      createMediaStreamSource = () => ({ connect: vi.fn(), disconnect: vi.fn() });
      createAnalyser = () => ({
        fftSize: 128,
        smoothingTimeConstant: 0.75,
        frequencyBinCount: 64,
        getByteFrequencyData: vi.fn(),
        connect: vi.fn(),
        disconnect: vi.fn(),
      });
      createGain = () => ({ gain: { value: 1 }, connect: vi.fn(), disconnect: vi.fn() });
    }

    Object.defineProperty(window, 'AudioContext', {
      writable: true,
      configurable: true,
      value: FakeAudioContext,
    });
    Object.defineProperty(window, 'AudioWorkletNode', {
      writable: true,
      configurable: true,
      value: FakeAudioWorkletNode,
    });
    Object.defineProperty(window, 'WebSocket', {
      writable: true,
      configurable: true,
      value: FakeWebSocket,
    });

    fetchSpy = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('/api/v1/ai/voice/realtime/status')) {
        return new Response(
          JSON.stringify({
            enabled: true,
            status: 'ready_unverified',
            stt_model: 'scribe_v3_live',
            tts_model: 'eleven_v3',
            audio_format: 'pcm_16000',
            tts_output_format: 'pcm_16000',
            active_sessions: 0,
            max_concurrent_sessions: 1,
            daily_audio_seconds_used: 0,
            daily_audio_seconds_budget: 1800,
            daily_characters_used: 0,
            daily_character_budget: 4000,
          }),
          { status: 200 },
        );
      }
      if (url.endsWith('/api/v1/ai/voice/realtime/token')) {
        return new Response(
          JSON.stringify({
            token: 'hdr.sig',
            realtime_session_id: 'rt_multi_01',
            websocket_path: '/api/v1/ai/voice/realtime',
            expires_in_seconds: 120,
            stt_model: 'scribe_v3_live',
            tts_model: 'eleven_v3',
            audio_format: 'pcm_16000',
            tts_output_format: 'pcm_16000',
            commit_strategy: 'vad',
            vad_silence_threshold_seconds: 1.5,
            max_session_seconds: 120,
            max_turns: 6,
          }),
          { status: 200 },
        );
      }
      if (url.endsWith('/api/v1/ai/languages')) {
        return new Response(JSON.stringify(makeLanguagesPayload('ready_unverified')), {
          status: 200,
        });
      }
      return new Response(JSON.stringify({ voices: [] }), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchSpy);

    const { unmount } = render(<RealtimeVoiceConversation apiBaseUrl="http://localhost:8000" />);

    await screen.findByText(/Ready/i);
    await user.click(screen.getByRole('button', { name: 'Auto Detect' }));
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /Start Realtime Session/i }));

    await waitFor(() => expect(FakeWebSocket.instances).toHaveLength(1));
    const ws = FakeWebSocket.instances[0];

    act(() => {
      ws.emitServerJson({
        type: 'session.ready',
        session_id: 'rt_multi_01',
        seq: 1,
        timestamp_ms: Date.now(),
        turn_id: 'turn_0001',
        state: 'listening',
        language: 'en-IN',
        language_mode: 'auto',
        voice_profile: 'logistics_assistant',
        audio_format: 'pcm_16000',
        tts_output_format: 'pcm_16000',
        stt_model: 'scribe_v3_live',
        tts_model: 'eleven_v3',
        max_turns: 6,
        max_session_seconds: 120,
        max_turn_seconds: 30,
        silence_threshold_seconds: 1.5,
      });
    });

    // Server detects Hindi + low confidence confirmation prompt
    act(() => {
      ws.emitServerJson({
        type: 'language.detected',
        session_id: 'rt_multi_01',
        seq: 2,
        timestamp_ms: Date.now(),
        detected_language: 'hi-IN',
        confidence: 'low',
        mixed_language_detected: true,
        source: 'stt_detected',
        language_probability: 0.45,
        is_final: true,
      });
      ws.emitServerJson({
        type: 'language.confirmation_required',
        session_id: 'rt_multi_01',
        seq: 3,
        timestamp_ms: Date.now(),
        detected_language: 'hi-IN',
        current_language: 'en-IN',
        reason: 'low_confidence_detection',
        suggested_languages: ['en-IN', 'ta-IN', 'hi-IN', 'kn-IN'],
      });
    });

    expect(screen.getByTestId('detected-language-badge')).toHaveTextContent(
      /Hindi \(हिन्दी\) \(45%\)/,
    );
    await user.click(screen.getByRole('button', { name: /Confirm Hindi/i }));
    expect(ws.sentJson.some((m) => m.type === 'language.select' && m.language === 'hi-IN')).toBe(
      true,
    );

    // Clicking Auto Detect emits language.auto_detect cleanly
    await user.click(screen.getByRole('button', { name: 'Auto Detect' }));
    expect(ws.sentJson.some((m) => m.type === 'language.auto_detect' && m.enabled === true)).toBe(
      true,
    );

    // Unsupported language event renders clear accessible notice
    act(() => {
      ws.emitServerJson({
        type: 'language.unsupported',
        session_id: 'rt_multi_01',
        seq: 4,
        timestamp_ms: Date.now(),
        requested_language: 'French',
        active_language: 'hi-IN',
        supported_languages: ['en-IN', 'ta-IN', 'hi-IN', 'kn-IN'],
        reason: 'requested_language_not_supported',
      });
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(/French/i);

    unmount();
  });
});
