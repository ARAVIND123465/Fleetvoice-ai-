import { useEffect, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { WORKSPACE_CREATION_STAGES } from '@/data/onboarding.mock';
import { useReducedMotion } from '@/hooks';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

interface WorkspaceCreationLoaderProps {
  onComplete: () => void;
}

export function WorkspaceCreationLoader({ onComplete }: WorkspaceCreationLoaderProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const [stageIndex, setStageIndex] = useState<number>(0);

  useEffect(() => {
    const stepMs = reducedMotion ? 120 : 480;
    const timer = window.setInterval(() => {
      setStageIndex((prev) => {
        if (prev >= WORKSPACE_CREATION_STAGES.length - 1) {
          window.clearInterval(timer);
          window.setTimeout(onComplete, reducedMotion ? 80 : 350);
          return prev;
        }
        return prev + 1;
      });
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [onComplete, reducedMotion]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-card border border-navy/15 bg-surface p-6 shadow-xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl font-semibold text-navy">
          Creating your simulated workspace…
        </h2>
        <Badge>Frontend simulation</Badge>
      </div>
      <p className="mt-2 text-sm text-navy-muted">
        Simulating workspace provisioning locally in your browser. No real backend or database
        records are created.
      </p>

      <ul className="mt-6 space-y-3">
        {WORKSPACE_CREATION_STAGES.map((stage, idx) => {
          const done = idx < stageIndex;
          const active = idx === stageIndex;
          return (
            <li
              key={stage}
              className={cn(
                'flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors',
                done && 'border-success/30 bg-success-soft text-navy',
                active && 'border-navy bg-powder-soft/60 text-navy',
                !done && !active && 'border-navy/10 bg-frost text-navy-muted',
              )}
            >
              {done ? (
                <Check className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
              ) : active ? (
                <Loader2
                  className={cn('h-4 w-4 shrink-0 text-navy', !reducedMotion && 'animate-spin')}
                  aria-hidden="true"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 rounded-full border border-navy/25"
                />
              )}
              <span>{stage}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
