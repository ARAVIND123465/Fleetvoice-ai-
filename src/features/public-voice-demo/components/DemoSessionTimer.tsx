import { Clock, MessageSquare, Wifi } from 'lucide-react';
import { formatDuration } from '@/features/voice-ai/utils/audio';
import { cn } from '@/lib/utils';
import type { PublicDemoLifecycleState, PublicDemoTransportMode } from '../types/demo.types';

interface DemoSessionTimerProps {
  remainingSeconds: number;
  maxSessionSeconds: number;
  turnCount: number;
  maxTurns: number;
  transportMode: PublicDemoTransportMode;
  state: PublicDemoLifecycleState;
  warningThresholdReached: boolean;
}

const TRANSPORT_LABEL: Record<PublicDemoTransportMode, string> = {
  realtime: 'Realtime Stream',
  turn_based: 'Turn-Based Voice',
  text: 'Text Fallback',
};

export function DemoSessionTimer({
  remainingSeconds,
  maxSessionSeconds,
  turnCount,
  maxTurns,
  transportMode,
  state,
  warningThresholdReached,
}: DemoSessionTimerProps): JSX.Element {
  const safeRemaining = Math.max(0, Math.min(remainingSeconds, maxSessionSeconds));

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-frost/15 bg-navy-mid px-3 py-2 text-[11px]">
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 font-mono font-bold text-frost">
          <Wifi className="h-3.5 w-3.5 text-powder" aria-hidden="true" />
          {TRANSPORT_LABEL[transportMode]}
        </span>

        <span className="inline-flex items-center gap-1.5 font-mono text-powder">
          <MessageSquare className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
          Turns: <strong className="text-frost">{turnCount}</strong>/{maxTurns}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <span
          aria-live="off"
          aria-label={`Session time remaining ${formatDuration(safeRemaining)}`}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono font-bold',
            state === 'session_expired'
              ? 'border-coral/50 bg-coral/20 text-coral'
              : warningThresholdReached
                ? 'border-coral/40 bg-coral/15 text-coral'
                : 'border-frost/20 bg-surface/10 text-frost',
          )}
        >
          <Clock className="h-3 w-3" aria-hidden="true" />
          {formatDuration(safeRemaining)}
        </span>
      </div>
    </div>
  );
}
