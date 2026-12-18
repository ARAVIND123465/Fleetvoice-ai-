import { Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { RoleDefinition } from '@/types/permission.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function RoleManagementTable({
  roles,
  memberCountByRoleId,
}: {
  roles: ReadonlyArray<RoleDefinition>;
  memberCountByRoleId: ReadonlyMap<string, number>;
}): JSX.Element {
  return (
    <div className="fv-card overflow-hidden text-xs">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left">
          <thead>
            <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
              <th className="px-4 py-3 font-semibold">Role Name</th>
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold">Assigned Members</th>
              <th className="px-4 py-3 font-semibold">Permissions</th>
              <th className="px-4 py-3 font-semibold">Last Modified</th>
              <th className="px-4 py-3 text-right font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            {roles.map((r) => (
              <tr key={r.id} className="hover:bg-frost/50">
                <td className="px-4 py-3">
                  <strong className="block text-navy">{r.name}</strong>
                  <span className="text-[11px] text-navy-muted">{r.description}</span>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge tone={r.isProtected ? 'powder' : 'coral'}>{r.roleType}</StatusBadge>
                </td>
                <td className="px-4 py-3 font-mono font-semibold text-navy">
                  {memberCountByRoleId.get(r.id) ?? 0}
                </td>
                <td className="px-4 py-3 font-mono font-semibold text-navy">
                  {r.permissions.length}
                </td>
                <td className="px-4 py-3 text-navy-muted">{r.lastModifiedLabel}</td>
                <td className="px-4 py-3 text-right">
                  <Link
                    to={`/app/team/roles/${r.id}`}
                    className="inline-flex items-center gap-1 font-semibold text-coral-deep hover:underline"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Details
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
