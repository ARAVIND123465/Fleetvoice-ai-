import { cn } from '@/lib/utils';

interface WaveformProps {
  active: boolean;
  reducedMotion: boolean;
}

const BARS = Array.from({ length: 26 }, (_, idx) => idx);

export function Waveform({ active, reducedMotion }: WaveformProps): JSX.Element {
  return (
    <div aria-hidden="true" className="mt-3 flex h-8 items-center gap-[3px]">
      {BARS.map((bar) => (
        <span
          key={bar}
          style={
            reducedMotion || !active
              ? { height: '24%' }
              : { animationDelay: `${(bar % 4) * 160}ms` }
          }
          className={cn(
            'flex-1 rounded-[3px] bg-navy',
            active && !reducedMotion ? 'h-[18%] animate-wave-bar' : 'h-[24%]',
          )}
        />
      ))}
    </div>
  );
}
