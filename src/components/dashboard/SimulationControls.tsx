import { Pause, Play, RefreshCw, RotateCcw } from 'lucide-react';
import { useDashboardStore } from '@/stores/dashboard.store';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { cn } from '@/lib/utils';

export function SimulationControls(): JSX.Element {
  const simulationStatus = useDashboardStore((s) => s.simulationStatus);
  const simulationTick = useDashboardStore((s) => s.simulationTick);
  const startSimulation = useDashboardStore((s) => s.startSimulation);
  const pauseSimulation = useDashboardStore((s) => s.pauseSimulation);
  const resetSimulation = useDashboardStore((s) => s.resetSimulation);
  const refreshDashboard = useDashboardStore((s) => s.refreshDashboard);

  const isRunning = simulationStatus === 'running';

  return (
    <div
      aria-label="Simulated control tower feed controls"
      className="flex flex-wrap items-center gap-2 rounded-2xl border border-navy/15 bg-surface px-3 py-2"
    >
      <StatusBadge tone={isRunning ? 'coral' : 'powder'}>
        {isRunning
          ? `Simulating · Tick ${simulationTick}`
          : simulationStatus === 'paused'
            ? 'Simulation Paused'
            : 'Simulated Snapshot'}
      </StatusBadge>

      <div className="flex items-center gap-1.5">
        {!isRunning ? (
          <button
            type="button"
            onClick={startSimulation}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-navy px-2.5 text-xs font-semibold text-frost transition-colors hover:bg-navy-mid focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Start Simulation</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={pauseSimulation}
            className={cn(
              'inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-coral-deep/30 bg-coral-soft px-2.5 text-xs font-semibold text-coral-ink transition-colors hover:bg-coral-soft/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral',
            )}
          >
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Pause Simulation</span>
          </button>
        )}

        <button
          type="button"
          onClick={resetSimulation}
          aria-label="Reset simulation"
          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-navy/15 bg-frost px-2.5 text-xs font-semibold text-navy transition-colors hover:bg-powder-soft/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset</span>
        </button>

        <button
          type="button"
          onClick={refreshDashboard}
          aria-label="Refresh dashboard data"
          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-navy/15 bg-frost px-2.5 text-xs font-semibold text-navy transition-colors hover:bg-powder-soft/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>
    </div>
  );
}
