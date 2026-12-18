import { Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Vehicle } from '@/types/fleet.types';
import type { Branch } from '@/types/organization.types';
import type { OrganizationMember } from '@/types/team.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function BranchManagementTable({
  branches,
  members,
  vehicles,
  canEdit,
  onArchive,
}: {
  branches: ReadonlyArray<Branch>;
  members: ReadonlyArray<OrganizationMember>;
  vehicles: ReadonlyArray<Vehicle>;
  canEdit: boolean;
  onArchive: (branchId: string) => void;
}): JSX.Element {
  const memberById = new Map(members.map((m) => [m.id, m.fullName]));

  return (
    <div className="fv-card overflow-hidden text-xs">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] border-collapse text-left">
          <thead>
            <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
              <th className="px-4 py-3 font-semibold">Branch / Regional Office</th>
              <th className="px-4 py-3 font-semibold">Region &amp; Time Zone</th>
              <th className="px-4 py-3 font-semibold">Manager</th>
              <th className="px-4 py-3 font-semibold">Assigned Resources</th>
              <th className="px-4 py-3 font-semibold">Linked Warehouses</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            {branches.map((br) => {
              const memberCount = members.filter((m) => m.branchIds.includes(br.id)).length;
              const vehicleCount = vehicles.filter((v) => v.region === br.region).length;
              return (
                <tr key={br.id} className="hover:bg-frost/50">
                  <td className="px-4 py-3">
                    <Link
                      to={`/app/team/branches/${br.id}`}
                      className="font-semibold text-navy hover:text-coral-deep hover:underline"
                    >
                      {br.name}
                    </Link>
                    <span className="block text-[11px] text-navy-muted">
                      {br.id} · {br.demoAddress}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-navy-muted">
                    <strong className="block text-navy">{br.region}</strong>
                    <span>{br.timeZone}</span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-navy">
                    {(br.managerMemberId && memberById.get(br.managerMemberId)) || 'Unassigned'}
                  </td>
                  <td className="px-4 py-3 font-mono text-navy">
                    {memberCount} members · {vehicleCount} vehicles
                  </td>
                  <td className="px-4 py-3 text-navy-muted">
                    {br.linkedWarehouseIds.length > 0 ? br.linkedWarehouseIds.join(', ') : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={br.status === 'Operational' ? 'success' : 'coral'}>
                      {br.status}
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        to={`/app/team/branches/${br.id}`}
                        className="inline-flex items-center gap-1 font-semibold text-navy hover:text-coral-deep"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Inspect
                      </Link>
                      {canEdit && br.status !== 'Archived' ? (
                        <button
                          type="button"
                          onClick={() => onArchive(br.id)}
                          className="rounded-lg border border-navy/15 bg-surface px-2 py-1 font-semibold text-navy hover:bg-powder-soft"
                        >
                          Archive
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
