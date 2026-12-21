import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AgentOperationalPanel } from '@/features/voice-ai/components/AgentOperationalPanel';
import { MemoryStatsPanel } from '@/features/voice-ai/components/MemoryStatsPanel';
import { VoiceConversation } from '@/features/voice-ai/components/VoiceConversation';

describe('AI Task 08 — Internal Voice AI Lab Sanitized Agent Panel', () => {
  beforeEach(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      writable: true,
      configurable: true,
      value: () => ({ clearRect: vi.fn(), fillRect: vi.fn(), fillStyle: '' }),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('renders sanitized workflow, missing fields, proposed actions & approval requirement', () => {
    render(
      <AgentOperationalPanel
        agent={{
          run_id: 'run_test_1',
          intent: 'VEHICLE_BREAKDOWN',
          workflow: 'breakdown',
          workflow_status: 'collecting_info',
          missing_information: ['safety_confirmed'],
          sanitized_proposed_actions: [
            {
              action_id: 'act_brk_recovery',
              action_type: 'REQUEST_RECOVERY',
              description: 'Proposed roadside recovery dispatch pending approval.',
              required_permission: 'incidents:recover',
              requires_approval: true,
              status: 'awaiting_approval',
            },
          ],
          approval_required: true,
          approval_status: 'awaiting_human_approval',
          safety_status: 'safe',
        }}
      />,
    );

    expect(screen.getByLabelText(/sanitized langgraph agent workflow status/i)).toBeInTheDocument();
    expect(screen.getByText('VEHICLE_BREAKDOWN')).toBeInTheDocument();
    expect(screen.getByText('breakdown')).toBeInTheDocument();
    expect(screen.getByText('collecting_info')).toBeInTheDocument();
    expect(screen.getByText('safety_confirmed')).toBeInTheDocument();
    expect(screen.getByText('REQUEST_RECOVERY')).toBeInTheDocument();
    expect(screen.getByText(/Approval Required/i)).toBeInTheDocument();
  });

  it('displays sanitized LangGraph status after /api/v1/ai/speech/converse turn when backend returns agent metadata', async () => {
    const user = userEvent.setup();

    let perfNowMs = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => {
      perfNowMs += 1500;
      return perfNowMs;
    });

    class FakeMediaRecorder {
      static isTypeSupported = vi.fn((mime: string) => mime.includes('webm'));
      state: 'inactive' | 'recording' = 'inactive';
      ondataavailable: ((ev: { data: Blob }) => void) | null = null;
      onstop: (() => void) | null = null;
      start(): void {
        this.state = 'recording';
      }
      stop(): void {
        this.state = 'inactive';
        this.ondataavailable?.({
          data: new Blob(['0123456789abcdef'.repeat(8)], { type: 'audio/webm' }),
        });
        this.onstop?.();
      }
    }

    const fakeTrack = { enabled: true, readyState: 'live', onended: null, stop: vi.fn() };
    const fakeStream = { getTracks: () => [fakeTrack], getAudioTracks: () => [fakeTrack] };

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
    vi.stubGlobal('MediaRecorder', FakeMediaRecorder);

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url.endsWith('/api/v1/health')) {
          return new Response(
            JSON.stringify({
              status: 'ok',
              service: 'FleetVoice AI API',
              version: '0.1.0',
              environment: 'development',
              llm_provider: {
                provider: 'gemini',
                model: 'gemini-2.5-flash',
                configured: true,
                connectivity_verified: false,
                status: 'ready_unverified',
              },
              stt_provider: {
                provider: 'elevenlabs',
                model: 'scribe_v3',
                configured: true,
                connectivity_verified: false,
                status: 'ready_unverified',
              },
              tts_provider: {
                provider: 'elevenlabs',
                model: 'eleven_v3',
                configured: true,
                connectivity_verified: false,
                status: 'ready_unverified',
              },
            }),
            { status: 200 },
          );
        }
        if (url.endsWith('/api/v1/ai/speech/voices')) {
          return new Response(
            JSON.stringify({ provider: 'elevenlabs', model: 'eleven_v3', voices: [] }),
            { status: 200 },
          );
        }
        if (url.endsWith('/api/v1/ai/languages')) {
          return new Response(JSON.stringify({ default_language: 'en-IN', languages: [] }), {
            status: 200,
          });
        }
        if (url.endsWith('/api/v1/ai/speech/converse')) {
          return new Response(
            JSON.stringify({
              session_id: 'sess_voice_agent_1',
              transcript: 'Truck stopped near Salem.',
              response: 'Are you safely parked off the highway?',
              language: 'en-IN',
              audio_available: false,
              audio_base64: null,
              audio_mime_type: null,
              tts_error_code: null,
              stt_provider: 'elevenlabs',
              llm_provider: 'langgraph+gemini',
              tts_provider: null,
              voice_profile: 'logistics_assistant',
              latency_ms: 95,
              latencies: {
                audio_validation_ms: 2,
                stt_ms: 30,
                llm_ms: 50,
                text_normalization_ms: 3,
                tts_ms: 10,
                total_ms: 95,
              },
              request_id: 'req-1',
              duration_seconds: 1.2,
              language_probability: 0.96,
              agent: {
                run_id: 'run_voice_1',
                intent: 'VEHICLE_BREAKDOWN',
                workflow: 'breakdown',
                workflow_status: 'collecting_info',
                missing_information: ['safety_confirmed'],
                sanitized_proposed_actions: [
                  {
                    action_id: 'act_brk_incident',
                    action_type: 'CREATE_INCIDENT',
                    description: 'Create vehicle breakdown incident record.',
                    required_permission: 'incidents:write',
                    requires_approval: true,
                    status: 'awaiting_approval',
                  },
                ],
                approval_required: true,
                approval_status: 'awaiting_human_approval',
                safety_status: 'safe',
              },
              disclaimer: 'Operational guidance only.',
            }),
            { status: 200 },
          );
        }
        return new Response('{}', { status: 404 });
      }),
    );

    render(<VoiceConversation apiBaseUrl="http://localhost:8000" />);

    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /Start Conversation/i }));
    await screen.findByText(/Mic Ready/i);
    await user.click(screen.getByRole('button', { name: /Start recording voice message/i }));
    await user.click(screen.getByRole('button', { name: /Stop recording and send audio/i }));

    await waitFor(() => {
      expect(screen.getByText('VEHICLE_BREAKDOWN')).toBeInTheDocument();
      expect(screen.getByText('CREATE_INCIDENT')).toBeInTheDocument();
      expect(screen.getByText(/Approval Required/i)).toBeInTheDocument();
    });
  });

  it('displays Session Memory stats panel and requires explicit confirmation before clearing memory', async () => {
    const user = userEvent.setup();
    const onConfirmReset = vi.fn();

    render(
      <MemoryStatsPanel
        sessionId="sess_mem_ui_1"
        stats={{
          session_id: 'sess_mem_ui_1',
          recent_message_count: 8,
          confirmed_entity_count: 3,
          unconfirmed_entity_count: 0,
          estimated_context_tokens: 412,
          token_count_source: 'estimated',
          actual_provider_tokens_total: 290,
          summary_available: true,
          summarization_count: 1,
          last_summarization_latency_ms: 14,
          estimated_tokens_saved: 180,
          last_context_build_latency_ms: 3,
          active_workflow: 'breakdown',
          workflow_status: 'collecting_info',
          language_preference: 'ta-IN',
          expires_at_epoch: Math.floor(Date.now() / 1000) + 1800,
          active_sessions_total: 1,
          cleanup_eviction_count: 0,
          persistence_enabled: false,
        }}
        localMessageCount={8}
        currentLanguage="ta-IN"
        activeWorkflow="breakdown"
        onConfirmResetMemory={onConfirmReset}
      />,
    );

    expect(screen.getByText('8')).toBeInTheDocument();
    expect(screen.getByText('breakdown')).toBeInTheDocument();
    expect(screen.getByText(/412 \(estimated\)/i)).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();

    // Clicking Reset Memory shows Confirm Clear instead of resetting immediately
    await user.click(screen.getByRole('button', { name: /reset memory/i }));
    expect(onConfirmReset).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /confirm clear/i }));
    expect(onConfirmReset).toHaveBeenCalledTimes(1);
  });
});
