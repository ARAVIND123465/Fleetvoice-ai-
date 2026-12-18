import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { computeEffectivePermissions } from '@/services/permission.service';
import type { Branch, Department } from '@/types/organization.types';
import type { RoleDefinition } from '@/types/permission.types';
import type { OrganizationMember } from '@/types/team.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function MemberProfileDrawer({
  member,
  roles,
  departments,
  branches,
  onClose,
}: {
  member: OrganizationMember;
  roles: ReadonlyArray<RoleDefinition>;
  departments: ReadonlyArray<Department>;
  branches: ReadonlyArray<Branch>;
  onClose: () => void;
}): JSX.Element {
  const dept = departments.find((d) => d.id === member.departmentId);
  const primaryBranch = branches.find((b) => b.id === member.primaryBranchId);
  const effective = computeEffectivePermissions({ member, roles });

  return (
    <aside
      aria-label="Member profile quick drawer"
      className="fv-card space-y-4 border-2 border-navy/20 p-5 text-xs"
    >
      <div className="flex items-start justify-between gap-2 border-b border-navy/10 pb-3">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-navy font-display text-sm font-bold text-frost">
            {member.initials}
          </span>
          <div>
            <strong className="block font-display text-base text-navy">{member.fullName}</strong>
            <span className="text-navy-muted">
              {member.jobTitle} · {member.demoEmail}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close member profile drawer"
          className="rounded-lg border border-navy/15 p-1 text-navy hover:bg-powder-soft"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <span className="text-[10px] text-navy-muted">Role</span>
          <strong className="block text-navy">{effective.roleNames.join(', ')}</strong>
        </div>
        <div>
          <span className="text-[10px] text-navy-muted">Department</span>
          <strong className="block text-navy">{dept?.name ?? member.departmentId}</strong>
        </div>
        <div>
          <span className="text-[10px] text-navy-muted">Primary Branch</span>
          <strong className="block text-navy">
            {primaryBranch?.name ?? member.primaryBranchId}
          </strong>
        </div>
        <div>
          <span className="text-[10px] text-navy-muted">Status</span>
          <div className="mt-0.5">
            <StatusBadge tone={member.status === 'Active' ? 'success' : 'coral'}>
              {member.status}
            </StatusBadge>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-navy/10 bg-frost/60 p-3">
        <strong className="block text-navy">Effective Scope &amp; Grants Summary</strong>
        <p className="mt-0.5 text-navy-muted">
          Scope: {effective.scopeSummary} · Active Permissions: {effective.allowedSet.size}
        </p>
      </div>

      <div className="flex justify-end">
        <Link to={`/app/team/members/${member.id}`} className="btn-primary text-xs">
          Open Full Employee Profile
        </Link>
      </div>
    </aside>
  );
}
