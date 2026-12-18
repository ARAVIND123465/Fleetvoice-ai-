import { useMemo } from 'react';
import {
  Building2,
  KeyRound,
  MailPlus,
  MapPin,
  Settings,
  Shield,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useOrganization } from '@/hooks/useOrganization';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useTeamMembers } from '@/hooks/useTeamMembers';
import { useWorkspaceSettings } from '@/hooks/useWorkspaceSettings';
import { PageHeader } from '@/components/shared/PageHeader';
import { AdministrativeActivityFeed } from './AdministrativeActivityFeed';

const CHART_COLORS = [
  'var(--fv-navy)',
  'var(--fv-powder-deep)',
  'var(--fv-coral)',
  'var(--fv-success)',
  'var(--fv-navy-mid)',
] as const;

export function AdministrationDashboard({
  canInvite,
  canCreateRole,
  onOpenInvite,
}: {
  canInvite: boolean;
  canCreateRole: boolean;
  onOpenInvite: () => void;
}): JSX.Element {
  const reducedMotion = useReducedMotion();
  const {
    activeWorkspace,
    workspaceMembers,
    workspaceInvitations,
    workspaceDepartments,
    workspaceRoles,
    metrics,
  } = useTeamMembers();
  const { workspaceActivity } = useOrganization();
  const { securityPolicies } = useWorkspaceSettings();

  const deptDistribution = useMemo(() => {
    const map = new Map<string, number>();
    workspaceMembers.forEach((m) => {
      const dept =
        workspaceDepartments.find((d) => d.id === m.departmentId)?.name ?? m.departmentId;
      map.set(dept, (map.get(dept) ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [workspaceMembers, workspaceDepartments]);

  const roleDistribution = useMemo(() => {
    const map = new Map<string, number>();
    workspaceMembers.forEach((m) => {
      const role =
        workspaceRoles.find((r) => r.id === m.primaryRoleId)?.name ?? m.mappedSessionRole;
      map.set(role, (map.get(role) ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [workspaceMembers, workspaceRoles]);

  const kpiCards = [
    {
      label: 'Total Team Members',
      value: metrics.totalMembers,
      icon: Users,
      to: '/app/team/members',
    },
    {
      label: 'Active Members',
      value: metrics.activeMembers,
      icon: UserCheck,
      to: '/app/team/members',
    },
    {
      label: 'Pending Invitations',
      value: metrics.pendingInvitations,
      icon: MailPlus,
      to: '/app/team/invitations',
    },
    {
      label: 'Suspended Members',
      value: metrics.suspendedMembers,
      icon: Shield,
      to: '/app/team/members',
    },
    {
      label: 'Configured Roles',
      value: metrics.configuredRoles,
      icon: KeyRound,
      to: '/app/team/roles',
    },
    {
      label: 'Custom Roles',
      value: metrics.customRoles,
      icon: KeyRound,
      to: '/app/team/roles/create',
    },
    {
      label: 'Active Departments',
      value: metrics.departmentsCount,
      icon: Building2,
      to: '/app/team/departments',
    },
    {
      label: 'Regional Offices',
      value: metrics.branchesCount,
      icon: MapPin,
      to: '/app/team/branches',
    },
    {
      label: 'Available Team Allowance',
      value: metrics.availableAllowance === null ? 'Unlimited (Sim)' : metrics.availableAllowance,
      icon: UserPlus,
      to: '/app/billing/plans',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Governance & RBAC`}
        title="Team, RBAC & Organization Administration"
        description="Manage employees, regional branch scopes, custom permissions, departments, pending invitations, approval policies, and security previews in simulation mode."
        badgeLabel="Frontend Governance Simulation"
        badgeTone="powder"
        actions={
          <>
            {canInvite ? (
              <button
                type="button"
                onClick={onOpenInvite}
                className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
              >
                <MailPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Invite Member
              </button>
            ) : null}
            {canCreateRole ? (
              <Link
                to="/app/team/roles/create"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                Create Role
              </Link>
            ) : null}
            <Link
              to="/app/team/departments"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              Create Department
            </Link>
            <Link
              to="/app/settings/organization"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <Settings className="h-3.5 w-3.5" aria-hidden="true" />
              Organization Settings
            </Link>
          </>
        }
      />

      <section className="dark-surface rounded-card border border-navy bg-navy p-5 text-frost shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-coral">
              Enterprise Administration Overview
            </span>
            <h2 className="mt-0.5 font-display text-xl font-semibold text-frost">
              {activeWorkspace.organizationName} · {activeWorkspace.workspaceName}
            </h2>
            <p className="mt-1 text-xs text-powder">
              Frontend RBAC and workspace scoping are demonstration controls only. Platform Super
              Admin remains isolated outside organization settings.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <Link
              to="/app/team/permissions"
              className="rounded-xl bg-coral px-3.5 py-2 font-bold text-navy hover:opacity-95"
            >
              Permission Matrix
            </Link>
            <Link
              to="/app/settings/security"
              className="rounded-xl border border-frost/20 bg-surface/10 px-3.5 py-2 font-semibold text-frost hover:bg-surface/20"
            >
              Security Center
            </Link>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              className="fv-card flex items-center justify-between p-4 transition-colors hover:border-powder-deep/50"
            >
              <div>
                <span className="text-[11px] font-semibold text-navy-muted">{card.label}</span>
                <strong className="mt-1 block font-display text-2xl font-bold text-navy">
                  {card.value}
                </strong>
              </div>
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-powder-soft text-navy">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
            </Link>
          );
        })}
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <article className="fv-card space-y-2 p-5 text-xs">
          <strong className="block font-display text-base font-semibold text-navy">
            Team Distribution by Department (Simulated)
          </strong>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--fv-navy)' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: 'var(--fv-navy)' }} />
                <Tooltip />
                <Bar
                  dataKey="count"
                  fill="var(--fv-navy)"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={!reducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="fv-card space-y-2 p-5 text-xs">
          <strong className="block font-display text-base font-semibold text-navy">
            Role Distribution (Simulated)
          </strong>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={roleDistribution}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={76}
                  innerRadius={40}
                  isAnimationActive={!reducedMotion}
                >
                  {roleDistribution.map((entry, idx) => (
                    <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </article>
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <article className="fv-card space-y-3 p-5 text-xs">
          <div className="flex items-center justify-between border-b border-navy/10 pb-2">
            <strong className="font-display text-base font-semibold text-navy">
              Pending Invitations (
              {workspaceInvitations.filter((i) => i.status === 'Pending').length})
            </strong>
            <Link
              to="/app/team/invitations"
              className="font-semibold text-coral-deep hover:underline"
            >
              Manage All →
            </Link>
          </div>
          {workspaceInvitations.filter((i) => i.status === 'Pending').length === 0 ? (
            <p className="text-navy-muted">No pending workspace invitations.</p>
          ) : (
            <ul className="space-y-2">
              {workspaceInvitations
                .filter((i) => i.status === 'Pending')
                .slice(0, 4)
                .map((inv) => (
                  <li
                    key={inv.id}
                    className="flex items-center justify-between rounded-xl border border-navy/10 bg-frost/60 p-3"
                  >
                    <div>
                      <strong className="text-navy">{inv.inviteeName}</strong>
                      <span className="block text-[11px] text-navy-muted">
                        {inv.roleName} · Expires {inv.expiryTimestampIso}
                      </span>
                    </div>
                    <span className="rounded-lg bg-powder-soft px-2 py-1 font-semibold text-navy">
                      Pending
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </article>

        <article className="fv-card space-y-3 p-5 text-xs">
          <div className="flex items-center justify-between border-b border-navy/10 pb-2">
            <strong className="font-display text-base font-semibold text-navy">
              Security Configuration Summary
            </strong>
            <Link
              to="/app/settings/security"
              className="font-semibold text-coral-deep hover:underline"
            >
              Security Center →
            </Link>
          </div>
          <ul className="space-y-2">
            {securityPolicies.slice(0, 4).map((pol) => (
              <li
                key={pol.id}
                className="flex items-center justify-between rounded-xl border border-navy/10 bg-frost/60 p-3"
              >
                <div>
                  <strong className="text-navy">{pol.title}</strong>
                  <span className="block text-[11px] text-navy-muted">{pol.preferenceSummary}</span>
                </div>
                <span className="rounded-lg bg-surface px-2 py-1 font-semibold text-navy">
                  {pol.status}
                </span>
              </li>
            ))}
          </ul>
        </article>
      </section>

      <AdministrativeActivityFeed events={workspaceActivity} />
    </div>
  );
}
