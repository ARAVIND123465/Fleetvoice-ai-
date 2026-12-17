import { Pause, Play, RefreshCw, RotateCcw } from 'lucide-react';
import { useTrackingStore } from '@/stores/tracking.store';
import type { TrackingSimulationScenario, TrackingSimulationSpeed } from '@/types/tracking.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

const SCENARIO_LABELS: ReadonlyArray<{ id: TrackingSimulationScenario; label: string }> = [
  { id: 'corridor_flow', label: 'Normal Corridor Flow' },
  { id: 'salem_breakdown', label: 'Salem Breakdown Recovery' },
  { id: 'route_deviation', label: 'Simulated Route Deviation' },
  { id: 'stale_gps', label: 'Stale GPS Update Drop' },
  { id: 'warehouse_detention', label: 'Warehouse Detention Check' },
];

interface TrackingSimulationControlsProps {
  workspaceId: string;
}

export function TrackingSimulationControls({
  workspaceId,
}: TrackingSimulationControlsProps): JSX.Element {
  const simulation = useTrackingStore((s) => s.simulation);
  const lastUpdatedLabel = useTrackingStore((s) => s.lastUpdatedLabel);
  const startSimulation = useTrackingStore((s) => s.startSimulation);
  const pauseSimulation = useTrackingStore((s) => s.pauseSimulation);
  const resetSimulation = useTrackingStore((s) => s.resetSimulation);
  const setSimulationSpeed = useTrackingStore((s) => s.setSimulationSpeed);
  const triggerScenario = useTrackingStore((s) => s.triggerScenario);
  const refreshSnapshot = useTrackingStore((s) => s.refreshSnapshot);

  const running = simulation.status === 'running';

  return (
    <div className="fv-card flex flex-wrap items-center justify-between gap-3 p-3 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge tone={running ? 'coral' : 'powder'}>
          {running
            ? `Simulation Mode · Tick #${simulation.tick}`
            : simulation.status === 'paused'
              ? `Simulation Paused · Tick #${simulation.tick}`
              : 'Simulation Mode'}
        </StatusBadge>
        <span className="font-medium text-navy-muted">{lastUpdatedLabel}</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {!running ? (
          <button
            type="button"
            onClick={startSimulation}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-navy px-3 font-semibold text-frost hover:bg-navy-mid"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{simulation.status === 'paused' ? 'Resume Simulation' : 'Start Simulation'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={pauseSimulation}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-coral-soft px-3 font-semibold text-coral-ink"
          >
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Pause Simulation</span>
          </button>
        )}

        <label className="inline-flex items-center gap-1 font-semibold text-navy">
          Speed:
          <select
            aria-label="Tracking simulation speed"
            value={simulation.speedMultiplier}
            onChange={(e) => setSimulationSpeed(Number(e.target.value) as TrackingSimulationSpeed)}
            className="h-8 rounded-lg border border-navy/15 bg-frost px-2 text-xs text-navy"
          >
            <option value={1}>1x</option>
            <option value={2}>2x</option>
            <option value={4}>4x</option>
          </select>
        </label>

        <select
          aria-label="Trigger simulated tracking scenario"
          value={simulation.activeScenario}
          onChange={(e) =>
            triggerScenario(workspaceId, e.target.value as TrackingSimulationScenario)
          }
          className="h-8 rounded-lg border border-navy/15 bg-frost px-2.5 text-xs font-semibold text-navy"
        >
          {SCENARIO_LABELS.map((sc) => (
            <option key={sc.id} value={sc.id}>
              {sc.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={refreshSnapshot}
          aria-label="Refresh tracking data"
          className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-navy/15 bg-frost px-2.5 font-semibold text-navy hover:bg-powder-soft"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Refresh</span>
        </button>

        <button
          type="button"
          onClick={resetSimulation}
          aria-label="Reset tracking simulation"
          className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-navy/15 bg-frost px-2.5 font-semibold text-navy hover:bg-powder-soft"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
}
