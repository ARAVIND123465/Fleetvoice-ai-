import { useSuperAdminStore } from '@/stores/superAdmin.store';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function PlatformAuditPanel(): JSX.Element {
  const platformAuditEvents = useSuperAdminStore((s) => s.platformAuditEvents);

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-2xl border border-powder-deep/35 bg-powder-soft/30 p-4 text-navy">
        <strong>Platform Audit Isolation:</strong> Internal operator actions (tenant suspensions,
        plan versioning, flag rollouts, support notes) are logged exclusively here and remain
        separate from customer organization audit logs inside <code>/app/audit-logs</code>.
      </div>

      <div className="fv-card overflow-x-auto p-0">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-navy/10 bg-frost/75 text-[10px] uppercase text-navy-muted">
              <th className="px-4 py-3 font-semibold">Event ID</th>
              <th className="px-4 py-3 font-semibold">Operator</th>
              <th className="px-4 py-3 font-semibold">Category &amp; Action</th>
              <th className="px-4 py-3 font-semibold">Target</th>
              <th className="px-4 py-3 font-semibold">Documented Reason</th>
              <th className="px-4 py-3 font-semibold">Outcome</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            {platformAuditEvents.map((ev) => (
              <tr key={ev.id} className="hover:bg-frost/50">
                <td className="px-4 py-3 font-mono font-bold text-coral-deep">
                  {ev.id}
                  <span className="block font-sans text-[10px] font-normal text-navy-muted">
                    {ev.timestampLabel}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <strong className="block text-navy">{ev.actorName}</strong>
                  <span className="text-[10px] text-navy-muted">{ev.actorRole}</span>
                </td>
                <td className="px-4 py-3 text-navy">
                  <strong>{ev.category}</strong>
                  <span className="block font-mono text-[10px] text-navy-muted">
                    {ev.actionType}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono text-navy">
                  {ev.targetType}:{ev.targetId}
                </td>
                <td className="max-w-xs px-4 py-3 text-navy-muted">{ev.reason}</td>
                <td className="px-4 py-3">
                  <StatusBadge
                    tone={
                      ev.outcome === 'Succeeded'
                        ? 'success'
                        : ev.outcome === 'Denied'
                          ? 'coral'
                          : 'powder'
                    }
                  >
                    {ev.outcome}
                  </StatusBadge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
