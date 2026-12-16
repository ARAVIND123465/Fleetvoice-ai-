import { useReducedMotion } from '@/hooks';
import { cn } from '@/lib/utils';

interface VoiceWaveformProps {
  active: boolean;
}

const BARS = Array.from({ length: 28 }, (_, i) => i);

export function VoiceWaveform({ active }: VoiceWaveformProps): JSX.Element {
  const reducedMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="flex h-9 items-center gap-[3px] rounded-xl border border-frost/15 bg-surface/5 px-3"
    >
      {BARS.map((bar) => (
        <span
          key={bar}
          style={
            reducedMotion || !active
              ? { height: '24%' }
              : { animationDelay: `${(bar % 5) * 140}ms` }
          }
          className={cn(
            'flex-1 rounded-full',
            active && !reducedMotion ? 'h-[20%] animate-wave-bar bg-coral' : 'h-[24%] bg-powder/60',
          )}
        />
      ))}
    </div>
  );
}
