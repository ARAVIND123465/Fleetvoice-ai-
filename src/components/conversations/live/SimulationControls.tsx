import { Pause, PhoneOutgoing, Play, RefreshCw, RotateCcw } from 'lucide-react';
import { useConversationsStore } from '@/stores/conversations.store';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface SimulationControlsProps {
  onStartDemoCall: () => void;
}

export function SimulationControls({ onStartDemoCall }: SimulationControlsProps): JSX.Element {
  const simulationStatus = useConversationsStore((s) => s.simulationStatus);
  const simulationTick = useConversationsStore((s) => s.simulationTick);
  const startSimulation = useConversationsStore((s) => s.startSimulation);
  const pauseSimulation = useConversationsStore((s) => s.pauseSimulation);
  const resetSimulation = useConversationsStore((s) => s.resetSimulation);
  const refreshCalls = useConversationsStore((s) => s.refreshCalls);

  const running = simulationStatus === 'running';

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-navy/15 bg-surface p-2.5">
      <StatusBadge tone={running ? 'coral' : 'powder'}>
        {running ? `Simulation Running · Tick ${simulationTick}` : 'Simulation Mode'}
      </StatusBadge>

      {!running ? (
        <button
          type="button"
          onClick={startSimulation}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-navy px-3 text-xs font-semibold text-frost hover:bg-navy-mid"
        >
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Start Simulation</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={pauseSimulation}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-coral-soft px-3 text-xs font-semibold text-coral-ink"
        >
          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Pause Simulation</span>
        </button>
      )}

      <button
        type="button"
        onClick={resetSimulation}
        aria-label="Reset call simulation"
        className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Reset</span>
      </button>

      <button
        type="button"
        onClick={refreshCalls}
        aria-label="Refresh calls list"
        className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Refresh</span>
      </button>

      <button
        type="button"
        onClick={onStartDemoCall}
        className="btn-primary min-h-[34px] gap-1.5 px-3.5 py-1.5 text-xs"
      >
        <PhoneOutgoing className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Start Demo Call</span>
      </button>
    </div>
  );
}
