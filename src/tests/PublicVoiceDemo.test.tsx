import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FinalCTA } from '@/components/FinalCTA/FinalCTA';
import { Hero } from '@/components/Hero/Hero';
import { PublicVoiceDemoProvider } from '@/components/common/PublicVoiceDemoContext';
import { VoiceDemoDialog } from '@/features/public-voice-demo/components/VoiceDemoDialog';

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

function buildStatusResponse(overrides: Record<string, unknown> = {}) {
  return {
    enabled: true,
    status: 'ready_unverified',
    llm_configured: true,
    stt_configured: true,
    tts_configured: true,
    realtime_available: true,
    turn_based_available: true,
    text_fallback_available: true,
    stt_model: 'scribe_v2',
    realtime_stt_model: 'scribe_v2_realtime',
    tts_model: 'eleven_flash_v2_5',
    audio_format: 'pcm_16000',
    max_session_seconds: 120,
    max_turns: 6,
    max_turn_seconds: 30,
    idle_timeout_seconds: 20,
    active_sessions: 0,
    max_concurrent_sessions: 1,
    daily_sessions_used: 0,
    daily_session_limit: 20,
    supported_languages: ['auto', 'en-IN', 'ta-IN', 'hi-IN', 'kn-IN'],
    ...overrides,
  };
}

function buildCreatedSessionResponse(overrides: Record<string, unknown> = {}) {
  const now = Math.floor(Date.now() / 1000);
  return {
    session_id: 'demo_test_sess_1',
    demo_token: 'demo_tok_abc123',
    token_expires_in_seconds: 180,
    created_at_epoch: now,
    expires_at_epoch: now + 120,
    max_session_seconds: 120,
    max_turns: 6,
    max_turn_seconds: 30,
    idle_timeout_seconds: 20,
    language_preference: 'auto',
    language_mode: 'auto',
    voice_profile: 'logistics_assistant',
    realtime_available: true,
    turn_based_available: true,
    text_fallback_available: true,
    websocket_path: '/api/v1/demo/voice',
    disclaimer: 'Public FleetVoice AI interactive demonstration only.',
    ...overrides,
  };
}

describe("AI Task 07 — Public Let's Talk Voice AI Demo Integration", () => {
  let trackStopSpy: ReturnType<typeof vi.fn>;
  let getUserMediaSpy: ReturnType<typeof vi.fn>;
  let fetchSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    FakeWebSocket.instances = [];

    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      writable: true,
      configurable: true,
      value: () => ({ clearRect: vi.fn(), fillRect: vi.fn(), fillStyle: '' }),
    });

    trackStopSpy = vi.fn();
    const fakeTrack = { enabled: true, readyState: 'live', onended: null, stop: trackStopSpy };
    const fakeStream = {
      getTracks: () => [fakeTrack],
      getAudioTracks: () => [fakeTrack],
    };

    getUserMediaSpy = vi.fn().mockResolvedValue(fakeStream);
    Object.defineProperty(navigator, 'mediaDevices', {
      writable: true,
      configurable: true,
      value: { getUserMedia: getUserMediaSpy },
    });

    Object.defineProperty(window, 'isSecureContext', {
      writable: true,
      configurable: true,
      value: true,
    });
    class FakeAudioContext {
      state = 'running';
      sampleRate = 16000;
      audioWorklet = {
        addModule: vi.fn().mockRejectedValue(new Error('Fallback to ScriptProcessor')),
      };
      createAnalyser = vi.fn(() => ({
        fftSize: 128,
        smoothingTimeConstant: 0.78,
        frequencyBinCount: 64,
        getByteFrequencyData: vi.fn(),
        connect: vi.fn(),
      }));
      createMediaStreamSource = vi.fn(() => ({ connect: vi.fn(), disconnect: vi.fn() }));
      createScriptProcessor = vi.fn(() => ({
        connect: vi.fn(),
        disconnect: vi.fn(),
        onaudioprocess: null,
      }));
      createGain = vi.fn(() => ({ gain: { value: 0.9 }, connect: vi.fn() }));
      destination = {};
      async resume(): Promise<void> {
        return undefined;
      }
      async close(): Promise<void> {
        this.state = 'closed';
      }
    }

    vi.stubGlobal('AudioContext', FakeAudioContext);
    vi.stubGlobal('WebSocket', FakeWebSocket);

    fetchSpy = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      const method = init?.method ?? 'GET';

      if (url.endsWith('/api/v1/demo/status')) {
        return new Response(JSON.stringify(buildStatusResponse()), { status: 200 });
      }
      if (url.endsWith('/api/v1/demo/sessions') && method === 'POST') {
        return new Response(JSON.stringify(buildCreatedSessionResponse()), { status: 200 });
      }
      if (url.includes('/text-turn') && method === 'POST') {
        const parsed = JSON.parse(String(init?.body ?? '{}')) as {
          message: string;
          language?: string;
        };
        return new Response(
          JSON.stringify({
            session_id: 'demo_test_sess_1',
            response:
              parsed.language === 'Tamil'
                ? 'Vanakkam! Please confirm your vehicle is safely parked near Salem.'
                : 'Thank you for reporting that delay or breakdown. Please confirm your vehicle is safely parked.',
            language: parsed.language === 'Tamil' ? 'Tamil' : 'English',
            model: 'gemini-2.5-flash',
            latency_ms: 145,
            turn_count: 1,
            max_turns: 6,
            remaining_seconds: 115,
            multilingual: {
              detected_language: 'en-IN',
              response_language: parsed.language === 'Tamil' ? 'ta-IN' : 'en-IN',
              language_mode: 'manual',
              mixed_language_detected: false,
              language_switch_requested: false,
              language_confirmation_required: false,
              voice_available: true,
            },
            disclaimer: 'Public demonstration guidance only.',
          }),
          { status: 200 },
        );
      }
      if (url.includes('/language') && method === 'PATCH') {
        const parsed = JSON.parse(String(init?.body ?? '{}')) as {
          preferred_language: string;
        };
        return new Response(
          JSON.stringify({
            session_id: 'demo_test_sess_1',
            preferred_language: parsed.preferred_language,
            mode: 'manual',
            voice_profile: 'logistics_assistant',
            supported: true,
            message: 'Updated language.',
          }),
          { status: 200 },
        );
      }
      if (url.includes('/api/v1/demo/sessions/') && method === 'DELETE') {
        return new Response(
          JSON.stringify({
            session_id: 'demo_test_sess_1',
            closed: true,
            message: 'Session closed.',
          }),
          { status: 200 },
        );
      }
      return new Response('{}', { status: 404 });
    });

    vi.stubGlobal('fetch', fetchSpy);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("Let's Talk CTA opens VoiceDemoDialog without registration and never touches microphone on page load", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <PublicVoiceDemoProvider>
          <Routes>
            <Route
              path="/"
              element={
                <>
                  <Hero />
                  <FinalCTA />
                </>
              }
            />
          </Routes>
        </PublicVoiceDemoProvider>
      </MemoryRouter>,
    );

    expect(getUserMediaSpy).not.toHaveBeenCalled();

    const letsTalkButtons = screen.getAllByRole('button', { name: /let's talk/i });
    expect(letsTalkButtons.length).toBeGreaterThanOrEqual(2);

    await user.click(letsTalkButtons[0]);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText(/Temporary Voice Session & Road Safety/i)).toBeInTheDocument();
    });

    expect(getUserMediaSpy).not.toHaveBeenCalled();
  });

  it('starts realtime voice conversation on consent, streams transcript, mutes, interrupts AI & cleans up on End Call', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();

    render(<VoiceDemoDialog open={true} onOpenChange={onOpenChange} />);

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/api/v1/demo/status'),
        expect.objectContaining({ method: 'GET' }),
      );
    });

    await user.click(screen.getByRole('button', { name: /start voice conversation/i }));

    await waitFor(() => {
      expect(getUserMediaSpy).toHaveBeenCalledTimes(1);
      expect(FakeWebSocket.instances).toHaveLength(1);
    });

    const ws = FakeWebSocket.instances[0];
    expect(ws.url).toContain('/api/v1/demo/voice');
    expect(ws.url).toContain('session_id=demo_test_sess_1');
    expect(ws.url).toContain('token=demo_tok_abc123');

    act(() => {
      ws.emitServerJson({
        type: 'session.ready',
        session_id: 'demo_test_sess_1',
        seq: 1,
        timestamp_ms: Date.now(),
        state: 'listening',
        language: 'auto',
        voice_profile: 'logistics_assistant',
        audio_format: 'pcm_16000',
        tts_output_format: 'mp3_44100_128',
        stt_model: 'scribe_v2_realtime',
        tts_model: 'eleven_flash_v2_5',
        max_turns: 6,
        max_session_seconds: 120,
        max_turn_seconds: 30,
        silence_threshold_seconds: 1.5,
      });
    });

    expect(screen.getByRole('status')).toHaveTextContent('Listening');

    await user.click(screen.getByRole('button', { name: /mute mic/i }));
    expect(screen.getByRole('button', { name: /unmute mic/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(ws.sentJson).toContainEqual({ type: 'microphone.mute', muted: true });

    act(() => {
      ws.emitServerJson({
        type: 'transcript.final',
        session_id: 'demo_test_sess_1',
        turn_id: 't1',
        seq: 2,
        timestamp_ms: Date.now(),
        text: 'My truck stopped near Salem.',
        language: 'en-IN',
        committed_by: 'vad',
        vad_delay_ms: 400,
        stt_latency_ms: 210,
      });
      ws.emitServerJson({
        type: 'assistant.text.final',
        session_id: 'demo_test_sess_1',
        turn_id: 't1',
        seq: 3,
        timestamp_ms: Date.now(),
        text: 'Are you safely parked off the highway?',
        language: 'en-IN',
        cancelled: false,
        llm_first_token_ms: 120,
        llm_total_ms: 250,
      });
      ws.emitServerJson({
        type: 'audio.start',
        session_id: 'demo_test_sess_1',
        turn_id: 't1',
        seq: 4,
        timestamp_ms: Date.now(),
        audio_stream_id: 1,
        mime_type: 'audio/mpeg',
        output_format: 'mp3_44100_128',
        sample_rate: 44100,
        channels: 1,
        voice_profile: 'logistics_assistant',
        provider: 'elevenlabs',
      });
    });

    expect(screen.getByText('My truck stopped near Salem.')).toBeInTheDocument();
    expect(screen.getByText('Are you safely parked off the highway?')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('AI Speaking');

    const interruptBtn = screen.getByRole('button', { name: /interrupt ai/i });
    expect(interruptBtn).toBeEnabled();
    await user.click(interruptBtn);
    expect(ws.sentJson).toContainEqual({ type: 'assistant.interrupt' });
    expect(screen.getByRole('status')).toHaveTextContent('Interrupted');

    await user.click(screen.getByRole('button', { name: /end call/i }));

    await waitFor(() => {
      expect(trackStopSpy).toHaveBeenCalled();
      expect(ws.readyState).toBe(FakeWebSocket.CLOSED);
      expect(screen.getByRole('status')).toHaveTextContent('Call Ended');
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/api/v1/demo/sessions/demo_test_sess_1'),
        expect.objectContaining({ method: 'DELETE' }),
      );
    });
  });

  it('handles microphone permission denial gracefully and preserves context across language switches in text fallback', async () => {
    const user = userEvent.setup();
    getUserMediaSpy.mockRejectedValueOnce(new DOMException('Permission denied', 'NotAllowedError'));

    render(<VoiceDemoDialog open={true} onOpenChange={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /start voice conversation/i })).toBeEnabled();
    });

    await user.click(screen.getByRole('button', { name: /start voice conversation/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('MIC_PERMISSION_DENIED');
    });

    // Click scenario quick prompt in Text Fallback mode
    await user.click(screen.getByRole('button', { name: 'Breakdown near Salem' }));

    await waitFor(() => {
      expect(
        screen.getByText(/My truck KA-01-FV-4821 stopped with an engine issue/i),
      ).toBeInTheDocument();
      expect(screen.getByText(/Please confirm your vehicle is safely parked/i)).toBeInTheDocument();
    });

    // Switch language cleanly between turns without clearing existing conversation
    await user.click(screen.getByRole('button', { name: /தமிழ்/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/language'),
        expect.objectContaining({ method: 'PATCH' }),
      );
    });
    expect(
      screen.getByText(/My truck KA-01-FV-4821 stopped with an engine issue/i),
    ).toBeInTheDocument();

    const input = screen.getByLabelText(/type a logistics question/i);
    await user.type(input, 'Salem highway kitta truck ninnudichu');
    await user.click(screen.getByRole('button', { name: /send message/i }));

    await waitFor(() => {
      expect(screen.getByText('Salem highway kitta truck ninnudichu')).toBeInTheDocument();
    });
  });

  it('supports turn-based voice fallback when realtime is unavailable and handles session expiration (410)', async () => {
    const user = userEvent.setup();

    class FakeMediaRecorder {
      static isTypeSupported = vi.fn((mime: string) => mime.includes('webm'));
      state: 'inactive' | 'recording' = 'inactive';
      ondataavailable: ((e: { data: Blob }) => void) | null = null;
      onstop: (() => void) | null = null;
      start(): void {
        this.state = 'recording';
      }
      stop(): void {
        this.state = 'inactive';
        this.ondataavailable?.({
          data: new Blob(['fake-audio-bytes-1234567890'], { type: 'audio/webm' }),
        });
        this.onstop?.();
      }
    }
    vi.stubGlobal('MediaRecorder', FakeMediaRecorder);

    fetchSpy.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      const method = init?.method ?? 'GET';
      if (url.endsWith('/api/v1/demo/status')) {
        return new Response(JSON.stringify(buildStatusResponse({ realtime_available: false })), {
          status: 200,
        });
      }
      if (url.endsWith('/api/v1/demo/sessions') && method === 'POST') {
        return new Response(
          JSON.stringify(buildCreatedSessionResponse({ realtime_available: false })),
          { status: 200 },
        );
      }
      if (url.includes('/text-turn') && method === 'POST') {
        return new Response(
          JSON.stringify({
            error: {
              code: 'DEMO_SESSION_EXPIRED',
              message: 'Demo session has expired.',
            },
          }),
          { status: 410 },
        );
      }
      return new Response('{}', { status: 200 });
    });

    render(<VoiceDemoDialog open={true} onOpenChange={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /start voice conversation/i })).toBeEnabled();
    });

    await user.click(screen.getByRole('button', { name: /start voice conversation/i }));

    await waitFor(() => {
      expect(screen.getByText('Turn-Based Voice')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /record voice turn/i })).toBeInTheDocument();
    });

    const input = screen.getByLabelText(/type a logistics question/i);
    await user.type(input, 'Test expired session');
    await user.click(screen.getByRole('button', { name: /send message/i }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Session Expired');
      expect(screen.getByRole('button', { name: /start fresh demo session/i })).toBeInTheDocument();
    });
  });

  it('displays paused notice cleanly when PUBLIC_VOICE_DEMO_ENABLED=false and adapts on mobile width', async () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 375 });
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify(buildStatusResponse({ enabled: false, status: 'disabled' })), {
        status: 200,
      }),
    );

    render(<VoiceDemoDialog open={true} onOpenChange={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText(/Public voice demo is currently paused/i)).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: /start voice conversation/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /english/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /தமிழ்/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /हिन्दी/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ಕನ್ನಡ/i })).toBeInTheDocument();
  });
});
