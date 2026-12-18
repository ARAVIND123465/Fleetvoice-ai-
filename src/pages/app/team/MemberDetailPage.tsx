import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useOrganization, usePermissions, useTeamMembers } from '@/hooks';
import { computeEffectivePermissions } from '@/services/permission.service';
import { useApprovalsStore } from '@/stores/approvals.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useIncidentsStore } from '@/stores/incidents.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { useTeamStore } from '@/stores/team.store';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import { useWorkflowsStore } from '@/stores/workflows.store';
import type { ResourceAccessScopeType } from '@/types/permission.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';

type MemberTab =
  'overview' | 'roles' | 'department' | 'regional' | 'responsibilities' | 'activity' | 'security';

export default function MemberDetailPage(): JSX.Element {
  const { memberId } = useParams();
  const {
    activeWorkspace,
    workspaceMembers,
    workspaceRoles,
    workspaceDepartments,
    workspaceBranches,
  } = useTeamMembers();
  const { workspaceActivity } = useOrganization();
  const { sessionUser, hasPermission } = usePermissions();
  const updateMemberAssignment = useTeamStore((s) => s.updateMemberAssignment);

  const incidents = useIncidentsStore((s) => s.incidents);
  const approvals = useApprovalsStore((s) => s.requests);
  const vehicles = useFleetStore((s) => s.vehicles);
  const shipments = useShipmentsStore((s) => s.shipments);
  const agents = useVoiceAgentsStore((s) => s.agents);
  const workflows = useWorkflowsStore((s) => s.workflows);

  const [tab, setTab] = useState<MemberTab>('overview');
  const [banner, setBanner] = useState<string | null>(null);

  const member = workspaceMembers.find((m) => m.id === memberId);

  const effective = useMemo(
    () => (member ? computeEffectivePermissions({ member, roles: workspaceRoles }) : null),
    [member, workspaceRoles],
  );

  if (!member || !effective) {
    return (
      <PageContainer className="max-w-[1100px]">
        <EmptyState
          title="Member Profile Not Found"
          description="This team member is unavailable in the active workspace."
          action={
            <Link to="/app/team/members" className="btn-primary text-xs">
              Back to Members
            </Link>
          }
        />
      </PageContainer>
    );
  }

  const department = workspaceDepartments.find((d) => d.id === member.departmentId);
  const memberBranches = workspaceBranches.filter((b) => member.branchIds.includes(b.id));
  const wsIncidents = incidents.filter((i) => i.workspaceId === activeWorkspace.id).slice(0, 3);
  const wsApprovals = approvals.filter((a) => a.workspaceId === activeWorkspace.id).slice(0, 3);
  const wsVehicles = vehicles
    .filter(
      (v) =>
        v.workspaceId === activeWorkspace.id &&
        (member.assignedRegions.includes('All Regions') ||
          member.assignedRegions.includes(v.region)),
    )
    .slice(0, 4);
  const wsShipments = shipments.filter((s) => s.workspaceId === activeWorkspace.id).slice(0, 3);
  const wsAgents = agents.filter((a) => a.workspaceId === activeWorkspace.id).slice(0, 3);
  const wsWorkflows = workflows.filter((w) => w.workspaceId === activeWorkspace.id).slice(0, 3);

  const canAssign = hasPermission('roles.assign') || hasPermission('team.update');

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · ${member.id}`}
        title={member.fullName}
        description={`${member.jobTitle} · ${member.demoEmail} · Joined ${member.joinedDateIso}`}
        badgeLabel={member.status}
        badgeTone={member.status === 'Active' ? 'success' : 'coral'}
        actions={
          <Link
            to="/app/team/members"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Members
          </Link>
        }
      />

      {banner ? (
        <div
          role="status"
          className="rounded-2xl border border-powder-deep/35 bg-powder-soft/40 px-4 py-3 text-xs font-semibold text-navy"
        >
          {banner}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-1.5 border-b border-navy/10 pb-3 text-xs">
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'roles', label: 'Roles & Permissions' },
          { id: 'department', label: 'Department' },
          { id: 'regional', label: 'Regional Access' },
          { id: 'responsibilities', label: 'Operational Records' },
          { id: 'activity', label: 'Activity' },
          { id: 'security', label: 'Security Preview' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as MemberTab)}
            className={`rounded-xl px-3.5 py-1.5 font-semibold ${
              tab === item.id
                ? 'bg-navy text-frost'
                : 'border border-navy/15 bg-surface text-navy hover:bg-powder-soft'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' ? (
        <section className="fv-card grid grid-cols-1 gap-4 p-6 text-xs sm:grid-cols-4">
          <div>
            <span className="text-navy-muted">Assigned Role</span>
            <strong className="mt-0.5 block text-navy">{effective.roleNames.join(', ')}</strong>
          </div>
          <div>
            <span className="text-navy-muted">Department</span>
            <strong className="mt-0.5 block text-navy">
              {department?.name ?? member.departmentId}
            </strong>
          </div>
          <div>
            <span className="text-navy-muted">Resource Scope</span>
            <strong className="mt-0.5 block text-navy">{member.scopeType}</strong>
          </div>
          <div>
            <span className="text-navy-muted">Preferred Language</span>
            <strong className="mt-0.5 block text-navy">{member.preferredLanguage}</strong>
          </div>
        </section>
      ) : null}

      {tab === 'roles' ? (
        <section className="fv-card space-y-4 p-5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong className="text-navy">
                Effective Permissions ({effective.allowedSet.size})
              </strong>
              <p className="text-navy-muted">{effective.approvalAuthoritySummary}</p>
            </div>
            {canAssign ? (
              <select
                aria-label="Update member role"
                value={member.primaryRoleId}
                onChange={(e) => {
                  const nextRole = workspaceRoles.find((r) => r.id === e.target.value);
                  const res = updateMemberAssignment({
                    memberId: member.id,
                    roleId: e.target.value,
                    mappedSessionRole: nextRole?.mappedSessionRole,
                    actorName: sessionUser.fullName,
                  });
                  setBanner(
                    res.ok
                      ? `Updated role to ${nextRole?.name ?? e.target.value}.`
                      : (res.error ?? 'Blocked.'),
                  );
                }}
                className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-1.5 font-semibold text-navy"
              >
                {workspaceRoles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Array.from(effective.allowedSet).map((p) => (
              <code
                key={p}
                className="rounded bg-powder-soft px-2 py-1 font-mono text-[11px] text-navy"
              >
                {p}
              </code>
            ))}
          </div>
        </section>
      ) : null}

      {tab === 'department' ? (
        <section className="fv-card space-y-3 p-5 text-xs">
          <strong className="font-display text-base text-navy">
            Department Membership: {department?.name ?? member.departmentId}
          </strong>
          <p className="text-navy-muted">{department?.description}</p>
          {canAssign ? (
            <select
              aria-label="Assign member department"
              value={member.departmentId}
              onChange={(e) => {
                updateMemberAssignment({
                  memberId: member.id,
                  departmentId: e.target.value,
                  actorName: sessionUser.fullName,
                });
                setBanner('Updated department membership (Simulated).');
              }}
              className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 font-semibold text-navy"
            >
              {workspaceDepartments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          ) : null}
        </section>
      ) : null}

      {tab === 'regional' ? (
        <section className="fv-card space-y-4 p-5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong className="text-navy">Regional &amp; Branch Access Scope</strong>
              <p className="text-navy-muted">
                Branches: {memberBranches.map((b) => b.name).join(', ') || 'None'} · Regions:{' '}
                {member.assignedRegions.join(', ')}
              </p>
            </div>
            {canAssign ? (
              <select
                aria-label="Change resource access scope"
                value={member.scopeType}
                onChange={(e) => {
                  updateMemberAssignment({
                    memberId: member.id,
                    scopeType: e.target.value as ResourceAccessScopeType,
                    actorName: sessionUser.fullName,
                  });
                  setBanner(`Updated access scope to ${e.target.value}.`);
                }}
                className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 font-semibold text-navy"
              >
                {[
                  'Organization-wide',
                  'Assigned branch',
                  'Assigned region',
                  'Assigned department',
                  'Explicitly assigned resources',
                ].map((sc) => (
                  <option key={sc} value={sc}>
                    {sc}
                  </option>
                ))}
              </select>
            ) : null}
          </div>
        </section>
      ) : null}

      {tab === 'responsibilities' ? (
        <section className="grid grid-cols-1 gap-4 text-xs md:grid-cols-2 lg:grid-cols-3">
          <article className="fv-card p-4">
            <strong className="text-navy">Related Incidents ({wsIncidents.length})</strong>
            <ul className="mt-2 space-y-1 text-navy-muted">
              {wsIncidents.map((i) => (
                <li key={i.id}>
                  <Link
                    to={`/app/incidents/${i.id}`}
                    className="font-semibold text-navy hover:underline"
                  >
                    {i.id}
                  </Link>{' '}
                  · {i.title}
                </li>
              ))}
            </ul>
          </article>
          <article className="fv-card p-4">
            <strong className="text-navy">Approval Requests ({wsApprovals.length})</strong>
            <ul className="mt-2 space-y-1 text-navy-muted">
              {wsApprovals.map((a) => (
                <li key={a.id}>
                  <Link
                    to={`/app/approvals/${a.id}`}
                    className="font-semibold text-navy hover:underline"
                  >
                    {a.id}
                  </Link>{' '}
                  · {a.title}
                </li>
              ))}
            </ul>
          </article>
          <article className="fv-card p-4">
            <strong className="text-navy">Scoped Vehicles ({wsVehicles.length})</strong>
            <ul className="mt-2 space-y-1 text-navy-muted">
              {wsVehicles.map((v) => (
                <li key={v.id}>
                  <Link
                    to={`/app/fleet/${v.id}`}
                    className="font-semibold text-navy hover:underline"
                  >
                    {v.registrationNumber}
                  </Link>{' '}
                  · {v.region}
                </li>
              ))}
            </ul>
          </article>
          <article className="fv-card p-4">
            <strong className="text-navy">Shipments ({wsShipments.length})</strong>
            <ul className="mt-2 space-y-1 text-navy-muted">
              {wsShipments.map((s) => (
                <li key={s.id}>
                  <Link
                    to={`/app/shipments/${s.id}`}
                    className="font-semibold text-navy hover:underline"
                  >
                    {s.id}
                  </Link>{' '}
                  · {s.status}
                </li>
              ))}
            </ul>
          </article>
          <article className="fv-card p-4">
            <strong className="text-navy">Voice Agents ({wsAgents.length})</strong>
            <ul className="mt-2 space-y-1 text-navy-muted">
              {wsAgents.map((ag) => (
                <li key={ag.id}>
                  <Link
                    to={`/app/voice-agents/${ag.id}`}
                    className="font-semibold text-navy hover:underline"
                  >
                    {ag.name}
                  </Link>
                </li>
              ))}
            </ul>
          </article>
          <article className="fv-card p-4">
            <strong className="text-navy">Workflows ({wsWorkflows.length})</strong>
            <ul className="mt-2 space-y-1 text-navy-muted">
              {wsWorkflows.map((wf) => (
                <li key={wf.id}>
                  <Link
                    to={`/app/workflows/${wf.id}`}
                    className="font-semibold text-navy hover:underline"
                  >
                    {wf.name}
                  </Link>
                </li>
              ))}
            </ul>
          </article>
        </section>
      ) : null}

      {tab === 'activity' ? (
        <section className="fv-card space-y-2 p-5 text-xs">
          <strong className="text-navy">Recent Administrative Activity involving Workspace</strong>
          {workspaceActivity.slice(0, 6).map((ev) => (
            <div key={ev.id} className="rounded-xl border border-navy/10 bg-frost/60 p-3">
              <strong className="text-navy">{ev.actionType}</strong> · {ev.targetEntity} (
              {ev.updatedValueSummary})
            </div>
          ))}
        </section>
      ) : null}

      {tab === 'security' ? (
        <section className="fv-card space-y-2 p-5 text-xs">
          <strong className="text-navy">Security State Preview (No Credentials Stored)</strong>
          <div className="flex items-center gap-2">
            <span>MFA Simulated Preference:</span>
            <StatusBadge tone={member.isMfaSimulatedEnabled ? 'success' : 'coral'}>
              {member.isMfaSimulatedEnabled ? 'Enabled (Preview)' : 'Not Enrolled'}
            </StatusBadge>
          </div>
          <p className="text-navy-muted">
            Last Simulated Activity: {member.lastSimulatedActivity}. Employee behavioral/performance
            scoring is intentionally disabled.
          </p>
        </section>
      ) : null}
    </PageContainer>
  );
}
