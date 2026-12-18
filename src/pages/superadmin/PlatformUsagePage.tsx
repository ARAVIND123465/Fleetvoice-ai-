import { useSuperAdminStore } from '@/stores/superAdmin.store';
import { PageHeader } from '@/components/shared/PageHeader';
import { PlatformGuard } from '@/components/superadmin/PlatformGuard';

export default function PlatformUsagePage(): JSX.Element {
  const organizations = useSuperAdminStore((s) => s.organizations);

  return (
    <PlatformGuard permission="platform.usage.view" areaName="Platform Usage Telemetry">
      <div className="space-y-6 text-xs">
        <PageHeader
          eyebrow="Resource Consumption"
          title="Platform Usage Telemetry"
          description="Monitor aggregate call volume, active voice agents, and managed fleets per organization (all figures simulated)."
          badgeLabel="Simulated Quota Telemetry"
          badgeTone="powder"
        />

        <div className="fv-card overflow-x-auto p-0">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/75 text-[10px] uppercase text-navy-muted">
                <th className="px-4 py-3 font-semibold">Organization</th>
                <th className="px-4 py-3 font-semibold">Active Agents</th>
                <th className="px-4 py-3 font-semibold">Managed Vehicles</th>
                <th className="px-4 py-3 font-semibold">Monthly Voice Calls (Sim)</th>
                <th className="px-4 py-3 font-semibold">Health Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {organizations.map((org) => (
                <tr key={org.id} className="hover:bg-frost/50">
                  <td className="px-4 py-3 font-semibold text-navy">{org.name}</td>
                  <td className="px-4 py-3 text-navy">{org.activeAgents}</td>
                  <td className="px-4 py-3 text-navy">{org.vehicleCount}</td>
                  <td className="px-4 py-3 font-mono text-navy">
                    {org.monthlyCallVolume.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-navy">
                    {org.healthScore}/100
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </PlatformGuard>
  );
}
