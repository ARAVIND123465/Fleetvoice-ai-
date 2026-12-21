import { useState } from 'react';
import {
  CheckCircle2,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Volume2,
} from 'lucide-react';
import { useReducedMotion } from '@/hooks';
import { cn } from '@/lib/utils';
import { useRealtimeVoice } from '../hooks/useRealtimeVoice';
import { AgentOperationalPanel } from './AgentOperationalPanel';
import { AudioVisualizer } from './AudioVisualizer';
import { ConnectionStatus } from './ConnectionStatus';
import { InterruptButton } from './InterruptButton';
import { LanguageSelector } from './LanguageSelector';
import { LiveTranscript } from './LiveTranscript';
import { MemoryStatsPanel } from './MemoryStatsPanel';
import { VoiceError } from './VoiceError';

interface RealtimeVoiceConversationProps {
  apiBaseUrl?: string;
  onSwitchToTurnBasedFallback?: () => void;
}

export function RealtimeVoiceConversation({
  apiBaseUrl,
  onSwitchToTurnBasedFallback,
}: RealtimeVoiceConversationProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const [consentAccepted, setConsentAccepted] = useState<boolean>(false);

  const {
    state,
    language,
    selectionMode,
    detectedLanguage,
    detectedProbability,
    mixedLanguageDetected,
    confirmationRequired,
    unsupportedNotice,
    languageCatalog,
    voiceProfile,
    availableVoices,
    realtimeStatus,
    realtimeSessionId,
    isMuted,
    partialUserText,
    streamingAssistantText,
    entries,
    latencies,
    usage,
    agentStatus,
    memoryStats,
    reconnectAttempts,
    maxReconnectAttempts,
    error,
    micAnalyser,
    playbackAnalyser,
    volume,
    underrunCount,
    refreshStatus,
    startSession,
    reconnectSession,
    toggleMute,
    commitTurnManual,
    interruptAssistant,
    changeLanguage,
    confirmDetectedLanguage,
    changeVoiceProfile,
    refreshMemoryStats,
    resetSession,
    endSession,
    setVolume,
    clearError,
  } = useRealtimeVoice({ apiBaseUrl });

  const isActiveConnection =
    state === 'connecting' ||
    state === 'listening' ||
    state === 'user_speaking' ||
    state === 'processing' ||
    state === 'assistant_speaking' ||
    state === 'interrupted' ||
    state === 'reconnecting';

  const canStart = state === 'idle' || state === 'ended' || state === 'error';
  const isDisabledByFlag = realtimeStatus !== null && !realtimeStatus.enabled;

  const visualizerMode =
    state === 'user_speaking' || state === 'listening'
      ? 'recording'
      : state === 'assistant_speaking'
        ? 'speaking'
        : state === 'processing' || state === 'connecting' || state === 'reconnecting'
          ? 'processing'
          : 'idle';

  return (
    <section
      aria-label="FleetVoice AI real-time VAD WebSocket voice workspace"
      className="dark-surface rounded-card border border-navy bg-navy p-5 text-frost shadow-xl sm:p-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-frost/15 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-semibold text-frost">
              FleetVoice AI — Real-Time Voice &amp; VAD Streaming
            </h2>
            <span className="rounded-full border border-coral/40 bg-coral/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-coral">
              WS · ElevenLabs VAD · Gemini Stream · PCM16
            </span>
          </div>
          <p className="mt-1 text-xs text-powder">
            Continuous turn loop with AudioWorklet PCM16 capture, ElevenLabs VAD silence detection
            (~1.5s), and manual AI interruption. Mic output pauses automatically while AI speaks to
            prevent acoustic feedback.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refreshStatus()}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-frost/20 px-3 text-xs font-semibold text-powder hover:text-frost"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Refresh Realtime Status</span>
        </button>
      </div>

      {/* Disabled Flag Banner + Fallback */}
      {isDisabledByFlag ? (
        <div
          role="status"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-powder/35 bg-surface/10 p-3.5 text-xs text-frost"
        >
          <span>
            Backend <strong>REALTIME_VOICE_ENABLED</strong> is currently <code>false</code>. Enable
            it in <code>backend/.env</code> for development streaming or switch to Turn-Based Voice.
          </span>
          {onSwitchToTurnBasedFallback ? (
            <button
              type="button"
              onClick={onSwitchToTurnBasedFallback}
              className="rounded-xl bg-powder px-3 py-1.5 text-xs font-bold text-navy hover:bg-frost"
            >
              Use Turn-Based Fallback
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Privacy & Driver Safety Notice */}
      <div className="mt-4 rounded-2xl border border-powder/25 bg-surface/5 p-3.5 text-xs text-powder">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-coral" aria-hidden="true" />
          <div className="space-y-1.5">
            <p className="leading-relaxed text-frost">
              <strong>Real-Time Audio Processing Notice:</strong> Continuous PCM audio chunks stream
              to backend ElevenLabs Realtime STT and Google Gemini when a session is active. Audio
              transmitted during silence counts toward provider/daily limits.{' '}
              <strong className="text-coral">
                Drivers must interact only when safely parked — never while driving.
              </strong>{' '}
              No real vehicles, recovery trucks, or emergency services are dispatched.
            </p>
            <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-powder">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="h-4 w-4 rounded border-frost/30 accent-coral"
              />
              <span>
                I am safely parked and authorize continuous real-time microphone streaming.
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* Errors & Live Connection Status */}
      <div className="mt-4 space-y-3">
        <VoiceError error={error} onDismiss={clearError} />
        <ConnectionStatus
          state={state}
          realtimeSessionId={realtimeSessionId}
          realtimeStatus={realtimeStatus}
          latencies={latencies}
          usage={usage}
          underrunCount={underrunCount}
          reducedMotion={reducedMotion}
        />
      </div>

      {/* Controls & Live Transcript Split */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <LanguageSelector
            language={language}
            selectionMode={selectionMode}
            allowAutoDetect
            detectedLanguage={detectedLanguage}
            detectedProbability={detectedProbability}
            mixedLanguageDetected={mixedLanguageDetected}
            confirmationRequired={confirmationRequired}
            unsupportedNotice={unsupportedNotice}
            languageCatalog={languageCatalog}
            voiceProfile={voiceProfile}
            availableVoices={availableVoices}
            disabled={state === 'processing' || state === 'assistant_speaking'}
            onLanguageChange={changeLanguage}
            onVoiceProfileChange={changeVoiceProfile}
            onConfirmDetectedLanguage={confirmDetectedLanguage}
          />

          <AudioVisualizer
            mode={visualizerMode}
            micAnalyser={micAnalyser}
            playbackAnalyser={playbackAnalyser}
            isMuted={isMuted}
            reducedMotion={reducedMotion}
          />

          <div className="space-y-3 rounded-2xl border border-frost/15 bg-surface/5 p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              {canStart ? (
                <button
                  type="button"
                  disabled={!consentAccepted || isDisabledByFlag}
                  onClick={() => void startSession()}
                  className={cn(
                    'inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-coral px-4 text-xs font-bold text-navy hover:bg-coral-deep hover:text-frost',
                    (!consentAccepted || isDisabledByFlag) && 'cursor-not-allowed opacity-50',
                  )}
                >
                  <PhoneCall className="h-4 w-4" aria-hidden="true" />
                  <span>Start Realtime Session</span>
                </button>
              ) : null}

              {isActiveConnection ? (
                <>
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-pressed={isMuted}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-frost/20 bg-navy-mid px-3 text-xs font-semibold text-frost hover:border-powder"
                  >
                    {isMuted ? (
                      <>
                        <MicOff className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
                        <span>Unmute Mic</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5 text-powder" aria-hidden="true" />
                        <span>Mute Mic</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={state !== 'listening' && state !== 'user_speaking'}
                    onClick={commitTurnManual}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-powder px-3 text-xs font-bold text-navy hover:bg-frost disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Finish Speaking Now</span>
                  </button>

                  <InterruptButton state={state} onInterrupt={interruptAssistant} />
                </>
              ) : null}

              {state === 'error' &&
              consentAccepted &&
              !isDisabledByFlag &&
              reconnectAttempts < maxReconnectAttempts ? (
                <button
                  type="button"
                  onClick={() => void reconnectSession()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-powder px-3.5 text-xs font-bold text-navy hover:bg-frost"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    Reconnect ({reconnectAttempts}/{maxReconnectAttempts})
                  </span>
                </button>
              ) : null}

              {isActiveConnection ? (
                <>
                  <button
                    type="button"
                    onClick={resetSession}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-frost/20 px-3 text-xs font-semibold text-powder hover:text-frost"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                  <button
                    type="button"
                    onClick={endSession}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-coral/40 px-3 text-xs font-semibold text-coral hover:bg-coral/15"
                  >
                    <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>End Conversation</span>
                  </button>
                </>
              ) : null}
            </div>

            <div className="flex items-center gap-2.5 text-xs text-powder">
              <Volume2 className="h-4 w-4 shrink-0 text-powder" aria-hidden="true" />
              <label htmlFor="rt-voice-volume" className="text-[11px] font-semibold">
                AI Audio Volume
              </label>
              <input
                id="rt-voice-volume"
                type="range"
                min={0}
                max={100}
                value={Math.round(volume * 100)}
                onChange={(e) => setVolume(Number(e.target.value) / 100)}
                className="h-1.5 w-32 accent-coral"
              />
              <span className="font-mono text-[11px] text-frost">{Math.round(volume * 100)}%</span>
            </div>
          </div>
        </div>

        <div className="space-y-3 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-powder">
              Live Partial &amp; Final Transcripts
            </h3>
            {onSwitchToTurnBasedFallback ? (
              <button
                type="button"
                onClick={onSwitchToTurnBasedFallback}
                className="text-[11px] font-semibold text-powder underline-offset-2 hover:text-frost hover:underline"
              >
                Switch to Turn-Based Fallback
              </button>
            ) : null}
          </div>

          <div className="max-h-[420px] min-h-[280px] overflow-y-auto rounded-2xl border border-frost/10 bg-navy-mid/40 p-3">
            <LiveTranscript
              entries={entries}
              partialUserText={partialUserText}
              streamingAssistantText={streamingAssistantText}
            />
          </div>

          <AgentOperationalPanel agent={agentStatus} />

          <MemoryStatsPanel
            sessionId={realtimeSessionId}
            stats={memoryStats}
            localMessageCount={entries.length}
            currentLanguage={language}
            activeWorkflow={agentStatus?.workflow ?? null}
            onRefreshStats={() => void refreshMemoryStats()}
            onConfirmResetMemory={resetSession}
          />
        </div>
      </div>
    </section>
  );
}
