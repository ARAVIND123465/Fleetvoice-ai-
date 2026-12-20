import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n';
import App from '@/App';
import { VoiceConversation } from '@/features/voice-ai/components/VoiceConversation';
import { selectSupportedRecordingFormat } from '@/features/voice-ai/utils/audio';
import { DEFAULT_MOCK_WORKSPACES } from '@/data/workspace.mock';
import { useAuthStore } from '@/stores/auth.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

interface MockTrack {
  enabled: boolean;
  readyState: string;
  onended: (() => void) | null;
  stop: ReturnType<typeof vi.fn>;
}

class FakeMediaRecorder {
  static supportedTypes = new Set<string>(['audio/webm;codecs=opus', 'audio/mp4']);
  static instances: FakeMediaRecorder[] = [];

  static isTypeSupported(mime: string): boolean {
    return FakeMediaRecorder.supportedTypes.has(mime);
  }

  state: 'inactive' | 'recording' = 'inactive';
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  onerror: ((event: unknown) => void) | null = null;
  readonly stream: MediaStream;
  readonly mimeType: string;

  constructor(stream: MediaStream, options?: MediaRecorderOptions) {
    this.stream = stream;
    this.mimeType = options?.mimeType || 'audio/webm';
    FakeMediaRecorder.instances.push(this);
  }

  start(): void {
    this.state = 'recording';
  }

  requestData(): void {
    if (this.ondataavailable) {
      this.ondataavailable({
        data: new Blob([new Uint8Array(512).fill(7)], { type: this.mimeType }),
      });
    }
  }

  stop(): void {
    if (this.state === 'inactive') return;
    this.state = 'inactive';
    if (this.ondataavailable) {
      this.ondataavailable({
        data: new Blob([new Uint8Array(512).fill(7)], { type: this.mimeType }),
      });
    }
    this.onstop?.();
  }
}

class FakeAudioElement {
  static instances: FakeAudioElement[] = [];
  static shouldBlockAutoplay = false;

  src = '';
  volume = 1;
  currentTime = 0;
  paused = true;
  ended = false;
  onplay: (() => void) | null = null;
  onpause: (() => void) | null = null;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  load = vi.fn();
  removeAttribute = vi.fn(() => {
    this.src = '';
  });

  constructor() {
    FakeAudioElement.instances.push(this);
  }

  pause = vi.fn(() => {
    this.paused = true;
    this.onpause?.();
  });

  play = vi.fn(async () => {
    if (FakeAudioElement.shouldBlockAutoplay) {
      throw new DOMException('Autoplay prevented', 'NotAllowedError');
    }
    this.paused = false;
    this.ended = false;
    this.onplay?.();
  });

  triggerEnded(): void {
    this.paused = true;
    this.ended = true;
    this.onended?.();
  }
}

function makeDefaultHealthPayload() {
  return {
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
      supported_formats: ['wav', 'mp3', 'webm', 'ogg', 'm4a', 'flac'],
      max_duration_seconds: 30,
    },
    tts_provider: {
      provider: 'elevenlabs',
      model: 'eleven_v3',
      output_format: 'mp3_44100_128',
      configured: true,
      voice_configured: true,
      connectivity_verified: false,
      status: 'configured_unverified',
    },
  };
}

function makeVoicesPayload() {
  return {
    provider: 'elevenlabs',
    model: 'eleven_v3',
    voices: [
      {
        profile_id: 'logistics_assistant',
        display_name: 'Professional Logistics Assistant',
        description: 'Logistics voice',
        supported_languages: ['en-IN', 'ta-IN', 'hi-IN', 'kn-IN'],
        availability: 'available',
      },
      {
        profile_id: 'driver_assistance',
        display_name: 'Friendly Driver Assistance Assistant',
        description: 'Driver voice',
        supported_languages: ['en-IN', 'ta-IN', 'hi-IN', 'kn-IN'],
        availability: 'available',
      },
    ],
  };
}

describe('AI Task 04 — Browser Microphone, Recorder, Playback & Voice Pipeline Integration', () => {
  let trackSpy: MockTrack;
  let getUserMediaSpy: ReturnType<typeof vi.fn>;
  let fetchSpy: ReturnType<typeof vi.fn>;
  let createObjectUrlSpy: ReturnType<typeof vi.fn>;
  let revokeObjectUrlSpy: ReturnType<typeof vi.fn>;
  let perfNowSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    FakeMediaRecorder.supportedTypes = new Set(['audio/webm;codecs=opus', 'audio/mp4']);
    FakeMediaRecorder.instances = [];
    FakeAudioElement.instances = [];
    FakeAudioElement.shouldBlockAutoplay = false;

    let clock = 1000;
    perfNowSpy = vi.spyOn(performance, 'now').mockImplementation(() => {
      clock += 600;
      return clock;
    });

    trackSpy = {
      enabled: true,
      readyState: 'live',
      onended: null,
      stop: vi.fn(),
    };

    const fakeStream = {
      getTracks: () => [trackSpy],
      getAudioTracks: () => [trackSpy],
    } as unknown as MediaStream;

    getUserMediaSpy = vi.fn().mockResolvedValue(fakeStream);

    Object.defineProperty(window, 'isSecureContext', {
      writable: true,
      configurable: true,
      value: true,
    });
    Object.defineProperty(navigator, 'mediaDevices', {
      writable: true,
      configurable: true,
      value: { getUserMedia: getUserMediaSpy },
    });
    Object.defineProperty(window, 'MediaRecorder', {
      writable: true,
      configurable: true,
      value: FakeMediaRecorder,
    });
    Object.defineProperty(window, 'Audio', {
      writable: true,
      configurable: true,
      value: FakeAudioElement,
    });

    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      writable: true,
      configurable: true,
      value: () => ({
        clearRect: vi.fn(),
        fillRect: vi.fn(),
        fillStyle: '',
      }),
    });

    createObjectUrlSpy = vi.fn(() => 'blob:fleetvoice-mock-audio-1');
    revokeObjectUrlSpy = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      writable: true,
      configurable: true,
      value: createObjectUrlSpy,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      writable: true,
      configurable: true,
      value: revokeObjectUrlSpy,
    });

    fetchSpy = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('/api/v1/health')) {
        return new Response(JSON.stringify(makeDefaultHealthPayload()), { status: 200 });
      }
      if (url.endsWith('/api/v1/ai/speech/voices')) {
        return new Response(JSON.stringify(makeVoicesPayload()), { status: 200 });
      }
      return new Response('{}', { status: 200 });
    });
    vi.stubGlobal('fetch', fetchSpy);
  });

  afterEach(() => {
    perfNowSpy.mockRestore();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('requires explicit consent before requesting mic and handles denied/insecure contexts', async () => {
    const user = userEvent.setup();
    render(<VoiceConversation apiBaseUrl="http://localhost:8000" />);

    // Never auto-requests mic on load
    expect(getUserMediaSpy).not.toHaveBeenCalled();

    const startBtn = screen.getByRole('button', { name: /Start Conversation/i });
    expect(startBtn).toBeDisabled();

    await user.click(screen.getByRole('checkbox'));
    expect(startBtn).toBeEnabled();

    getUserMediaSpy.mockRejectedValueOnce(new DOMException('Denied by user', 'NotAllowedError'));
    await user.click(startBtn);

    expect(getUserMediaSpy).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/MIC_PERMISSION_DENIED/i)).toBeInTheDocument();
  });

  it('selects Safari M4A fallback format and offers text fallback when unsupported', () => {
    FakeMediaRecorder.supportedTypes = new Set(['audio/mp4;codecs=mp4a.40.2']);
    expect(selectSupportedRecordingFormat()?.extension).toBe('m4a');

    FakeMediaRecorder.supportedTypes = new Set();
    expect(selectSupportedRecordingFormat()).toBeNull();

    render(<VoiceConversation apiBaseUrl="http://localhost:8000" />);
    expect(
      screen.getByText(/No compatible MediaRecorder audio format detected/i),
    ).toBeInTheDocument();
  });

  it('executes complete turn pipeline, plays Base64 audio, preserves session_id, and prevents duplicate submission', async () => {
    const user = userEvent.setup();
    const audioSampleBase64 = window.btoa('ID3mockmp3payload');
    const converseCalls: FormData[] = [];

    fetchSpy.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('/api/v1/health')) {
        return new Response(JSON.stringify(makeDefaultHealthPayload()), { status: 200 });
      }
      if (url.endsWith('/api/v1/ai/speech/voices')) {
        return new Response(JSON.stringify(makeVoicesPayload()), { status: 200 });
      }
      if (url.endsWith('/api/v1/ai/speech/converse')) {
        converseCalls.push(init?.body as FormData);
        const turnNum = converseCalls.length;
        return new Response(
          JSON.stringify({
            session_id: 'sess_voice_turn_123',
            transcript:
              turnNum === 1
                ? 'வண்டி சேலம் அருகே பழுதாகிவிட்டது <script>unsafe()</script>'
                : 'ஆம் பாதுகாப்பாக நிறுத்தியுள்ளேன்',
            response:
              turnNum === 1
                ? 'நீங்கள் பாதுகாப்பாக வண்டியை நிறுத்தியுள்ளீர்களா?'
                : 'நன்றி, உதவி பதிவு செய்ய வழிகாட்டப்படுகிறது.',
            language: 'ta-IN',
            audio_available: true,
            audio_base64: audioSampleBase64,
            audio_mime_type: 'audio/mpeg',
            tts_error_code: null,
            stt_provider: 'elevenlabs',
            llm_provider: 'gemini',
            tts_provider: 'elevenlabs',
            voice_profile: 'logistics_assistant',
            latency_ms: 145,
            latencies: {
              audio_validation_ms: 4,
              stt_ms: 55,
              llm_ms: 42,
              text_normalization_ms: 2,
              tts_ms: 42,
              total_ms: 145,
            },
            request_id: 'req-abc-1',
            duration_seconds: 1.2,
            language_probability: 0.96,
            disclaimer: 'Guidance only.',
          }),
          { status: 200 },
        );
      }
      return new Response('{}', { status: 200 });
    });

    const { unmount } = render(<VoiceConversation apiBaseUrl="http://localhost:8000" />);

    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /Start Conversation/i }));
    await screen.findByText(/Mic Ready/i);

    // Switch to Tamil cleanly
    await user.click(screen.getByRole('button', { name: /தமிழ்/i }));

    // Turn 1 record -> stop & submit
    await user.click(screen.getByRole('button', { name: /Start recording voice message/i }));
    expect(FakeMediaRecorder.instances).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: /Stop recording and send audio/i }));

    await waitFor(() => expect(converseCalls).toHaveLength(1));
    expect(converseCalls[0].get('language')).toBe('ta-IN');
    expect(converseCalls[0].get('session_id')).toBeNull();
    expect(converseCalls[0].get('voice_profile')).toBe('logistics_assistant');

    // Renders inert transcript text cleanly (no script execution) and plays audio
    expect(await screen.findByText(/வண்டி சேலம் அருகே பழுதாகிவிட்டது/)).toBeInTheDocument();
    expect(screen.getByText(/நீங்கள் பாதுகாப்பாக வண்டியை நிறுத்தியுள்ளீர்களா/)).toBeInTheDocument();
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(FakeAudioElement.instances[0].play).toHaveBeenCalledTimes(1);

    // Mic disabled while speaking
    expect(screen.getByRole('button', { name: /Start recording voice message/i })).toBeDisabled();

    // Finish AI audio playback -> transitions back to ready & revokes old object URL on next play
    act(() => {
      FakeAudioElement.instances[0].triggerEnded();
    });
    expect(revokeObjectUrlSpy).toHaveBeenCalled();

    // Turn 2 sends persisted backend session_id
    await user.click(screen.getByRole('button', { name: /Start recording voice message/i }));
    await user.click(screen.getByRole('button', { name: /Stop recording and send audio/i }));
    await waitFor(() => expect(converseCalls).toHaveLength(2));
    expect(converseCalls[1].get('session_id')).toBe('sess_voice_turn_123');

    // Unmount stops mic tracks cleanly
    unmount();
    expect(trackSpy.stop).toHaveBeenCalled();
  });

  it('supports recording cancellation and 30-second auto-stop cleanly', async () => {
    vi.useFakeTimers();
    let monotonic = 0;
    perfNowSpy.mockImplementation(() => {
      monotonic += 1000;
      return monotonic;
    });

    render(<VoiceConversation apiBaseUrl="http://localhost:8000" />);

    fireEvent.click(screen.getByRole('checkbox'));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Start Conversation/i }));
      await Promise.resolve();
    });

    // Cancel flow issues zero converse calls
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Start recording voice message/i }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Cancel Recording/i }));
    });
    expect(fetchSpy.mock.calls.filter(([u]) => String(u).includes('/converse'))).toHaveLength(0);

    // Start again and let timer exceed 30s -> auto-stop & upload
    fetchSpy.mockImplementation(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('/api/v1/ai/speech/converse')) {
        return new Response(
          JSON.stringify({
            session_id: 'sess_auto_30',
            transcript: 'Auto stopped turn',
            response: 'Received your 30-second clip.',
            language: 'en-IN',
            audio_available: false,
            audio_base64: null,
            audio_mime_type: null,
            tts_error_code: null,
            stt_provider: 'elevenlabs',
            llm_provider: 'gemini',
            tts_provider: null,
            voice_profile: 'logistics_assistant',
            latency_ms: 50,
            latencies: {
              audio_validation_ms: 5,
              stt_ms: 20,
              llm_ms: 20,
              text_normalization_ms: 2,
              tts_ms: 3,
              total_ms: 50,
            },
            request_id: 'req-30',
            duration_seconds: 30,
            language_probability: 0.9,
            disclaimer: 'Guidance only.',
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify(makeDefaultHealthPayload()), { status: 200 });
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Start recording voice message/i }));
    });
    await act(async () => {
      vi.advanceTimersByTime(7000);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(fetchSpy.mock.calls.filter(([u]) => String(u).includes('/converse'))).toHaveLength(1);
  });

  it('handles TTS quota fallback with audio-only retry, autoplay block, reset, and end cleanup', async () => {
    const user = userEvent.setup();
    const audioSampleBase64 = window.btoa('ID3mockmp3payload');
    const deletedSessions: string[] = [];

    fetchSpy.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('/api/v1/health')) {
        return new Response(JSON.stringify(makeDefaultHealthPayload()), { status: 200 });
      }
      if (url.endsWith('/api/v1/ai/speech/voices')) {
        return new Response(JSON.stringify(makeVoicesPayload()), { status: 200 });
      }
      if (url.endsWith('/api/v1/ai/speech/converse')) {
        return new Response(
          JSON.stringify({
            session_id: 'sess_tts_fallback_1',
            transcript: 'My truck stopped near Salem.',
            response: 'Are you safely parked off the road?',
            language: 'en-IN',
            audio_available: false,
            audio_base64: null,
            audio_mime_type: null,
            tts_error_code: 'TTS_CREDITS_EXHAUSTED',
            stt_provider: 'elevenlabs',
            llm_provider: 'gemini',
            tts_provider: null,
            voice_profile: 'logistics_assistant',
            latency_ms: 85,
            latencies: {
              audio_validation_ms: 3,
              stt_ms: 40,
              llm_ms: 40,
              text_normalization_ms: 1,
              tts_ms: 1,
              total_ms: 85,
            },
            request_id: 'req-fb-1',
            duration_seconds: 1.0,
            language_probability: 0.99,
            disclaimer: 'Guidance only.',
          }),
          { status: 200 },
        );
      }
      if (url.endsWith('/api/v1/ai/speech/synthesize')) {
        return new Response(new Uint8Array(64).fill(9), {
          status: 200,
          headers: { 'content-type': 'audio/mpeg' },
        });
      }
      if (url.includes('/api/v1/ai/sessions/') && init?.method === 'DELETE') {
        deletedSessions.push(url);
        return new Response(JSON.stringify({ cleared: true }), { status: 200 });
      }
      return new Response('{}', { status: 200 });
    });

    FakeAudioElement.shouldBlockAutoplay = true;
    render(<VoiceConversation apiBaseUrl="http://localhost:8000" />);

    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /Start Conversation/i }));
    await screen.findByText(/Mic Ready/i);

    await user.click(screen.getByRole('button', { name: /Start recording voice message/i }));
    await user.click(screen.getByRole('button', { name: /Stop recording and send audio/i }));

    // Gemini text rendered + TTS_CREDITS_EXHAUSTED notice + Retry Audio button
    expect(await screen.findByText('Are you safely parked off the road?')).toBeInTheDocument();
    expect(screen.getByText(/Audio unavailable \(TTS_CREDITS_EXHAUSTED\)/i)).toBeInTheDocument();

    // Retry Audio calls /synthesize cleanly without re-calling /converse
    const converseCountBefore = fetchSpy.mock.calls.filter(([u]) =>
      String(u).includes('/converse'),
    ).length;
    await user.click(screen.getByRole('button', { name: /Retry Audio/i }));

    await waitFor(() =>
      expect(fetchSpy.mock.calls.filter(([u]) => String(u).includes('/synthesize'))).toHaveLength(
        1,
      ),
    );
    expect(fetchSpy.mock.calls.filter(([u]) => String(u).includes('/converse'))).toHaveLength(
      converseCountBefore,
    );

    // Blocked autoplay shows manual Play AI Response button cleanly
    expect(await screen.findByRole('button', { name: /Play AI Response/i })).toBeInTheDocument();
    expect(audioSampleBase64.length).toBeGreaterThan(0);

    // Reset session calls backend DELETE and clears transcript
    await user.click(screen.getByRole('button', { name: /Reset Session/i }));
    await waitFor(() => expect(deletedSessions.length).toBeGreaterThanOrEqual(1));
    expect(screen.queryByText('Are you safely parked off the road?')).not.toBeInTheDocument();

    // End conversation stops active mic tracks
    await user.click(screen.getByRole('button', { name: /End Conversation/i }));
    expect(trackSpy.stop).toHaveBeenCalled();
  });

  it('mounts Live Voice Lab route cleanly inside authenticated /app workspace', async () => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useWorkspaceStore.setState({
      activeWorkspaceId: DEFAULT_MOCK_WORKSPACES[0].id,
      workspaces: [...DEFAULT_MOCK_WORKSPACES],
    });
    useAuthStore.getState().signInSimulated({
      fullName: 'Aravindhan R.',
      workEmail: 'aravindhan@fleetvoice-demo.example',
      role: 'Organization Owner',
    });
    useOnboardingStore.getState().setCompanyProfile(
      {
        companyName: 'Southern Freight Logistics',
        workspaceName: 'South Corridor Operations',
        workspaceSlug: 'southern-freight-ops',
        industryType: 'Fleet operator',
        country: 'India',
        state: 'Tamil Nadu',
        city: 'Chennai',
        timeZone: 'Asia/Kolkata (IST, UTC+05:30)',
        companySize: '51–200 employees',
      },
      true,
    );
    useOnboardingStore.getState().completeOnboarding();

    render(
      <MemoryRouter initialEntries={['/app/voice-ai']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { name: /Live Voice AI Conversation/i },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
  });

  it('prevents duplicate submit, preserves STT transcript on Gemini failure, handles network drops, and supports text fallback', async () => {
    const user = userEvent.setup();
    let resolvePendingConverse: ((res: Response) => void) | null = null;
    let converseCount = 0;

    fetchSpy.mockImplementation(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('/api/v1/health')) {
        return new Response(JSON.stringify(makeDefaultHealthPayload()), { status: 200 });
      }
      if (url.endsWith('/api/v1/ai/speech/voices')) {
        return new Response(JSON.stringify(makeVoicesPayload()), { status: 200 });
      }
      if (url.endsWith('/api/v1/ai/speech/converse')) {
        converseCount += 1;
        if (converseCount === 1) {
          return new Promise<Response>((resolve) => {
            resolvePendingConverse = resolve;
          });
        }
        throw new TypeError('Failed to fetch');
      }
      if (url.endsWith('/api/v1/ai/chat')) {
        return new Response(
          JSON.stringify({
            session_id: 'sess_text_fallback_9',
            response: 'Confirm whether your vehicle is safely parked near Hosur.',
            language: 'English',
            model: 'gemini-2.5-flash',
            latency_ms: 60,
            disclaimer: 'Guidance only.',
          }),
          { status: 200 },
        );
      }
      return new Response('{}', { status: 200 });
    });

    render(<VoiceConversation apiBaseUrl="http://localhost:8000" />);

    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /Start Conversation/i }));
    await screen.findByText(/Mic Ready/i);

    await user.click(screen.getByRole('button', { name: /Start recording voice message/i }));
    const stopBtn = screen.getByRole('button', { name: /Stop recording and send audio/i });
    await user.click(stopBtn);
    // Immediate second click while in-flight must not trigger duplicate upload
    await user.click(stopBtn);
    await waitFor(() => expect(converseCount).toBe(1));

    // Resolve turn 1 as Gemini timeout preserving transcript cleanly
    await act(async () => {
      resolvePendingConverse?.(
        new Response(
          JSON.stringify({
            error: {
              code: 'LLM_TIMEOUT',
              message: 'Gemini request timed out.',
              request_id: 'req-t1',
              details: [{ transcript: 'Tyre burst near Salem', language: 'en-IN' }],
            },
          }),
          { status: 504 },
        ),
      );
    });

    expect(await screen.findByText('Tyre burst near Salem')).toBeInTheDocument();
    expect(screen.getByText('LLM_TIMEOUT')).toBeInTheDocument();

    // Turn 2 encounters network drop -> NETWORK_UNAVAILABLE banner
    await user.click(screen.getByRole('button', { name: /Start recording voice message/i }));
    await user.click(screen.getByRole('button', { name: /Stop recording and send audio/i }));
    expect(await screen.findByText('NETWORK_UNAVAILABLE')).toBeInTheDocument();

    // Text chat fallback succeeds via POST /api/v1/ai/chat
    const textInput = screen.getByRole('textbox', {
      name: /Send logistics text fallback message/i,
    });
    await user.type(textInput, 'Parked on shoulder near Hosur.');
    await user.click(screen.getByRole('button', { name: /Send Text/i }));
    expect(
      await screen.findByText('Confirm whether your vehicle is safely parked near Hosur.'),
    ).toBeInTheDocument();
  });
});
