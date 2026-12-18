import { AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import type { RecoveryOption } from '@/types/recovery.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface RecoveryOptionCardProps {
  option: RecoveryOption;
  selected: boolean;
  onSelect: (option: RecoveryOption) => void;
}

export function RecoveryOptionCard({
  option,
  selected,
  onSelect,
}: RecoveryOptionCardProps): JSX.Element {
  const tone =
    option.recommendationStatus === 'Recommended'
      ? 'success'
      : option.recommendationStatus === 'Blocked'
        ? 'coral'
        : 'powder';

  return (
    <article
      className={`fv-card flex flex-col justify-between gap-3 p-4 text-xs transition-colors ${
        selected ? 'border-coral bg-powder-soft/35' : ''
      }`}
    >
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <StatusBadge tone={tone}>{option.recommendationStatus}</StatusBadge>
          {option.requiredApproval ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-coral-soft px-2 py-0.5 text-[10px] font-bold text-coral-ink">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              Approval Required
            </span>
          ) : null}
        </div>

        <h3 className="font-display text-base font-semibold text-navy">{option.title}</h3>
        <p className="leading-relaxed text-navy-muted">{option.description}</p>

        <dl className="grid grid-cols-2 gap-2 rounded-xl border border-navy/10 bg-frost/60 p-2.5 text-[11px]">
          <div>
            <dt className="text-navy-muted">Est. Delay Impact</dt>
            <dd className="font-mono font-bold text-navy">+{option.estimatedDelayMinutes} min</dd>
          </div>
          <div>
            <dt className="text-navy-muted">Mock Cost Estimate</dt>
            <dd className="font-mono font-bold text-navy">
              {option.estimatedCostInr !== null ? `INR ${option.estimatedCostInr}` : 'Review N/A'}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-navy-muted">Vehicle / Driver Check (Simulated)</dt>
            <dd className="font-semibold text-navy">
              {option.vehicleAvailabilityNote} · {option.driverAvailabilityNote}
            </dd>
          </div>
        </dl>

        {option.risks.length > 0 ? (
          <p className="inline-flex items-start gap-1 text-[11px] text-navy-muted">
            <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-coral-deep" aria-hidden="true" />
            <span>{option.risks.join(' ')}</span>
          </p>
        ) : null}
      </div>

      <button
        type="button"
        disabled={option.recommendationStatus === 'Blocked'}
        onClick={() => onSelect(option)}
        className={
          selected
            ? 'inline-flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-xl bg-navy font-semibold text-frost'
            : 'btn-primary min-h-[34px] w-full text-xs disabled:opacity-45'
        }
      >
        {selected ? (
          <>
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Selected for Plan
          </>
        ) : (
          'Use Option in Recovery Plan'
        )}
      </button>
    </article>
  );
}
