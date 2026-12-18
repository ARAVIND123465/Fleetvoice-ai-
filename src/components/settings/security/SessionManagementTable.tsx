import { Laptop, LogOut } from 'lucide-react';
import type { SessionPreview } from '@/types/settings.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function SessionManagementTable({
  sessions,
  onRevokeSession,
  onRevokeOthers,
}: {
  sessions: ReadonlyArray<SessionPreview>;
  onRevokeSession: (sessionId: string) => void;
  onRevokeOthers: () => void;
}): JSX.Element {
  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-2xl border border-powder-deep/35 bg-powder-soft/30 p-3.5 text-navy">
        <strong>Session Simulation Notice:</strong> Fictional demonstration sessions only. Real
        device fingerprinting, IP tracking, and cryptographic session termination execute in Phase 9
        backend authentication.
      </div>

      <div className="fv-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 bg-frost/60 px-5 py-3">
          <strong className="font-display text-base font-semibold text-navy">
            Active &amp; Recent Demonstration Sessions ({sessions.length})
          </strong>
          <button
            type="button"
            onClick={onRevokeOthers}
            className="inline-flex items-center gap-1.5 rounded-xl border border-coral-deep/35 bg-coral-soft/45 px-3 py-1.5 font-semibold text-coral-ink"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Simulate Sign-Out Other Devices
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
                <th className="px-4 py-3 font-semibold">Device &amp; Browser</th>
                <th className="px-4 py-3 font-semibold">Approx. Demo Location</th>
                <th className="px-4 py-3 font-semibold">Login &amp; Last Activity</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {sessions.map((s) => (
                <tr key={s.id} className="hover:bg-frost/50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Laptop className="h-4 w-4 text-navy" aria-hidden="true" />
                      <div>
                        <strong className="block text-navy">{s.deviceName}</strong>
                        <span className="text-[11px] text-navy-muted">
                          {s.id} · {s.browser} · {s.os}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-navy-muted">{s.approxDemoLocation}</td>
                  <td className="px-4 py-3 text-navy-muted">
                    <strong className="block text-navy">{s.loginTimestampLabel}</strong>
                    <span>{s.lastActivityLabel}</span>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      tone={
                        s.status === 'Current Demo Session'
                          ? 'success'
                          : s.status === 'Revoked (Simulated)'
                            ? 'coral'
                            : 'powder'
                      }
                    >
                      {s.status}
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {s.status === 'Active Demo Session' ? (
                      <button
                        type="button"
                        onClick={() => onRevokeSession(s.id)}
                        className="rounded-lg border border-coral-deep/30 bg-coral-soft/45 px-2.5 py-1 font-semibold text-coral-ink"
                      >
                        Simulate Revoke
                      </button>
                    ) : (
                      <span className="text-navy-muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
