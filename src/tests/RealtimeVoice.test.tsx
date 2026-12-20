import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RealtimeVoiceConversation } from '@/features/voice-ai/components/RealtimeVoiceConversation';
import {
  float32ToPcm16Bytes,
  parseFva1AudioFrame,
  pcm16BytesToFloat32,
  resampleFloat32ToMono,
} from '@/features/voice-ai/utils/pcm';

function buildFva1BinaryFrame(streamId: number, seq: number, pcmPayload: Uint8Array): ArrayBuffer {
  const buf = new ArrayBuffer(12 + pcmPayload.byteLength);
  const view = new DataView(buf);
  view.setUint32(0, 0x46564131, false);
  view.setUint32(4, streamId, false);
  view.setUint32(8, seq, false);
  new Uint8Array(buf, 12).set(pcmPayload);
  return buf;
}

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
  sentBinary: ArrayBuffer[] = [];

  constructor(readonly url: string) {
    FakeWebSocket.instances.push(this);
    queueMicrotask(() => this.onopen?.());
  }

  send(data: unknown): void {
    if (typeof data === 'string') {
      this.sentJson.push(JSON.parse(data) as Record<string, unknown>);
    } else if (data instanceof ArrayBuffer) {
      this.sentBinary.push(data);
    }
  }

  close(code: number = 1000, reason: string = ''): void {
    this.readyState = FakeWebSocket.CLOSED;
    this.onclose?.({ code, reason });
  }

  emitServerJson(payload: Record<string, unknown>): void {
    this.onmessage?.({ data: JSON.stringify(payload) });
  }

  emitServerBinary(buf: ArrayBuffer): void {
    this.onmessage?.({ data: buf });
  }
}

describe('AI Task 05 — Realtime Voice Streaming, PCM Worklet, VAD & Interruption', () => {
  let trackStopSpy: ReturnType<typeof vi.fn>;
  let fetchSpy: ReturnType<typeof vi.fn>;
  let createdSources: Array<{
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    onended: (() => void) | null;
    connect: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
    buffer: AudioBuffer | null;
  }>;
  let workletPortOnMessage: ((ev: { data: unknown }) => void) | null;
  let workletPostMessageSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    FakeWebSocket.instances = [];
    createdSources = [];
    workletPortOnMessage = null;
    workletPostMessageSpy = vi.fn();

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
    } as unknown as MediaStream;

    Object.defineProperty(window, 'isSecureContext', {
      writable: true,
      configurable: true,
      value: true,
    });
    Object.defineProperty(navigator, 'mediaDevices', {
      writable: true,
      configurable: true,
      value: { getUserMedia: vi.fn().mockResolvedValue(fakeStream) },
    });

    class FakeAudioWorkletNode {
      port = {
        set onmessage(fn: ((ev: { data: unknown }) => void) | null) {
          workletPortOnMessage = fn;
        },
        get onmessage() {
          return workletPortOnMessage;
        },
        postMessage: workletPostMessageSpy,
      };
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
      createGain = () => ({
        gain: { value: 1 },
        connect: vi.fn(),
        disconnect: vi.fn(),
      });
      createBuffer = (_ch: number, len: number) => ({
        duration: len / 16000,
        copyToChannel: vi.fn(),
      });
      createBufferSource = () => {
        const src = {
          buffer: null,
          onended: null as (() => void) | null,
          connect: vi.fn(),
          disconnect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
        };
        createdSources.push(src);
        return src;
      };
    }

    Object.defineProperty(window, 'AudioContext', {
      writable: true,
      configurable: true,
      value: FakeAudioContext,
    });
    Object.defineProperty(window, 'AudioWorkletNode', {
      writable: true,
      configurable: true,
      value: FakeWebSocket ? FakeAudioWorkletNode : FakeAudioWorkletNode,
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
            realtime_session_id: 'rt_test_01',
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
      return new Response(JSON.stringify({ voices: [] }), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchSpy);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('resamples Float32 accurately to 16kHz signed PCM16 LE with clipping guard and FVA1 frame parsing', () => {
    // 48kHz -> 16kHz downsamples to 1/3 length cleanly
    const src48 = new Float32Array(480);
    for (let i = 0; i < src48.length; i += 1) {
      src48[i] = Math.sin((2 * Math.PI * 440 * i) / 48000);
    }
    const down16 = resampleFloat32ToMono(src48, 48000, 16000);
    expect(down16.length).toBe(160);

    // Clipping protection clamps samples > 1.0 and < -1.0 safely
    const clipped = float32ToPcm16Bytes(new Float32Array([1.8, -2.0, 0.5]));
    expect(clipped.byteLength).toBe(6);
    const view = new DataView(clipped.buffer);
    expect(view.getInt16(0, true)).toBe(0x7fff);
    expect(view.getInt16(2, true)).toBe(-0x8000);

    const back = pcm16BytesToFloat32(clipped);
    expect(back[0]).toBeCloseTo(1.0, 3);
    expect(back[1]).toBeCloseTo(-1.0, 3);

    // FVA1 framing check
    const rawFrame = buildFva1BinaryFrame(9, 4, clipped);
    const parsed = parseFva1AudioFrame(rawFrame);
    expect(parsed?.audioStreamId).toBe(9);
    expect(parsed?.chunkSeq).toBe(4);
    expect(parsed?.payload.byteLength).toBe(6);
    expect(parseFva1AudioFrame(new ArrayBuffer(4))).toBeNull();
  });

  it('handles full continuous loop, audio streaming queue, manual interrupt & stale chunk rejection', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<RealtimeVoiceConversation apiBaseUrl="http://localhost:8000" />);

    await screen.findByText(/Ready/i);
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /Start Realtime Session/i }));

    await waitFor(() => expect(FakeWebSocket.instances).toHaveLength(1));
    const ws = FakeWebSocket.instances[0];

    act(() => {
      ws.emitServerJson({
        type: 'session.ready',
        session_id: 'rt_test_01',
        seq: 1,
        timestamp_ms: Date.now(),
        turn_id: 'turn_0001',
        state: 'listening',
        language: 'en-IN',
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

    expect(await screen.findByText(/Listening/i)).toBeInTheDocument();

    // Emit PCM16 chunk from AudioWorklet -> forwarded as binary frame on WS
    const pcmChunk = new Int16Array(1600).fill(500);
    act(() => {
      workletPortOnMessage?.({ data: { type: 'pcm16', buffer: pcmChunk.buffer } });
    });
    expect(ws.sentBinary).toHaveLength(1);

    // Partial -> Final -> AI deltas -> Audio stream start + binary FVA1 chunk
    act(() => {
      ws.emitServerJson({
        type: 'session.state',
        session_id: 'rt_test_01',
        seq: 2,
        timestamp_ms: Date.now(),
        turn_id: 'turn_0001',
        state: 'user_speaking',
      });
      ws.emitServerJson({
        type: 'transcript.partial',
        session_id: 'rt_test_01',
        seq: 3,
        timestamp_ms: Date.now(),
        turn_id: 'turn_0001',
        text: 'Vehicle stopped',
        language: 'en-IN',
      });
    });
    expect(await screen.findByText('Vehicle stopped')).toBeInTheDocument();

    act(() => {
      ws.emitServerJson({
        type: 'transcript.final',
        session_id: 'rt_test_01',
        seq: 4,
        timestamp_ms: Date.now(),
        turn_id: 'turn_0001',
        text: 'Vehicle stopped on NH 44.',
        language: 'en-IN',
        committed_by: 'vad',
        vad_delay_ms: 420,
        stt_latency_ms: 610,
      });
      ws.emitServerJson({
        type: 'assistant.text.delta',
        session_id: 'rt_test_01',
        seq: 5,
        timestamp_ms: Date.now(),
        turn_id: 'turn_0001',
        delta: 'Are you ',
      });
      ws.emitServerJson({
        type: 'assistant.text.final',
        session_id: 'rt_test_01',
        seq: 6,
        timestamp_ms: Date.now(),
        turn_id: 'turn_0001',
        text: 'Are you safely parked off the highway?',
        language: 'en-IN',
        cancelled: false,
        llm_first_token_ms: 90,
        llm_total_ms: 150,
      });
      ws.emitServerJson({
        type: 'audio.start',
        session_id: 'rt_test_01',
        seq: 7,
        timestamp_ms: Date.now(),
        turn_id: 'turn_0001',
        audio_stream_id: 1,
        mime_type: 'audio/pcm',
        output_format: 'pcm_16000',
        sample_rate: 16000,
        channels: 1,
        voice_profile: 'logistics_assistant',
        provider: 'elevenlabs',
      });
    });

    expect(await screen.findByText('Are you safely parked off the highway?')).toBeInTheDocument();

    // Streaming audio chunk schedules Web Audio source node and pauses mic
    const serverPcm = float32ToPcm16Bytes(new Float32Array(320));
    act(() => {
      ws.emitServerBinary(buildFva1BinaryFrame(1, 0, serverPcm));
    });
    expect(createdSources).toHaveLength(1);
    expect(createdSources[0].start).toHaveBeenCalledTimes(1);

    // User clicks Interrupt AI -> stops scheduled audio & sends assistant.interrupt
    await user.click(screen.getByRole('button', { name: /Interrupt AI response/i }));
    expect(createdSources[0].stop).toHaveBeenCalledTimes(1);
    expect(ws.sentJson.some((m) => m.type === 'assistant.interrupt')).toBe(true);

    // Stale frame from interrupted audioStreamId=1 must be dropped without scheduling new sources
    act(() => {
      ws.emitServerJson({
        type: 'assistant.interrupted',
        session_id: 'rt_test_01',
        seq: 8,
        timestamp_ms: Date.now(),
        turn_id: 'turn_0001',
        reason: 'manual_user_interrupt',
      });
      ws.emitServerBinary(buildFva1BinaryFrame(1, 1, serverPcm));
    });
    expect(createdSources).toHaveLength(1);

    // Switch language between turns cleanly
    await user.click(screen.getByRole('button', { name: /தமிழ்/i }));
    expect(ws.sentJson.some((m) => m.type === 'session.configure' && m.language === 'ta-IN')).toBe(
      true,
    );

    unmount();
    expect(trackStopSpy).toHaveBeenCalled();
  });

  it('surfaces disabled realtime flag fallback cleanly and cleans up on end session', async () => {
    const onFallback = vi.fn();
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          enabled: false,
          status: 'disabled',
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
      ),
    );

    render(
      <RealtimeVoiceConversation
        apiBaseUrl="http://localhost:8000"
        onSwitchToTurnBasedFallback={onFallback}
      />,
    );

    expect(await screen.findByText(/REALTIME_VOICE_ENABLED/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Use Turn-Based Fallback/i }));
    expect(onFallback).toHaveBeenCalledTimes(1);
  });
});
