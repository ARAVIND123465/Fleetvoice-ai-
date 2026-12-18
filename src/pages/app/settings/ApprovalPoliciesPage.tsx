import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useOrganization, usePermissions, useTeamMembers } from '@/hooks';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { SettingsNavLayout } from '@/components/settings/SettingsNavLayout';
import { ApprovalPolicyBuilder } from '@/components/administration/policies/ApprovalPolicyBuilder';

export default function ApprovalPoliciesPage(): JSX.Element {
  const { workspaceRoles, workspaceDepartments } = useTeamMembers();
  const { activeWorkspace, workspacePolicies, createApprovalPolicy, toggleApprovalPolicyStatus } =
    useOrganization();
  const { sessionUser, hasPermission } = usePermissions();

  const roleNameById = useMemo(
    () => new Map(workspaceRoles.map((r) => [r.id, r.name])),
    [workspaceRoles],
  );
  const canManage = hasPermission('security.manage') || hasPermission('organization.update');

  return (
    <PageContainer className="max-w-[1440px]">
      <SettingsNavLayout>
        <PageHeader
          eyebrow={`${activeWorkspace.organizationName} · Governance Guardrails`}
          title="Approval Policy Management"
          description="Configure single-stage and multi-stage approval chains across dispatch, expenses, rerouting, and external integrations with mandatory separation of duties."
          badgeLabel={`${workspacePolicies.length} Policies`}
          badgeTone="powder"
          actions={
            <Link to="/app/approvals" className="btn-primary text-xs">
              Open Approval Center →
            </Link>
          }
        />

        <ApprovalPolicyBuilder
          roles={workspaceRoles}
          departments={workspaceDepartments}
          canManage={canManage}
          onCreatePolicy={(vals) =>
            createApprovalPolicy(activeWorkspace.id, vals, roleNameById, sessionUser.fullName)
          }
        />

        <section className="space-y-3 text-xs">
          {workspacePolicies.map((pol) => (
            <article
              key={pol.id}
              className="fv-card flex flex-wrap items-center justify-between gap-3 p-5"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="font-display text-base font-semibold text-navy">
                    {pol.policyName}
                  </strong>
                  <StatusBadge tone={pol.status === 'Active' ? 'success' : 'coral'}>
                    {pol.status}
                  </StatusBadge>
                  <StatusBadge tone="powder">{pol.mode}</StatusBadge>
                </div>
                <p className="text-navy-muted">
                  Category: <strong className="text-navy">{pol.actionCategory}</strong> · Threshold:{' '}
                  {pol.thresholdAmountLabel} · Timeout: {pol.timeoutMinutes}m · Self-approval
                  forbidden
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {pol.stages.map((st) => (
                    <span
                      key={st.stageOrder}
                      className="rounded-lg bg-frost px-2.5 py-1 text-[11px] font-semibold text-navy"
                    >
                      Stage {st.stageOrder}: {st.approverRoleName}
                    </span>
                  ))}
                </div>
              </div>

              {canManage ? (
                <button
                  type="button"
                  onClick={() => toggleApprovalPolicyStatus(pol.id, sessionUser.fullName)}
                  className="rounded-xl border border-navy/15 bg-surface px-3 py-1.5 font-semibold text-navy hover:bg-powder-soft"
                >
                  {pol.status === 'Active' ? 'Pause Policy' : 'Activate Policy'}
                </button>
              ) : null}
            </article>
          ))}
        </section>
      </SettingsNavLayout>
    </PageContainer>
  );
}
