import { Link } from 'react-router-dom';
import type { MaintenanceAssessment } from '@/types/prediction.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function MaintenancePredictionTable({
  items,
}: {
  items: ReadonlyArray<MaintenanceAssessment>;
}): JSX.Element {
  if (items.length === 0) {
    return (
      <EmptyState
        title="No active vehicles in workspace"
        description="Add fleet vehicles to evaluate deterministic workshop review priorities."
      />
    );
  }

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-2xl border border-coral-deep/30 bg-coral-soft/25 p-3.5 text-navy">
        <strong>Safety &amp; Regulatory Disclaimer:</strong> Rules flag suggested inspection
        priorities from odometer and maintenance records ONLY. They do NOT predict actual mechanical
        failure or certify vehicles as roadworthy. Qualified human mechanic inspection is mandatory.
      </div>

      <div className="fv-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
                <th className="px-4 py-3 font-semibold">Vehicle</th>
                <th className="px-4 py-3 font-semibold">Odometer</th>
                <th className="px-4 py-3 font-semibold">Last / Next Service</th>
                <th className="px-4 py-3 font-semibold">Breakdowns / Open Maint.</th>
                <th className="px-4 py-3 font-semibold">Review Priority</th>
                <th className="px-4 py-3 font-semibold">Contributing Signals</th>
                <th className="px-4 py-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-frost/50">
                  <td className="px-4 py-3">
                    <Link
                      to={`/app/fleet/${item.vehicleId}`}
                      className="font-mono font-semibold text-navy hover:text-coral-deep"
                    >
                      {item.registrationNumber}
                    </Link>
                    <span className="block text-[11px] text-navy-muted">
                      {item.vehicleCategory}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-navy">
                    {item.odometerKm !== null
                      ? `${item.odometerKm.toLocaleString()} km`
                      : 'Unknown'}
                  </td>
                  <td className="px-4 py-3 text-navy-muted">
                    {item.lastMaintenanceDate} /{' '}
                    <strong className="text-navy">{item.nextScheduledMaintenance}</strong>
                  </td>
                  <td className="px-4 py-3 font-mono text-navy">
                    {item.recentBreakdownCount} breakdown · {item.openMaintenanceIssues} open
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      tone={
                        item.reviewPriority === 'High-priority inspection'
                          ? 'coral'
                          : item.reviewPriority === 'Review recommended'
                            ? 'powder'
                            : 'success'
                      }
                    >
                      {item.reviewPriority}
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-3 text-[11px] text-navy-muted">
                    {item.contributingFactors.join(' · ')}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      to={`/app/fleet/${item.vehicleId}`}
                      className="font-semibold text-coral-deep hover:underline"
                    >
                      Inspect Unit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
