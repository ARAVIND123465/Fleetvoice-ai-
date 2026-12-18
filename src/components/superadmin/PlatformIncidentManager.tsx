import { AlertTriangle } from 'lucide-react';
import { hasPlatformPermission } from '@/services/platformAuth.service';
import { useSuperAdminStore } from '@/stores/superAdmin.store';
import type { PlatformIncident } from '@/types/superAdmin.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function PlatformIncidentManager(): JSX.Element {
  const incidents = useSuperAdminStore((s) => s.incidents);
  const role = useSuperAdminStore((s) => s.platformSession.role);
  const updateIncidentStatus = useSuperAdminStore((s) => s.updateIncidentStatus);

  const canManage = hasPlatformPermission(role, 'platform.incidents.manage');

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-2xl border border-coral-deep/30 bg-coral-soft/20 p-4 text-navy">
        <strong>Platform vs. Fleet Incident Separation:</strong> This module tracks{' '}
        <em>SaaS infrastructure incidents</em> (e.g., webhook queue delays, voice ASR latency).
        Customer vehicle breakdowns remain inside tenant Fleet Operations.
      </div>

      {incidents.map((inc) => (
        <article key={inc.id} className="fv-card space-y-3 p-5">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-navy/10 pb-2.5">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-coral-deep" aria-hidden="true" />
              <div>
                <span className="font-mono text-[10px] font-bold text-coral-deep">
                  {inc.id} · Platform-Wide SaaS Incident · Impacted Orgs: {inc.impactedOrgsCount}
                </span>
                <h3 className="font-display text-base font-semibold text-navy">{inc.title}</h3>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <StatusBadge
                tone={inc.severity === 'Critical' || inc.severity === 'High' ? 'coral' : 'powder'}
              >
                {inc.severity}
              </StatusBadge>
              <StatusBadge tone={inc.status === 'Resolved' ? 'success' : 'coral'}>
                {inc.status}
              </StatusBadge>
            </div>
          </div>

          <p className="text-navy">{inc.mitigationSummary}</p>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-navy-muted">
            <span>
              Affected Services:{' '}
              <strong className="text-navy">{inc.affectedServices.join(', ')}</strong> · Started{' '}
              {inc.startedLabel}
            </span>
            {canManage ? (
              <select
                aria-label={`Update status for ${inc.id}`}
                value={inc.status}
                onChange={(e) =>
                  updateIncidentStatus(inc.id, e.target.value as PlatformIncident['status'])
                }
                className="rounded-lg border border-navy/15 bg-frost/75 px-2.5 py-1 text-navy"
              >
                <option value="Investigating">Investigating</option>
                <option value="Identified">Identified</option>
                <option value="Monitoring">Monitoring</option>
                <option value="Resolved">Resolved</option>
              </select>
            ) : null}
          </div>
        </article>
      ))}
    </div>
  );
}
