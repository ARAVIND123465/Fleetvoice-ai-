import { Pause, Play, RefreshCw, RotateCcw, SkipForward } from 'lucide-react';
import { INCIDENT_SIMULATION_SCENARIOS } from '@/services/incidentSimulation.service';
import { useIncidentsStore } from '@/stores/incidents.store';
import type { IncidentSimulationScenarioId } from '@/types/incident.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface IncidentSimulationControlsProps {
  workspaceId: string;
}

export function IncidentSimulationControls({
  workspaceId,
}: IncidentSimulationControlsProps): JSX.Element {
  const simulation = useIncidentsStore((s) => s.simulation);
  const startSimulation = useIncidentsStore((s) => s.startSimulation);
  const pauseSimulation = useIncidentsStore((s) => s.pauseSimulation);
  const resumeSimulation = useIncidentsStore((s) => s.resumeSimulation);
  const advanceSimulationStep = useIncidentsStore((s) => s.advanceSimulationStep);
  const setScenario = useIncidentsStore((s) => s.setScenario);
  const resetSimulation = useIncidentsStore((s) => s.resetSimulation);
  const refreshIncidents = useIncidentsStore((s) => s.refreshIncidents);

  const running = simulation.status === 'running';

  return (
    <div className="fv-card space-y-2.5 p-3.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone={running ? 'coral' : 'powder'}>
            {running
              ? `Simulation Running · Tick #${simulation.tick}`
              : simulation.status === 'paused'
                ? `Simulation Paused · Tick #${simulation.tick}`
                : 'Simulation Mode'}
          </StatusBadge>
          <span className="font-medium text-navy-muted">{simulation.lastEventSummary}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {!running ? (
            <button
              type="button"
              onClick={simulation.status === 'paused' ? resumeSimulation : startSimulation}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-navy px-3 font-semibold text-frost hover:bg-navy-mid"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{simulation.status === 'paused' ? 'Resume Scenario' : 'Start Scenario'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={pauseSimulation}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-coral-soft px-3 font-semibold text-coral-ink"
            >
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pause Scenario</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => advanceSimulationStep(workspaceId)}
            aria-label="Advance incident scenario"
            className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-navy/15 bg-frost px-2.5 font-semibold text-navy hover:bg-powder-soft"
          >
            <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Advance Step</span>
          </button>

          <select
            aria-label="Select incident simulation scenario"
            value={simulation.activeScenario}
            onChange={(e) => setScenario(e.target.value as IncidentSimulationScenarioId)}
            className="h-8 max-w-[260px] rounded-lg border border-navy/15 bg-frost px-2.5 font-semibold text-navy"
          >
            {INCIDENT_SIMULATION_SCENARIOS.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={refreshIncidents}
            aria-label="Refresh incidents view"
            className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-navy/15 bg-frost px-2.5 font-semibold text-navy hover:bg-powder-soft"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={resetSimulation}
            aria-label="Reset incident simulation"
            className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-navy/15 bg-frost px-2.5 font-semibold text-navy hover:bg-powder-soft"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
}
