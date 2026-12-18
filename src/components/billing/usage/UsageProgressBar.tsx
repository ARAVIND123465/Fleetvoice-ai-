import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { AllowanceState } from '@/types/usage.types';

export function UsageProgressBar({
  label,
  pct,
  state,
}: {
  label: string;
  pct: number | null;
  state: AllowanceState;
}): JSX.Element {
  const reducedMotion = useReducedMotion();
  const clamped = pct === null ? 35 : Math.min(100, Math.max(0, pct));

  const fillClass =
    state === 'Overage preview' || state === 'Limit reached'
      ? 'bg-coral'
      : state === 'Approaching limit'
        ? 'bg-powder-deep'
        : state === 'Unlimited demonstration allowance'
          ? 'bg-success'
          : 'bg-navy';

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-semibold text-navy">{label}</span>
        <span className="font-mono font-semibold text-navy-muted">
          {pct !== null ? `${pct}%` : 'Unlimited'} · {state}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={pct ?? 0}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2.5 w-full overflow-hidden rounded-full bg-frost"
      >
        <div
          className={`h-full rounded-full ${fillClass} ${reducedMotion ? '' : 'transition-all duration-300'}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
