import { useState } from 'react';
import { Check, ShieldAlert, UserCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Escalation } from '@/types/incident.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';

const ESCALATION_ROLES = [
  'Dispatcher',
  'Fleet Manager',
  'Operations Manager',
  'Organization Owner',
];
const OWNERS = ['Deepak K.', 'Meera S.', 'Ananya R.', 'Aravindhan R.'];

interface EscalationTableProps {
  escalations: ReadonlyArray<Escalation>;
  onAcknowledge: (escalationId: string) => void;
  onResolve: (escalationId: string, note: string) => void;
  onReassign: (
    escalationId: string,
    ownerName: string,
    escalatedToRole: string,
    deadline: string,
    note: string,
  ) => void;
}

export function EscalationTable({
  escalations,
  onAcknowledge,
  onResolve,
  onReassign,
}: EscalationTableProps): JSX.Element {
  const [selectedRoleMap, setSelectedRoleMap] = useState<Record<string, string>>({});
  const [selectedOwnerMap, setSelectedOwnerMap] = useState<Record<string, string>>({});

  if (escalations.length === 0) {
    return (
      <EmptyState
        title="No active incident escalations"
        description="SLA warnings, tool failures, and verification blocks escalated to management appear here."
      />
    );
  }

  return (
    <div className="space-y-3 text-xs">
      {escalations.map((esc) => {
        const nextRole = selectedRoleMap[esc.id] ?? esc.escalatedToRole;
        const nextOwner =
          selectedOwnerMap[esc.id] ?? (esc.ownerName === 'Unassigned' ? OWNERS[0] : esc.ownerName);

        return (
          <article key={esc.id} className="fv-card space-y-3 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-navy">{esc.id}</span>
                  <StatusBadge
                    tone={
                      esc.status === 'Resolved'
                        ? 'success'
                        : esc.status === 'Active' || esc.status === 'Re-escalated'
                          ? 'coral'
                          : 'powder'
                    }
                  >
                    <ShieldAlert className="mr-1 inline h-3 w-3" aria-hidden="true" />
                    {esc.status}
                  </StatusBadge>
                  <span className="font-semibold text-coral-ink">{esc.reason}</span>
                </div>
                <Link
                  to={`/app/incidents/${esc.incidentId}`}
                  className="mt-1 block font-display text-base font-semibold text-navy hover:underline"
                >
                  {esc.incidentId} · {esc.incidentTitle}
                </Link>
                <p className="mt-0.5 text-navy-muted">
                  Current Owner: <strong className="text-navy">{esc.ownerName}</strong> · Target
                  Role: <strong className="text-navy">{esc.escalatedToRole}</strong> · Review
                  Deadline: {esc.reviewDeadlineTimestamp}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {esc.status === 'Active' || esc.status === 'Re-escalated' ? (
                  <button
                    type="button"
                    onClick={() => onAcknowledge(esc.id)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-navy px-2.5 font-semibold text-frost hover:bg-navy-mid"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Acknowledge
                  </button>
                ) : null}
                {esc.status !== 'Resolved' ? (
                  <button
                    type="button"
                    onClick={() =>
                      onResolve(esc.id, 'Escalation review completed by operator (Simulated).')
                    }
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-success/30 bg-success-soft px-2.5 font-semibold text-success"
                  >
                    Resolve Escalation
                  </button>
                ) : null}
              </div>
            </div>

            <div className="rounded-xl border border-navy/10 bg-frost/60 p-3">
              <strong className="block text-[11px] uppercase text-navy-muted">
                Escalation History
              </strong>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-navy-muted">
                {esc.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </div>

            {esc.status !== 'Resolved' ? (
              <div className="flex flex-wrap items-center gap-2 border-t border-navy/10 pt-2.5">
                <select
                  aria-label={`Select owner for ${esc.id}`}
                  value={nextOwner}
                  onChange={(e) =>
                    setSelectedOwnerMap((prev) => ({ ...prev, [esc.id]: e.target.value }))
                  }
                  className="h-8 rounded-lg border border-navy/15 bg-frost px-2 text-navy"
                >
                  {OWNERS.map((op) => (
                    <option key={op} value={op}>
                      {op}
                    </option>
                  ))}
                </select>

                <select
                  aria-label={`Escalate role for ${esc.id}`}
                  value={nextRole}
                  onChange={(e) =>
                    setSelectedRoleMap((prev) => ({ ...prev, [esc.id]: e.target.value }))
                  }
                  className="h-8 rounded-lg border border-navy/15 bg-frost px-2 text-navy"
                >
                  {ESCALATION_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() =>
                    onReassign(
                      esc.id,
                      nextOwner,
                      nextRole,
                      '2026-12-16 15:30 IST (Updated)',
                      `Re-escalated ownership to ${nextOwner} (${nextRole}).`,
                    )
                  }
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-navy/15 bg-surface px-3 font-semibold text-navy hover:bg-powder-soft"
                >
                  <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Transfer Ownership / Re-escalate
                </button>
              </div>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}
