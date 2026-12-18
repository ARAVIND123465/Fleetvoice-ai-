import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { usePermissions, useTeamMembers } from '@/hooks';
import { useTeamStore } from '@/stores/team.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { DepartmentForm } from '@/components/administration/departments/DepartmentForm';
import { StatusBadge } from '@/components/shared/StatusBadge';

export default function DepartmentDetailPage(): JSX.Element {
  const { departmentId } = useParams();
  const { activeWorkspace, workspaceMembers, workspaceDepartments, workspaceBranches } =
    useTeamMembers();
  const { sessionUser, hasPermission } = usePermissions();

  const updateDepartment = useTeamStore((s) => s.updateDepartment);
  const transferMembersToDepartment = useTeamStore((s) => s.transferMembersToDepartment);
  const archiveDepartment = useTeamStore((s) => s.archiveDepartment);

  const [destDeptId, setDestDeptId] = useState(
    workspaceDepartments.find((d) => d.id !== departmentId && d.status === 'Active')?.id ?? '',
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  const dept = workspaceDepartments.find((d) => d.id === departmentId);
  if (!dept) {
    return (
      <PageContainer className="max-w-[1100px]">
        <EmptyState
          title="Department Not Found"
          description="Selected department does not belong to the active workspace."
          action={
            <Link to="/app/team/departments" className="btn-primary text-xs">
              Back to Departments
            </Link>
          }
        />
      </PageContainer>
    );
  }

  const deptMembers = workspaceMembers.filter((m) => m.departmentId === dept.id);
  const otherActiveDepts = workspaceDepartments.filter(
    (d) => d.id !== dept.id && d.status === 'Active',
  );
  const canManage = hasPermission('organization.update');

  return (
    <PageContainer className="max-w-[1280px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · ${dept.id}`}
        title={dept.name}
        description={dept.description}
        badgeLabel={dept.status}
        badgeTone={dept.status === 'Active' ? 'success' : 'coral'}
        actions={
          <Link
            to="/app/team/departments"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Departments
          </Link>
        }
      />

      {feedback ? (
        <div
          role="status"
          className="rounded-2xl border border-powder-deep/35 bg-powder-soft/40 px-4 py-3 text-xs font-semibold text-navy"
        >
          {feedback}
        </div>
      ) : null}

      {canManage ? (
        <DepartmentForm
          branches={workspaceBranches}
          members={workspaceMembers}
          submitLabel="Update Department Settings"
          initialValues={{
            name: dept.name,
            description: dept.description,
            branchId: dept.branchId,
            managerMemberId: dept.managerMemberId,
          }}
          onSubmitValues={(vals) => {
            updateDepartment(dept.id, vals, sessionUser.fullName);
            setFeedback(`Updated department "${vals.name}".`);
          }}
        />
      ) : null}

      <section className="fv-card space-y-4 p-5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
          <strong className="font-display text-base text-navy">
            Department Roster ({deptMembers.length})
          </strong>

          {canManage && deptMembers.length > 0 && otherActiveDepts.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Target department for member transfer"
                value={destDeptId || otherActiveDepts[0].id}
                onChange={(e) => setDestDeptId(e.target.value)}
                className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-1.5 font-semibold text-navy"
              >
                {otherActiveDepts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  const target = destDeptId || otherActiveDepts[0].id;
                  transferMembersToDepartment(dept.id, target, sessionUser.fullName);
                  setFeedback(`Transferred ${deptMembers.length} member(s) cleanly.`);
                }}
                className="btn-primary text-xs"
              >
                Transfer All Members
              </button>
            </div>
          ) : null}
        </div>

        {deptMembers.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-navy-muted">Zero active members assigned.</span>
            {canManage && dept.status === 'Active' ? (
              <button
                type="button"
                onClick={() => {
                  const res = archiveDepartment(dept.id, sessionUser.fullName);
                  setFeedback(
                    res.ok ? `Archived ${dept.name}.` : (res.error ?? 'Blocked archiving.'),
                  );
                }}
                className="rounded-xl border border-coral-deep/30 bg-coral-soft/45 px-3 py-1.5 font-semibold text-coral-ink"
              >
                Archive Department
              </button>
            ) : null}
          </div>
        ) : (
          <ul className="space-y-2">
            {deptMembers.map((m) => (
              <li
                key={m.id}
                className="flex items-center justify-between rounded-xl border border-navy/10 bg-frost/60 p-3"
              >
                <Link
                  to={`/app/team/members/${m.id}`}
                  className="font-semibold text-navy hover:underline"
                >
                  {m.fullName} ({m.demoEmail})
                </Link>
                <StatusBadge tone={m.status === 'Active' ? 'success' : 'coral'}>
                  {m.status}
                </StatusBadge>
              </li>
            ))}
          </ul>
        )}
      </section>
    </PageContainer>
  );
}
