import { Plug } from 'lucide-react';
import { useSuperAdminStore } from '@/stores/superAdmin.store';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { PlatformGuard } from '@/components/superadmin/PlatformGuard';

export default function PlatformIntegrationsPage(): JSX.Element {
  const monitors = useSuperAdminStore((s) => s.connectorMonitors);

  return (
    <PlatformGuard permission="platform.integrations.view" areaName="Connector & Webhook Health">
      <div className="space-y-6 text-xs">
        <PageHeader
          eyebrow="Connector Infrastructure"
          title="Platform Integrations & Webhook Health"
          description="Monitor aggregate REST connector latency, webhook retry backlogs, and MCP adapter availability without accessing tenant API tokens."
          badgeLabel="Simulated · Redacted Secrets"
          badgeTone="powder"
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {monitors.map((mon) => (
            <article key={mon.id} className="fv-card space-y-2.5 p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Plug className="h-4 w-4 text-coral-deep" aria-hidden="true" />
                  <strong className="font-display text-sm text-navy">{mon.connectorType}</strong>
                </div>
                <StatusBadge tone={mon.health === 'Healthy' ? 'success' : 'coral'}>
                  {mon.health}
                </StatusBadge>
              </div>
              <p className="text-navy-muted">
                Active tenants: <strong className="text-navy">{mon.activeTenants}</strong> · Error
                rate: <strong className="text-navy">{mon.errorRatePct}%</strong> · Avg latency:{' '}
                <strong className="text-navy">{mon.avgLatencyMs}ms</strong>
              </p>
            </article>
          ))}
        </div>
      </div>
    </PlatformGuard>
  );
}
