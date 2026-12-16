import { useState } from 'react';
import { Play, Square, Volume2 } from 'lucide-react';
import { SIMULATED_VOICE_PROFILES } from '@/data/voiceProfiles.mock';
import { useReducedMotion } from '@/hooks';
import type { VoiceConfiguration } from '@/types/voiceAgent.types';
import { Waveform } from '@/components/LiveCall/Waveform';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { cn } from '@/lib/utils';

interface VoiceProfileSelectorProps {
  voice: VoiceConfiguration;
  onChange: (patch: Partial<VoiceConfiguration>) => void;
}

export function VoiceProfileSelector({ voice, onChange }: VoiceProfileSelectorProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const [previewProfileId, setPreviewProfileId] = useState<string | null>(null);

  return (
    <div className="space-y-5">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
            Simulated Voice Profiles
          </span>
          <StatusBadge tone="powder">No Live TTS Connected</StatusBadge>
        </div>

        <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {SIMULATED_VOICE_PROFILES.map((profile) => {
            const isSelected = voice.voiceProfileId === profile.id;
            const isPlaying = previewProfileId === profile.id;
            return (
              <div
                key={profile.id}
                className={cn(
                  'rounded-2xl border p-3.5 transition-colors',
                  isSelected ? 'border-navy bg-powder-soft/65' : 'border-navy/15 bg-frost/60',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onChange({ voiceProfileId: profile.id })}
                    className="flex-1 text-left"
                  >
                    <div className="flex items-center gap-1.5">
                      <Volume2 className="h-3.5 w-3.5 text-navy" aria-hidden="true" />
                      <strong className="text-xs font-bold text-navy">{profile.name}</strong>
                    </div>
                    <span className="mt-0.5 block text-[11px] text-navy-muted">
                      {profile.language} · {profile.accent}
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-label={
                      isPlaying ? `Stop preview ${profile.name}` : `Preview ${profile.name}`
                    }
                    onClick={() => setPreviewProfileId(isPlaying ? null : profile.id)}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-navy/15 bg-surface text-navy hover:bg-powder-soft"
                  >
                    {isPlaying ? (
                      <Square className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <p className="mt-2 rounded-lg bg-surface px-2.5 py-2 text-[11px] italic text-navy-muted">
                  &ldquo;{profile.sampleLine}&rdquo;
                </p>
                {isPlaying ? (
                  <div className="mt-2">
                    <Waveform active={true} reducedMotion={reducedMotion} />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="voice-speed"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Speaking Speed ({voice.speakingSpeed.toFixed(2)}x)
          </label>
          <input
            id="voice-speed"
            type="range"
            min="0.8"
            max="1.25"
            step="0.05"
            value={voice.speakingSpeed}
            onChange={(e) => onChange({ speakingSpeed: Number.parseFloat(e.target.value) })}
            className="mt-2 w-full accent-coral"
          />
        </div>

        <div>
          <label
            htmlFor="voice-tone"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Conversation Tone
          </label>
          <select
            id="voice-tone"
            value={voice.tone}
            onChange={(e) => onChange({ tone: e.target.value as VoiceConfiguration['tone'] })}
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          >
            <option value="Calm & Operational">Calm &amp; Operational</option>
            <option value="Clear & Empathetic">Clear &amp; Empathetic</option>
            <option value="Concise & Direct">Concise &amp; Direct</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="voice-style"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Response Style
          </label>
          <select
            id="voice-style"
            value={voice.responseStyle}
            onChange={(e) =>
              onChange({ responseStyle: e.target.value as VoiceConfiguration['responseStyle'] })
            }
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          >
            <option value="Structured Confirmation">Structured Confirmation</option>
            <option value="Conversational Guidance">Conversational Guidance</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="voice-interrupt"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Interruption Handling
          </label>
          <select
            id="voice-interrupt"
            value={voice.interruptionHandling}
            onChange={(e) =>
              onChange({
                interruptionHandling: e.target.value as VoiceConfiguration['interruptionHandling'],
              })
            }
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          >
            <option value="Pause & Listen Immediately">Pause &amp; Listen Immediately</option>
            <option value="Complete Critical Safety Prompt First">
              Complete Critical Safety Prompt First
            </option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="voice-greeting"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Opening Greeting
          </label>
          <textarea
            id="voice-greeting"
            rows={2}
            value={voice.openingGreeting}
            onChange={(e) => onChange({ openingGreeting: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-navy/15 bg-frost/80 p-2.5 text-xs text-navy"
          />
        </div>

        <div>
          <label
            htmlFor="voice-closing"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Closing Message
          </label>
          <textarea
            id="voice-closing"
            rows={2}
            value={voice.closingMessage}
            onChange={(e) => onChange({ closingMessage: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-navy/15 bg-frost/80 p-2.5 text-xs text-navy"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="voice-pronunciation"
          className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
        >
          Pronunciation &amp; Corridor Glossary Notes
        </label>
        <input
          id="voice-pronunciation"
          type="text"
          value={voice.pronunciationNotes}
          onChange={(e) => onChange({ pronunciationNotes: e.target.value })}
          className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost/80 px-3 text-xs text-navy"
        />
      </div>
    </div>
  );
}
