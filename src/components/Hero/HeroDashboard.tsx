import { useEffect, useState } from 'react';
import { HERO_STEP_MESSAGES } from '@/data/hero';
import { useReducedMotion } from '@/hooks';
import { cn } from '@/lib/utils';

interface HeroDashboardProps {
  tilt: { rotateX: number; rotateY: number };
}

const STEP_SYMBOLS = ['!', '☎', '🏭', '✓'] as const;
const WAVE_BARS = Array.from({ length: 24 }, (_, idx) => idx);

export function HeroDashboard({ tilt }: HeroDashboardProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const [stepIndex, setStepIndex] = useState<number>(() =>
    reducedMotion ? STEP_SYMBOLS.length - 1 : 0,
  );

  useEffect(() => {
    if (reducedMotion) {
      setStepIndex(STEP_SYMBOLS.length - 1);
      return;
    }

    const timer = window.setTimeout(
      () => {
        setStepIndex((prev) => (prev + 1) % (STEP_SYMBOLS.length + 1));
      },
      stepIndex === 0 ? 1400 : 1100,
    );

    return () => window.clearTimeout(timer);
  }, [stepIndex, reducedMotion]);

  const activeMessage =
    HERO_STEP_MESSAGES[Math.min(stepIndex, HERO_STEP_MESSAGES.length - 1)] ?? HERO_STEP_MESSAGES[0];

  return (
    <div
      style={
        reducedMotion
          ? undefined
          : {
              transform: `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
              transformStyle: 'preserve-3d',
            }
      }
      className="relative z-10 grid grid-cols-1 gap-3.5 rounded-[22px] border border-navy/15 bg-surface p-4 text-left shadow-[0_44px_86px_rgba(11,20,38,0.18)] transition-transform duration-200 ease-out md:grid-cols-[1.45fr_1fr]"
    >
      <div className="fv-card min-w-0 p-4 shadow-[0_14px_30px_rgba(11,20,38,0.09)]">
        <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-navy-muted">
          Simulated scenario · KA-01
        </span>
        <div className="my-3.5 flex items-center" aria-hidden="true">
          {STEP_SYMBOLS.map((symbol, idx) => {
            const isCompleted = idx < stepIndex;
            const isCurrent = idx === stepIndex;
            return (
              <div key={symbol} className="contents">
                <div
                  className={cn(
                    'grid h-9 w-9 flex-none place-items-center rounded-full border-[1.5px] text-sm transition-all duration-300',
                    isCompleted && 'border-navy bg-navy text-frost',
                    isCurrent &&
                      'border-coral bg-coral text-navy shadow-[0_0_0_6px_rgba(255,122,89,0.28)]',
                    !isCompleted && !isCurrent && 'border-navy/15 bg-surface text-navy',
                  )}
                >
                  {symbol}
                </div>
                {idx < STEP_SYMBOLS.length - 1 ? (
                  <div className="relative h-0.5 flex-1 overflow-hidden bg-navy/15">
                    <span
                      className={cn(
                        'absolute inset-0 origin-left bg-navy transition-transform duration-500',
                        isCompleted ? 'scale-x-100' : 'scale-x-0',
                      )}
                    />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
        <p aria-live="polite" className="min-h-[44px] text-sm text-navy-muted">
          {activeMessage}
        </p>
      </div>

      <div className="fv-card min-w-0 p-4 shadow-[0_14px_30px_rgba(11,20,38,0.09)]">
        <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-navy-muted">
          Agent on call
        </span>
        <div className="mt-3 flex items-center gap-2.5">
          <div
            aria-hidden="true"
            className="relative grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-navy font-extrabold text-frost"
          >
            F
            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-surface bg-success" />
          </div>
          <div>
            <strong className="block text-sm font-bold text-navy">FleetVoice AI</strong>
            <span className="text-xs text-navy-muted">Speaking Tamil · Simulated</span>
          </div>
        </div>
        <div aria-hidden="true" className="mt-3 flex h-8 items-center gap-[3px]">
          {WAVE_BARS.map((bar) => (
            <span
              key={bar}
              style={reducedMotion ? { height: '28%' } : { animationDelay: `${(bar % 4) * 160}ms` }}
              className={cn(
                'flex-1 rounded-[3px] bg-navy',
                reducedMotion ? 'h-[28%]' : 'h-[20%] animate-wave-bar',
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
