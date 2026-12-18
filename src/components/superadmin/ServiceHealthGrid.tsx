import { Activity } from 'lucide-react';
import { useSuperAdminStore } from '@/stores/superAdmin.store';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function ServiceHealthGrid(): JSX.Element {
  const serviceHealth = useSuperAdminStore((s) => s.serviceHealth);

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-2xl border border-powder-deep/35 bg-powder-soft/30 p-4 text-navy">
        <strong>Telemetry Mode Clarity:</strong> Platform services distinguish live-style{' '}
        <code>Healthy</code>, <code>Degraded</code>, <code>Outage</code>, and <code>Simulated</code>{' '}
        states cleanly so mock demos are never misrepresented as real SLA uptimes.
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {serviceHealth.map((svc) => (
          <article key={svc.id} className="fv-card space-y-2.5 p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-coral-deep" aria-hidden="true" />
                <strong className="font-display text-sm font-semibold text-navy">
                  {svc.serviceName}
                </strong>
              </div>
              <StatusBadge
                tone={
                  svc.status === 'Healthy'
                    ? 'success'
                    : svc.status === 'Degraded' || svc.status === 'Outage'
                      ? 'coral'
                      : 'powder'
                }
              >
                {svc.status}
              </StatusBadge>
            </div>
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-navy/10 bg-frost/60 p-2.5 font-mono text-[11px]">
              <div>
                <span className="block text-[9px] text-navy-muted">Uptime</span>
                <strong className="text-navy">{svc.uptimePctLabel}</strong>
              </div>
              <div>
                <span className="block text-[9px] text-navy-muted">P95 Latency</span>
                <strong className="text-navy">{svc.latencyP95Ms}ms</strong>
              </div>
              <div>
                <span className="block text-[9px] text-navy-muted">Error Rate</span>
                <strong className="text-navy">{svc.errorRatePct}%</strong>
              </div>
            </div>
            {svc.incidentNote ? (
              <p className="text-[11px] font-medium text-coral-ink">{svc.incidentNote}</p>
            ) : (
              <p className="text-[11px] text-navy-muted">Category: {svc.category}</p>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
