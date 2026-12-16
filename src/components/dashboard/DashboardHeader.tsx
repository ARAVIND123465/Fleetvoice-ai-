import { useEffect, useState } from 'react';
import { Activity, Clock } from 'lucide-react';
import { useDashboardStore } from '@/stores/dashboard.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { DashboardFilters } from './DashboardFilters';
import { QuickActionsMenu } from './QuickActionsMenu';
import { SimulationControls } from './SimulationControls';

export function DashboardHeader(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const lastUpdatedLabel = useDashboardStore((s) => s.lastUpdatedLabel);

  const [nowLabel, setNowLabel] = useState<string>(() =>
    new Date().toLocaleString([], {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
  );

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowLabel(
        new Date().toLocaleString([], {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
      );
    }, 30000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <header className="space-y-4 border-b border-navy/10 pb-5">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-navy-muted">
              {activeWorkspace.organizationName} · {activeWorkspace.workspaceName}
            </span>
            <StatusBadge tone="coral">Simulated Operations</StatusBadge>
            <span className="inline-flex items-center gap-1 rounded-full border border-success/25 bg-success-soft px-2.5 py-0.5 text-[11px] font-bold text-success">
              <Activity className="h-3 w-3" aria-hidden="true" />
              System Nominal (Simulated)
            </span>
          </div>

          <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
            AI Operations Control Tower
          </h1>
          <p className="mt-1 max-w-[700px] text-sm text-navy-muted">
            Coordinated logistics overview combining multilingual driver calls, fleet route
            exceptions, shipment ETA risks, and human-in-the-loop recovery approvals.
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-navy-muted">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-navy" aria-hidden="true" />
              <span>{nowLabel}</span>
            </span>
            <span>
              Last updated: <strong className="font-semibold text-navy">{lastUpdatedLabel}</strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <SimulationControls />
          <QuickActionsMenu />
        </div>
      </div>

      <DashboardFilters />
    </header>
  );
}
