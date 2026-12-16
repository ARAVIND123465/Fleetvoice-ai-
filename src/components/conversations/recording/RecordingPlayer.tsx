import { useEffect, useState } from 'react';
import { Lock, Pause, Play, Volume2 } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import type { CallRecording } from '@/types/call.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { VoiceWaveform } from '@/components/voice-agents/playground/VoiceWaveform';
import { formatDurationClock } from '@/services/mockConversation.service';

interface RecordingPlayerProps {
  recording: CallRecording;
  onTimeUpdate?: (seconds: number) => void;
}

export function RecordingPlayer({ recording, onTimeUpdate }: RecordingPlayerProps): JSX.Element {
  const role = useAuthStore((s) => s.user.role);
  const restricted = role === 'Viewer';

  const [playing, setPlaying] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [speed, setSpeed] = useState<number>(1);
  const [volume, setVolume] = useState<number>(80);

  useEffect(() => {
    if (!playing || restricted) return undefined;
    const stepMs = Math.round(1000 / speed);
    const timer = window.setInterval(() => {
      setCurrentSec((prev) => {
        const next = prev + 1;
        if (next >= recording.durationSec) {
          setPlaying(false);
          onTimeUpdate?.(recording.durationSec);
          return recording.durationSec;
        }
        onTimeUpdate?.(next);
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [playing, restricted, speed, recording.durationSec, onTimeUpdate]);

  if (restricted) {
    return (
      <div
        role="alert"
        className="flex items-start gap-3 rounded-2xl border border-coral-deep/25 bg-coral-soft/50 p-4 text-xs"
      >
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-coral-ink" aria-hidden="true" />
        <div>
          <strong className="block text-navy">Recording Preview Restricted for {role}</strong>
          <p className="mt-0.5 text-navy-muted">
            Simulated recording timeline playback requires Dispatcher, Analyst, Manager, or Admin
            role permissions. Switch roles in the profile menu to preview.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="dark-surface space-y-3 rounded-2xl border border-navy bg-navy p-4 text-frost">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone="powder">Timeline Simulation</StatusBadge>
          <span className="text-[11px] text-powder">{recording.consentStatus}</span>
        </div>
        <span className="text-[11px] text-powder">{recording.simulationModeLabel}</span>
      </div>

      <VoiceWaveform active={playing} />

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => {
            if (currentSec >= recording.durationSec) setCurrentSec(0);
            setPlaying((p) => !p);
          }}
          aria-label={playing ? 'Pause recording simulation' : 'Play recording simulation'}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-coral text-navy hover:bg-coral-deep hover:text-frost"
        >
          {playing ? (
            <Pause className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        <span className="font-mono text-xs text-frost">
          {formatDurationClock(currentSec)} / {formatDurationClock(recording.durationSec)}
        </span>

        <input
          type="range"
          aria-label="Seek simulated recording timeline"
          min={0}
          max={Math.max(1, recording.durationSec)}
          value={currentSec}
          onChange={(e) => {
            const val = Number.parseInt(e.target.value, 10) || 0;
            setCurrentSec(val);
            onTimeUpdate?.(val);
          }}
          className="min-w-[140px] flex-1 accent-coral"
        />

        <select
          aria-label="Playback speed"
          value={speed}
          onChange={(e) => setSpeed(Number.parseFloat(e.target.value))}
          className="min-h-[32px] rounded-lg border border-frost/20 bg-navy-mid px-2 text-xs font-semibold text-frost"
        >
          <option value={0.75}>0.75x</option>
          <option value={1}>1x</option>
          <option value={1.25}>1.25x</option>
          <option value={1.5}>1.5x</option>
        </select>

        <div className="flex items-center gap-1.5">
          <Volume2 className="h-3.5 w-3.5 text-powder" aria-hidden="true" />
          <input
            type="range"
            aria-label="Simulated volume"
            min={0}
            max={100}
            value={volume}
            onChange={(e) => setVolume(Number.parseInt(e.target.value, 10) || 0)}
            className="w-16 accent-powder"
          />
        </div>
      </div>

      {recording.timelineMarkers.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 border-t border-frost/15 pt-2.5">
          {recording.timelineMarkers.map((marker) => (
            <button
              key={marker.label}
              type="button"
              onClick={() => {
                setCurrentSec(marker.seconds);
                onTimeUpdate?.(marker.seconds);
              }}
              className="rounded-full border border-frost/20 bg-surface/10 px-2.5 py-0.5 text-[10px] font-semibold text-powder hover:text-frost"
            >
              {formatDurationClock(marker.seconds)} · {marker.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
