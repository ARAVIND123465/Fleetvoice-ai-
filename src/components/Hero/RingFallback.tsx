import { AlertTriangle, Clock, PhoneCall, RefreshCw, ArrowRightLeft } from 'lucide-react';
import { RING_PANELS, type RingPanelItem } from '@/data/hero';
import { useReducedMotion } from '@/hooks';
import { cn } from '@/lib/utils';

interface RingFallbackProps {
  paused: boolean;
}

export function PanelIcon({ iconName }: { iconName: RingPanelItem['iconName'] }): JSX.Element {
  const iconClass = 'h-3.5 w-3.5';
  switch (iconName) {
    case 'alert':
      return <AlertTriangle className={iconClass} aria-hidden="true" />;
    case 'clock':
      return <Clock className={iconClass} aria-hidden="true" />;
    case 'phone':
      return <PhoneCall className={iconClass} aria-hidden="true" />;
    case 'refresh':
      return <RefreshCw className={iconClass} aria-hidden="true" />;
    case 'handoff':
      return <ArrowRightLeft className={iconClass} aria-hidden="true" />;
  }
}

export function RingFallback({ paused }: RingFallbackProps): JSX.Element {
  const reducedMotion = useReducedMotion();

  if (reducedMotion) {
    return <div className="h-10" aria-hidden="true" />;
  }

  return (
    <div
      aria-hidden="true"
      className={cn(
        'ring-3d pointer-events-none absolute left-1/2 top-9 -ml-[62px] -mt-[71px] h-[142px] w-[124px] animate-ring-spin',
        paused && '[animation-play-state:paused]',
      )}
    >
      {RING_PANELS.map((panel, index) => {
        const angle = index * 72;
        const isDark = index % 2 === 0;
        return (
          <div
            key={panel.id}
            style={{ transform: `rotateY(${angle}deg) translateZ(var(--ring-z))` }}
            className={cn(
              'ring-panel absolute inset-0 rounded-2xl border border-navy/15 p-3 text-left text-[11px] leading-snug shadow-[0_16px_34px_rgba(11,20,38,0.16)]',
              isDark
                ? 'bg-gradient-to-br from-navy to-navy-mid text-frost'
                : 'bg-surface/95 text-navy',
            )}
          >
            <div className="grid h-6 w-6 place-items-center rounded-lg bg-coral text-navy">
              <PanelIcon iconName={panel.iconName} />
            </div>
            <strong className="mt-2 block font-display text-[15px] font-semibold">
              {panel.title}
            </strong>
            <span className={isDark ? 'text-powder-soft' : 'text-navy-muted'}>
              {panel.subtitle}
            </span>
          </div>
        );
      })}
    </div>
  );
}
