import { AudioLines, AlertCircle, Calendar } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { VoiceError } from '@/features/voice-ai/components/VoiceError';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { usePublicVoiceDemo } from '../hooks/usePublicVoiceDemo';
import { DemoCallControls } from './DemoCallControls';
import { DemoConversationTranscript } from './DemoConversationTranscript';
import { DemoLanguageSelector } from './DemoLanguageSelector';
import { DemoPrivacyNotice } from './DemoPrivacyNotice';
import { DemoSessionTimer } from './DemoSessionTimer';
import { DemoVoiceVisualizer } from './DemoVoiceVisualizer';

export interface VoiceDemoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialScenarioId?: string;
}

export function VoiceDemoDialog({
  open,
  onOpenChange,
  initialScenarioId,
}: VoiceDemoDialogProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const demo = usePublicVoiceDemo({ isOpen: open });

  const demoDisabledByServer = demo.demoStatus !== null && !demo.demoStatus.enabled;
  const backendUnconfigured = demo.demoStatus?.status === 'not_configured';

  const handleOpenChange = (nextOpen: boolean): void => {
    if (!nextOpen) {
      demo.cleanupOnClose();
    }
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto rounded-3xl border border-frost/15 bg-navy p-5 text-frost shadow-2xl sm:p-6">
        <div className="pr-8">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-coral text-navy shadow-sm">
              <AudioLines className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <DialogTitle className="font-display text-xl font-bold tracking-tight text-frost sm:text-2xl">
                Talk to <span className="italic text-coral">FleetVoice AI</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-powder">
                Interactive multilingual logistics voice assistant · No sign-up required
              </DialogDescription>
            </div>
          </div>
        </div>

        <div className="mt-4 space-y-3.5">
          {demoDisabledByServer ? (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-2xl border border-coral/35 bg-coral/15 p-3 text-xs text-frost"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-coral" aria-hidden="true" />
              <div>
                <p className="font-semibold">Public voice demo is currently paused</p>
                <p className="mt-0.5 text-powder">
                  Interactive public sessions are disabled in this server configuration. Book a live
                  guided walkthrough or sign in to explore Workspace Studio.
                </p>
              </div>
            </div>
          ) : null}

          {backendUnconfigured ? (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-2xl border border-powder/35 bg-powder/10 p-3 text-xs text-frost"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-powder" aria-hidden="true" />
              <div>
                <p className="font-semibold">AI provider keys pending configuration</p>
                <p className="mt-0.5 text-powder">
                  Live LLM/speech keys are not configured on this backend instance yet.
                </p>
              </div>
            </div>
          ) : null}

          <DemoSessionTimer
            remainingSeconds={demo.remainingSeconds}
            maxSessionSeconds={demo.maxSessionSeconds}
            turnCount={demo.turnCount}
            maxTurns={demo.maxTurns}
            transportMode={demo.transportMode}
            state={demo.state}
            warningThresholdReached={demo.warningThresholdReached}
          />

          <DemoLanguageSelector
            language={demo.language}
            selectionMode={demo.selectionMode}
            activeResponseLanguage={demo.activeResponseLanguage}
            detectedLanguage={demo.detectedLanguage}
            detectedProbability={demo.detectedProbability}
            mixedLanguageDetected={demo.mixedLanguageDetected}
            confirmationRequired={demo.confirmationRequired}
            unsupportedNotice={demo.unsupportedNotice}
            disabled={demo.state === 'processing' || demo.state === 'connecting'}
            onLanguageChange={(lang) => void demo.changeLanguage(lang)}
            onConfirmDetectedLanguage={(lang) => void demo.confirmDetectedLanguage(lang)}
          />

          <DemoVoiceVisualizer
            state={demo.state}
            isMuted={demo.isMuted}
            micAnalyser={demo.micAnalyser}
            playbackAnalyser={demo.playbackAnalyser}
            reducedMotion={reducedMotion}
          />

          <VoiceError error={demo.error} onDismiss={demo.clearError} />

          <DemoConversationTranscript
            messages={demo.messages}
            partialUserText={demo.partialUserText}
            streamingAssistantText={demo.streamingAssistantText}
            scenariosDisabled={
              demoDisabledByServer ||
              demo.state === 'session_expired' ||
              demo.state === 'ended' ||
              demo.turnLimitReached ||
              demo.state === 'processing'
            }
            onSelectScenario={(scenario) =>
              void demo.sendTextTurn(scenario.samplePrompt, scenario.id)
            }
            onReplayAudio={(entry) => void demo.replayMessageAudio(entry)}
          />

          <DemoCallControls
            state={demo.state}
            transportMode={demo.transportMode}
            hasActiveMic={demo.hasActiveMic}
            isMuted={demo.isMuted}
            isTurnRecording={demo.isTurnRecording}
            recordingElapsedSeconds={demo.recordingElapsedSeconds}
            demoDisabled={demoDisabledByServer}
            turnLimitReached={demo.turnLimitReached}
            onStartVoice={() => void demo.startVoiceConversation(initialScenarioId)}
            onSwitchToVoice={() => void demo.switchToVoice()}
            onToggleTurnRecording={() => void demo.toggleTurnRecording()}
            onToggleMute={demo.toggleMute}
            onInterrupt={demo.interruptAssistant}
            onEndCall={demo.endCall}
            onReset={demo.resetDemo}
            onSendText={(msg) => demo.sendTextTurn(msg, initialScenarioId)}
          />

          <DemoPrivacyNotice disclaimer={demo.session?.disclaimer} />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-frost/10 pt-3 text-[11px] text-powder">
            <span>Want dedicated phone lines &amp; TMS workflows?</span>
            <div className="flex items-center gap-3">
              <a
                href="mailto:hello@example.com?subject=FleetVoice%20AI%20Demo%20Request"
                className="inline-flex items-center gap-1 font-semibold text-coral hover:underline"
              >
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                Book a Demo
              </a>
              <button
                type="button"
                onClick={() => handleOpenChange(false)}
                className="rounded-lg border border-frost/20 px-2.5 py-1 text-frost hover:bg-surface/10"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
