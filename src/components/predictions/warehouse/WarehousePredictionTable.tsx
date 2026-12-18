import { Link } from 'react-router-dom';
import type { WarehouseCongestionAssessment } from '@/types/prediction.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function WarehousePredictionTable({
  items,
}: {
  items: ReadonlyArray<WarehouseCongestionAssessment>;
}): JSX.Element {
  if (items.length === 0) {
    return (
      <EmptyState
        title="No warehouses in workspace"
        description="Configure warehouse locations to evaluate simulated dock queue pressure."
      />
    );
  }

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-2xl border border-navy/15 bg-powder-soft/35 p-3.5 text-navy">
        <strong>Simulated Congestion Heuristic:</strong> Illustrative bay queue assessments derived
        from mock arrival records and depot status flags. Does not represent calibrated warehouse
        capacity forecasting.
      </div>

      <div className="fv-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
                <th className="px-4 py-3 font-semibold">Warehouse</th>
                <th className="px-4 py-3 font-semibold">Queue / Expected</th>
                <th className="px-4 py-3 font-semibold">Simulated Wait Range</th>
                <th className="px-4 py-3 font-semibold">Congestion Risk</th>
                <th className="px-4 py-3 font-semibold">Contributing Factors</th>
                <th className="px-4 py-3 font-semibold">Coordination Guidance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {items.map((w) => (
                <tr key={w.id} className="hover:bg-frost/50">
                  <td className="px-4 py-3">
                    <Link
                      to={`/app/warehouses/${w.warehouseId}`}
                      className="font-semibold text-navy hover:text-coral-deep"
                    >
                      {w.warehouseName}
                    </Link>
                    <span className="block text-[10px] text-navy-muted">
                      Hours: {w.operatingHours}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-navy">
                    {w.currentQueueSize} queued · {w.expectedArrivals} expected
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-navy">
                    {w.simulatedWaitingRangeMinutes}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      tone={
                        w.congestionRisk === 'High'
                          ? 'coral'
                          : w.congestionRisk === 'Medium'
                            ? 'powder'
                            : 'success'
                      }
                    >
                      {w.congestionRisk} Risk
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-3 text-[11px] text-navy-muted">
                    {w.contributingFactors.join(' · ')}
                  </td>
                  <td className="px-4 py-3 text-navy">{w.recommendedCoordinationAction}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
