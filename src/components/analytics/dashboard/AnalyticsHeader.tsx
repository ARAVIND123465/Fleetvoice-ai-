import { FileSpreadsheet, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/shared/PageHeader';

const ANALYTICS_SUBNAV = [
  { label: 'Executive Overview', to: '/app/analytics' },
  { label: 'Shipments', to: '/app/analytics/shipments' },
  { label: 'Fleet', to: '/app/analytics/fleet' },
  { label: 'Voice AI', to: '/app/analytics/voice-agents' },
  { label: 'Incidents', to: '/app/analytics/incidents' },
  { label: 'Warehouses', to: '/app/analytics/warehouses' },
  { label: 'Workflows', to: '/app/analytics/workflows' },
  { label: 'Knowledge', to: '/app/analytics/knowledge' },
  { label: 'Integrations', to: '/app/analytics/integrations' },
  { label: 'Costs & Savings', to: '/app/analytics/costs' },
  { label: 'Reports', to: '/app/analytics/reports' },
] as const;

export function AnalyticsHeader({
  organizationName,
  title,
  description,
  activePath,
}: {
  organizationName: string;
  title: string;
  description: string;
  activePath: string;
}): JSX.Element {
  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow={`${organizationName} · Operational Intelligence (Simulated)`}
        title={title}
        description={description}
        badgeLabel="Simulation & Illustrative Metrics"
        badgeTone="powder"
        actions={
          <>
            <Link
              to="/app/analytics/reports"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              Report Builder
            </Link>
            <Link
              to="/app/predictions"
              className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Predictive AI Hub
            </Link>
          </>
        }
      />

      <nav
        aria-label="Analytics module navigation"
        className="flex flex-wrap gap-1.5 rounded-2xl border border-navy/10 bg-surface p-2 text-xs"
      >
        {ANALYTICS_SUBNAV.map((item) => {
          const active = activePath === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`rounded-xl px-3 py-1.5 font-semibold transition-colors ${
                active
                  ? 'bg-navy text-frost'
                  : 'text-navy-muted hover:bg-powder-soft/50 hover:text-navy'
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
