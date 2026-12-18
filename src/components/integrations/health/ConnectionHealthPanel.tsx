import { Activity } from 'lucide-react';
import type { IntegrationConnection } from '@/types/integration.types';
import { HealthStateBadge } from '../connections/ConnectionStatusBadge';

interface ConnectionHealthPanelProps {
  connection: IntegrationConnection;
  onRunHealthCheck: (connectionId: string) => void;
}

export function ConnectionHealthPanel({
  connection,
  onRunHealthCheck,
}: ConnectionHealthPanelProps): JSX.Element {
  const { health } = connection;

  return (
    <section className="fv-card space-y-4 p-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-coral-deep" aria-hidden="true" />
          <strong className="font-display text-base font-semibold text-navy">
            Connection Health Monitoring (Simulated)
          </strong>
        </div>
        <div className="flex items-center gap-2">
          <HealthStateBadge state={health.state} />
          <button
            type="button"
            onClick={() => onRunHealthCheck(connection.id)}
            className="rounded-xl bg-navy px-3 py-1.5 font-semibold text-frost hover:bg-navy-mid"
          >
            Run Simulated Check
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-navy/10 bg-frost/65 p-3">
          <span className="text-navy-muted">Last Check (Sim)</span>
          <strong className="mt-0.5 block text-navy">{health.lastHealthCheck}</strong>
        </div>
        <div className="rounded-xl border border-navy/10 bg-frost/65 p-3">
          <span className="text-navy-muted">Simulated Latency</span>
          <strong className="mt-0.5 block font-mono text-navy">
            {health.simulatedLatencyMs}ms
          </strong>
        </div>
        <div className="rounded-xl border border-navy/10 bg-frost/65 p-3">
          <span className="text-navy-muted">Mock Success Rate</span>
          <strong className="mt-0.5 block font-mono text-success">{health.successRatePct}%</strong>
        </div>
        <div className="rounded-xl border border-navy/10 bg-frost/65 p-3">
          <span className="text-navy-muted">Recent Mock Errors</span>
          <strong className="mt-0.5 block font-mono text-coral-deep">
            {health.recentErrorCount}
          </strong>
        </div>
      </div>

      {health.warnings.length > 0 ? (
        <ul className="space-y-1 rounded-xl border border-coral-deep/35 bg-coral-soft/45 p-3 text-coral-ink">
          {health.warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
