import { AlertTriangle } from 'lucide-react';
import type { EscalationRecord } from '../types/approval.types';

export interface EscalationPanelProps {
  escalations: EscalationRecord[];
}

export function EscalationPanel({ escalations }: EscalationPanelProps): JSX.Element {
  return (
    <div className="fv-card space-y-2 p-4">
      <div className="flex items-center justify-between gap-2">
        <h4 className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy">
          <AlertTriangle className="h-4 w-4 text-coral-ink" aria-hidden="true" />
          Escalations
        </h4>
        <span className="rounded-full bg-coral-soft px-2 py-0.5 text-[11px] font-semibold text-coral-ink">
          Simulated
        </span>
      </div>
      {escalations.length === 0 ? (
        <p className="text-xs text-navy-muted">No escalations recorded for this approval.</p>
      ) : (
        <ul className="space-y-2">
          {escalations.map((esc) => (
            <li
              key={esc.escalation_id}
              className="rounded-xl border border-coral/25 bg-coral-soft/40 p-2.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <strong className="font-mono text-navy">{esc.escalation_id}</strong>
                <span className="text-[11px] font-semibold uppercase text-coral-ink">
                  {esc.target_role.replace(/_/g, ' ')}
                </span>
              </div>
              <p className="mt-1 text-navy">{esc.reason}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
