import { computeFieldDiff } from '@/services/audit.service';
import type { AuditEvent } from '@/types/audit.types';

export function AuditChangeComparison({ event }: { event: AuditEvent }): JSX.Element {
  const rows = computeFieldDiff(event.beforeFields, event.afterFields);

  return (
    <section className="fv-card space-y-3 p-5 text-xs">
      <div className="border-b border-navy/10 pb-2.5">
        <strong className="font-display text-base font-semibold text-navy">
          Before vs. After State Comparison (Redacted)
        </strong>
        <p className="text-[11px] text-navy-muted">
          Previous: <strong className="text-navy">{event.previousValueSummary}</strong> → Updated:{' '}
          <strong className="text-navy">{event.updatedValueSummary}</strong>
        </p>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-navy/10 bg-frost/60 p-3 text-navy-muted">
          Summary-level change only — granular field delta snapshot was not emitted on this event
          type.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-navy/10">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/75 text-[10px] uppercase text-navy-muted">
                <th className="px-3 py-2 font-semibold">Field</th>
                <th className="px-3 py-2 font-semibold">Change Kind</th>
                <th className="px-3 py-2 font-semibold">Previous Value</th>
                <th className="px-3 py-2 font-semibold">Updated Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {rows.map((r) => (
                <tr key={r.field}>
                  <td className="px-3 py-2 font-mono font-semibold text-navy">{r.field}</td>
                  <td className="px-3 py-2">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                        r.kind === 'added'
                          ? 'bg-success-soft text-success'
                          : r.kind === 'removed'
                            ? 'bg-coral-soft text-coral-ink'
                            : r.kind === 'modified'
                              ? 'bg-powder-soft text-navy'
                              : 'bg-frost text-navy-muted'
                      }`}
                    >
                      {r.kind}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-mono text-navy-muted">{r.beforeValue}</td>
                  <td className="px-3 py-2 font-mono font-semibold text-navy">{r.afterValue}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
