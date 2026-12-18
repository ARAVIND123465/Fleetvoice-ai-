import { Archive, Building2, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Branch, Department } from '@/types/organization.types';
import type { OrganizationMember } from '@/types/team.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function DepartmentCard({
  department,
  members,
  branches,
  canEdit,
  onArchive,
}: {
  department: Department;
  members: ReadonlyArray<OrganizationMember>;
  branches: ReadonlyArray<Branch>;
  canEdit: boolean;
  onArchive: (deptId: string) => void;
}): JSX.Element {
  const manager = members.find((m) => m.id === department.managerMemberId);
  const memberCount = members.filter((m) => m.departmentId === department.id).length;
  const branch = branches.find((b) => b.id === department.branchId);

  return (
    <article className="fv-card flex flex-col justify-between gap-3 p-5 text-xs">
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-powder-soft text-navy">
              <Building2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <strong className="block font-display text-base font-semibold text-navy">
                {department.name}
              </strong>
              <span className="font-mono text-[10px] text-navy-muted">{department.id}</span>
            </div>
          </div>
          <StatusBadge tone={department.status === 'Active' ? 'success' : 'coral'}>
            {department.status}
          </StatusBadge>
        </div>

        <p className="text-navy-muted">{department.description}</p>

        <div className="grid grid-cols-2 gap-2 border-t border-navy/10 pt-2 text-[11px]">
          <div>
            <span className="text-navy-muted">Manager</span>
            <strong className="block text-navy">{manager?.fullName ?? 'Unassigned'}</strong>
          </div>
          <div>
            <span className="text-navy-muted">Members / Office</span>
            <strong className="block text-navy">
              {memberCount} member(s) · {branch?.name ?? department.branchId}
            </strong>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-navy/10 pt-2.5">
        <Link
          to={`/app/team/departments/${department.id}`}
          className="inline-flex items-center gap-1 font-semibold text-navy hover:text-coral-deep"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          Manage Department
        </Link>

        {canEdit && department.status === 'Active' ? (
          <button
            type="button"
            onClick={() => onArchive(department.id)}
            className="inline-flex items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2.5 py-1 font-semibold text-navy hover:bg-powder-soft"
          >
            <Archive className="h-3 w-3" aria-hidden="true" />
            Archive
          </button>
        ) : null}
      </div>
    </article>
  );
}
