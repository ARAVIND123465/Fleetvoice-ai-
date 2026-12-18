import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePermissions, useTeamMembers } from '@/hooks';
import { useTeamStore } from '@/stores/team.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { DepartmentCard } from '@/components/administration/departments/DepartmentCard';
import { DepartmentForm } from '@/components/administration/departments/DepartmentForm';

export default function DepartmentsPage(): JSX.Element {
  const { activeWorkspace, workspaceMembers, workspaceDepartments, workspaceBranches } =
    useTeamMembers();
  const { sessionUser, hasPermission } = usePermissions();

  const createDepartment = useTeamStore((s) => s.createDepartment);
  const archiveDepartment = useTeamStore((s) => s.archiveDepartment);

  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const canManage = hasPermission('organization.update');

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Structure`}
        title="Department Management"
        description="Organize Fleet Operations, Dispatch, Warehouse Operations, Customer Support, Finance, and AI Operations teams safely."
        badgeLabel={`${workspaceDepartments.filter((d) => d.status === 'Active').length} Active`}
        badgeTone="powder"
        actions={
          <Link
            to="/app/team"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Team Overview
          </Link>
        }
      />

      {feedback ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-2xl border px-4 py-3 text-xs font-semibold ${
            feedback.type === 'error'
              ? 'border-coral-deep/35 bg-coral-soft/25 text-coral-ink'
              : 'border-success/35 bg-success-soft text-success'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {canManage ? (
        <DepartmentForm
          branches={workspaceBranches}
          members={workspaceMembers}
          onSubmitValues={(vals) => {
            const dept = createDepartment(activeWorkspace.id, vals, sessionUser.fullName);
            setFeedback({ type: 'ok', text: `Created department "${dept.name}".` });
          }}
        />
      ) : null}

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {workspaceDepartments.map((dept) => (
          <DepartmentCard
            key={dept.id}
            department={dept}
            members={workspaceMembers}
            branches={workspaceBranches}
            canEdit={canManage}
            onArchive={(id) => {
              const res = archiveDepartment(id, sessionUser.fullName);
              setFeedback(
                res.ok
                  ? { type: 'ok', text: `Archived department ${dept.name}.` }
                  : { type: 'error', text: res.error ?? 'Blocked archiving department.' },
              );
            }}
          />
        ))}
      </section>
    </PageContainer>
  );
}
