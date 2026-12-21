import { useState, type FormEvent } from 'react';
import { RefreshCw, Send, ShieldAlert } from 'lucide-react';
import { useReducedMotion } from '@/hooks';
import { useVoiceConversation } from '../hooks/useVoiceConversation';
import { AgentOperationalPanel } from './AgentOperationalPanel';
import { AudioVisualizer } from './AudioVisualizer';
import { ConversationTranscript } from './ConversationTranscript';
import { LanguageSelector } from './LanguageSelector';
import { MemoryStatsPanel } from './MemoryStatsPanel';
import { MicrophoneButton } from './MicrophoneButton';
import { VoiceControls } from './VoiceControls';
import { VoiceError } from './VoiceError';
import { VoiceStatus } from './VoiceStatus';

interface VoiceConversationProps {
  apiBaseUrl?: string;
}

export function VoiceConversation({ apiBaseUrl }: VoiceConversationProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const [consentAccepted, setConsentAccepted] = useState<boolean>(false);
  const [textDraft, setTextDraft] = useState<string>('');

  const {
    conversationState,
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
    backendHealth,
    sessionId,
    turnCount,
    maxTurns,
    messages,
    lastLatencies,
    agentStatus,
    memoryStats,
    error,
    mic,
    recorder,
    playback,
    setLanguage,
    confirmDetectedLanguage,
    setVoiceProfile,
    refreshBackendStatus,
    startConversation,
    startRecordingTurn,
    stopRecordingAndSubmit,
    cancelRecordingTurn,
    cancelPendingRequest,
    sendTextMessage,
    retryAudioForMessage,
    playMessageAudio,
    refreshMemoryStats,
    resetConversation,
    endConversation,
    clearError,
  } = useVoiceConversation({ apiBaseUrl });

  const isBusy =
    conversationState === 'uploading' ||
    conversationState === 'processing' ||
    conversationState === 'requesting_permission';

  const handleTextSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!textDraft.trim() || isBusy) return;
    const msg = textDraft;
    setTextDraft('');
    await sendTextMessage(msg);
  };

  const visualizerMode =
    conversationState === 'recording'
      ? 'recording'
      : conversationState === 'speaking' || playback.playbackState === 'playing'
        ? 'speaking'
        : isBusy
          ? 'processing'
          : 'idle';

  const formatUnsupported = recorder.supportedFormat === null;

  return (
    <section
      aria-label="FleetVoice AI live microphone conversation workspace"
      className="dark-surface rounded-card border border-navy bg-navy p-5 text-frost shadow-xl sm:p-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-frost/15 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-semibold text-frost">
              FleetVoice AI — Turn-Based Voice Conversation
            </h2>
            <span className="rounded-full border border-coral/40 bg-coral/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-coral">
              FastAPI · Gemini · ElevenLabs
            </span>
          </div>
          <p className="mt-1 text-xs text-powder">
            Record up to 30 seconds per turn in English, Tamil, Hindi, or Kannada to converse with
            the FleetVoice backend.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refreshBackendStatus()}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-frost/20 px-3 text-xs font-semibold text-powder hover:text-frost"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Refresh Backend Health</span>
        </button>
      </div>

      {/* Privacy & Driver Safety Disclosure */}
      <div className="mt-4 rounded-2xl border border-powder/25 bg-surface/5 p-3.5 text-xs text-powder">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-coral" aria-hidden="true" />
          <div className="space-y-1.5">
            <p className="leading-relaxed text-frost">
              <strong>Privacy &amp; Safety Notice:</strong> Recorded speech and text turns are sent
              to configured external AI providers (ElevenLabs and Google Gemini) through the backend
              API. Audio is held temporarily in memory for processing and is not stored permanently.
              <strong className="text-coral">
                {' '}
                Interact only when safely parked — never while driving.
              </strong>{' '}
              Responses provide guidance only and do not dispatch vehicles or modify live fleet
              databases.
            </p>
            <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-powder">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="h-4 w-4 rounded border-frost/30 accent-coral"
              />
              <span>I am safely parked and consent to external AI audio processing.</span>
            </label>
          </div>
        </div>
      </div>

      {/* Error & Status */}
      <div className="mt-4 space-y-3">
        <VoiceError error={error} onDismiss={clearError} />
        <VoiceStatus
          state={conversationState}
          elapsedSeconds={recorder.elapsedSeconds}
          turnCount={turnCount}
          maxTurns={maxTurns}
          sessionId={sessionId}
          lastLatencies={lastLatencies}
          backendHealth={backendHealth}
          reducedMotion={reducedMotion}
        />
      </div>

      {/* Two-Column Controls & Transcript */}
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
            disabled={isBusy || conversationState === 'recording'}
            onLanguageChange={setLanguage}
            onVoiceProfileChange={setVoiceProfile}
            onConfirmDetectedLanguage={confirmDetectedLanguage}
          />

          <AudioVisualizer
            mode={visualizerMode}
            micAnalyser={mic.analyserNode}
            playbackAnalyser={playback.analyserNode}
            isMuted={mic.isMuted}
            reducedMotion={reducedMotion}
          />

          <div className="space-y-3 rounded-2xl border border-frost/15 bg-surface/5 p-3.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <MicrophoneButton
                state={conversationState}
                isMuted={mic.isMuted}
                disabled={
                  formatUnsupported || !consentAccepted || mic.permissionState !== 'granted'
                }
                reducedMotion={reducedMotion}
                onStartRecording={startRecordingTurn}
                onStopRecording={() => void stopRecordingAndSubmit()}
              />

              {recorder.supportedFormat ? (
                <span className="text-[11px] text-powder">
                  Format: <strong className="text-frost">{recorder.supportedFormat.label}</strong>
                </span>
              ) : (
                <span className="text-[11px] font-semibold text-coral">
                  No compatible MediaRecorder audio format detected — use Text Fallback below.
                </span>
              )}
            </div>

            <VoiceControls
              state={conversationState}
              isMuted={mic.isMuted}
              hasActiveMic={mic.hasActiveStream}
              playbackState={playback.playbackState}
              hasReplayableAudio={playback.hasReplayableAudio}
              volume={playback.volume}
              consentAccepted={consentAccepted}
              onStartConversation={() => void startConversation()}
              onCancelRecording={cancelRecordingTurn}
              onCancelRequest={cancelPendingRequest}
              onToggleMute={mic.toggleMute}
              onPausePlayback={playback.pause}
              onResumePlayback={() => void playback.resume()}
              onReplayLast={() => void playback.replayLast()}
              onStopPlayback={playback.stop}
              onVolumeChange={playback.setVolume}
              onResetConversation={() => void resetConversation()}
              onEndConversation={() => void endConversation()}
            />
          </div>
        </div>

        <div className="flex flex-col justify-between space-y-3 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-powder">
              Conversation Transcript (Session Memory Only)
            </h3>
            <span className="text-[11px] text-powder">
              {messages.length > 0 ? `${messages.length} entries` : 'No messages yet'}
            </span>
          </div>

          <div className="max-h-[380px] flex-1 overflow-y-auto rounded-2xl border border-frost/10 bg-navy-mid/40 p-3">
            <ConversationTranscript
              messages={messages}
              isProcessing={isBusy}
              onPlayEntryAudio={(entry) => void playMessageAudio(entry)}
              onRetryEntryAudio={(id) => void retryAudioForMessage(id)}
            />
          </div>

          <AgentOperationalPanel agent={agentStatus} />

          <MemoryStatsPanel
            sessionId={sessionId}
            stats={memoryStats}
            localMessageCount={messages.length}
            currentLanguage={language}
            activeWorkflow={agentStatus?.workflow ?? null}
            onRefreshStats={() => void refreshMemoryStats()}
            onConfirmResetMemory={() => void resetConversation()}
          />

          {/* Text Chat Fallback when mic unavailable or format unsupported */}
          <form onSubmit={(e) => void handleTextSubmit(e)} className="flex gap-2">
            <input
              type="text"
              aria-label="Send logistics text fallback message"
              value={textDraft}
              disabled={isBusy}
              onChange={(e) => setTextDraft(e.target.value)}
              placeholder="Text chat fallback (uses Gemini temporary session cleanly)…"
              className="min-h-[40px] flex-1 rounded-xl border border-frost/20 bg-navy-mid px-3 text-xs text-frost placeholder:text-powder/60 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isBusy || !textDraft.trim()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-powder px-3.5 text-xs font-bold text-navy hover:bg-frost disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Send Text</span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
