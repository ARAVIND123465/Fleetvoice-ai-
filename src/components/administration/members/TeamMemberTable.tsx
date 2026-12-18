import { useMemo, useState } from 'react';
import { Download, Eye, PauseCircle, PlayCircle, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { exportMembersToSanitizedCsv } from '@/services/mockTeam.service';
import type { Branch, Department } from '@/types/organization.types';
import type { RoleDefinition } from '@/types/permission.types';
import type { MemberStatus, OrganizationMember } from '@/types/team.types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { MemberProfileDrawer } from './MemberProfileDrawer';

export function TeamMemberTable({
  members,
  roles,
  departments,
  branches,
  canEditMembers,
  canSuspendOrRemove,
  onChangeAssignment,
  onSuspendMember,
  onReactivateMember,
  onRemoveMember,
}: {
  members: ReadonlyArray<OrganizationMember>;
  roles: ReadonlyArray<RoleDefinition>;
  departments: ReadonlyArray<Department>;
  branches: ReadonlyArray<Branch>;
  canEditMembers: boolean;
  canSuspendOrRemove: boolean;
  onChangeAssignment: (params: {
    memberId: string;
    roleId?: string;
    departmentId?: string;
    primaryBranchId?: string;
  }) => { ok: boolean; error?: string };
  onSuspendMember: (memberId: string) => { ok: boolean; error?: string };
  onReactivateMember: (memberId: string) => void;
  onRemoveMember: (memberId: string) => { ok: boolean; error?: string };
}): JSX.Element {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [deptFilter, setDeptFilter] = useState('All');
  const [branchFilter, setBranchFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | MemberStatus>('All');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [page, setPage] = useState(1);
  const [drawerMember, setDrawerMember] = useState<OrganizationMember | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    kind: 'suspend' | 'remove';
    member: OrganizationMember;
  } | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  const roleMap = useMemo(() => new Map(roles.map((r) => [r.id, r])), [roles]);
  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);
  const branchMap = useMemo(() => new Map(branches.map((b) => [b.id, b])), [branches]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (roleFilter !== 'All' && m.primaryRoleId !== roleFilter) return false;
      if (deptFilter !== 'All' && m.departmentId !== deptFilter) return false;
      if (branchFilter !== 'All' && m.primaryBranchId !== branchFilter) return false;
      if (statusFilter !== 'All' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.demoEmail.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q)
      );
    });
  }, [members, search, roleFilter, deptFilter, branchFilter, statusFilter]);

  const pageSize = 8;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentRows = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleExportCsv = () => {
    const csv = exportMembersToSanitizedCsv({
      members: filtered,
      roles,
      departments,
      branches,
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'fleetvoice-demo-team-roster.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const executeConfirmed = () => {
    if (!confirmAction) return;
    const { kind, member } = confirmAction;
    const res = kind === 'suspend' ? onSuspendMember(member.id) : onRemoveMember(member.id);
    if (!res.ok) {
      setActionFeedback({ type: 'error', text: res.error ?? 'Operation blocked.' });
    } else {
      setActionFeedback({
        type: 'ok',
        text:
          kind === 'suspend'
            ? `Suspended ${member.fullName} (Simulated).`
            : `Removed ${member.fullName} from workspace roster (Simulated).`,
      });
    }
    setConfirmAction(null);
  };

  return (
    <div className="space-y-4 text-xs">
      {actionFeedback ? (
        <div
          role={actionFeedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-2xl border px-4 py-3 font-semibold ${
            actionFeedback.type === 'error'
              ? 'border-coral-deep/40 bg-coral-soft/25 text-coral-ink'
              : 'border-success/35 bg-success-soft text-success'
          }`}
        >
          {actionFeedback.text}
        </div>
      ) : null}

      <div className="fv-card space-y-3 p-4">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="search"
            aria-label="Search team members"
            placeholder="Search name, demo email, or ID..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          />

          <select
            aria-label="Filter members by role"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 font-semibold text-navy"
          >
            <option value="All">All Roles</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter members by department"
            value={deptFilter}
            onChange={(e) => {
              setDeptFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 font-semibold text-navy"
          >
            <option value="All">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter members by branch"
            value={branchFilter}
            onChange={(e) => {
              setBranchFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 font-semibold text-navy"
          >
            <option value="All">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter members by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'All' | MemberStatus);
              setPage(1);
            }}
            className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 font-semibold text-navy"
          >
            <option value="All">All Statuses</option>
            {(['Active', 'Invited', 'Suspended', 'Deactivated'] as const).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 pt-2.5">
          <div className="flex gap-1.5">
            {(['table', 'grid'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`rounded-xl px-3 py-1.5 font-semibold capitalize ${
                  viewMode === mode
                    ? 'bg-navy text-frost'
                    : 'border border-navy/15 bg-surface text-navy hover:bg-powder-soft'
                }`}
              >
                {mode} View
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 py-1.5 font-semibold text-navy hover:bg-powder-soft"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export Roster CSV (Sanitized)
          </button>
        </div>
      </div>

      {drawerMember ? (
        <MemberProfileDrawer
          member={drawerMember}
          roles={roles}
          departments={departments}
          branches={branches}
          onClose={() => setDrawerMember(null)}
        />
      ) : null}

      {viewMode === 'table' ? (
        <div className="fv-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] border-collapse text-left">
              <thead>
                <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
                  <th className="px-4 py-3 font-semibold">Employee</th>
                  <th className="px-4 py-3 font-semibold">Assigned Role</th>
                  <th className="px-4 py-3 font-semibold">Department &amp; Branch</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Last Simulated Activity</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {currentRows.map((m) => (
                  <tr key={m.id} className="hover:bg-frost/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-navy font-bold text-frost">
                          {m.initials}
                        </span>
                        <div>
                          <Link
                            to={`/app/team/members/${m.id}`}
                            className="font-semibold text-navy hover:text-coral-deep hover:underline"
                          >
                            {m.fullName}
                          </Link>
                          <span className="block text-[11px] text-navy-muted">
                            {m.id} · {m.demoEmail}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {canEditMembers ? (
                        <select
                          aria-label={`Change role for ${m.fullName}`}
                          value={m.primaryRoleId}
                          onChange={(e) => {
                            const res = onChangeAssignment({
                              memberId: m.id,
                              roleId: e.target.value,
                            });
                            if (!res.ok) {
                              setActionFeedback({
                                type: 'error',
                                text: res.error ?? 'Role change blocked.',
                              });
                            }
                          }}
                          className="rounded-lg border border-navy/15 bg-frost/70 px-2 py-1 font-semibold text-navy"
                        >
                          {roles.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="font-semibold text-navy">
                          {roleMap.get(m.primaryRoleId)?.name ?? m.mappedSessionRole}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-navy-muted">
                      <strong className="block text-navy">
                        {deptMap.get(m.departmentId)?.name ?? m.departmentId}
                      </strong>
                      <span>{branchMap.get(m.primaryBranchId)?.name ?? m.primaryBranchId}</span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        tone={
                          m.status === 'Active'
                            ? 'success'
                            : m.status === 'Suspended'
                              ? 'coral'
                              : 'powder'
                        }
                      >
                        {m.status}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-navy-muted">{m.lastSimulatedActivity}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDrawerMember(m)}
                          aria-label={`Quick view ${m.fullName}`}
                          className="rounded-lg border border-navy/15 bg-surface px-2 py-1 font-semibold text-navy hover:bg-powder-soft"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        {canSuspendOrRemove ? (
                          <>
                            {m.status === 'Suspended' ? (
                              <button
                                type="button"
                                onClick={() => onReactivateMember(m.id)}
                                aria-label={`Reactivate ${m.fullName}`}
                                className="inline-flex items-center gap-1 rounded-lg bg-success px-2 py-1 font-semibold text-frost"
                              >
                                <PlayCircle className="h-3 w-3" aria-hidden="true" />
                                Reactivate
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmAction({ kind: 'suspend', member: m })}
                                aria-label={`Suspend ${m.fullName}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2 py-1 font-semibold text-navy hover:bg-powder-soft"
                              >
                                <PauseCircle className="h-3 w-3" aria-hidden="true" />
                                Suspend
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ kind: 'remove', member: m })}
                              aria-label={`Remove ${m.fullName}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-coral-deep/30 bg-coral-soft/45 px-2 py-1 font-semibold text-coral-ink"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                              Remove
                            </button>
                          </>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {currentRows.map((m) => (
            <article key={m.id} className="fv-card space-y-3 p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-navy font-bold text-frost">
                    {m.initials}
                  </span>
                  <div>
                    <strong className="block text-navy">{m.fullName}</strong>
                    <span className="text-[11px] text-navy-muted">{m.demoEmail}</span>
                  </div>
                </div>
                <StatusBadge tone={m.status === 'Active' ? 'success' : 'coral'}>
                  {m.status}
                </StatusBadge>
              </div>
              <div className="text-[11px] text-navy-muted">
                Role: <strong className="text-navy">{roleMap.get(m.primaryRoleId)?.name}</strong> ·{' '}
                Dept: {deptMap.get(m.departmentId)?.name}
              </div>
              <div className="flex justify-end gap-2 border-t border-navy/10 pt-2">
                <Link to={`/app/team/members/${m.id}`} className="font-semibold text-coral-deep">
                  View Profile →
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      {pageCount > 1 ? (
        <div className="flex items-center justify-end gap-2 text-xs">
          <span className="text-navy-muted">
            Page {page} of {pageCount}
          </span>
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-navy/15 bg-surface px-2.5 py-1 disabled:opacity-40"
          >
            Prev
          </button>
          <button
            type="button"
            disabled={page >= pageCount}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-navy/15 bg-surface px-2.5 py-1 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      ) : null}

      <Dialog open={Boolean(confirmAction)} onOpenChange={(o) => !o && setConfirmAction(null)}>
        <DialogContent>
          <DialogTitle>
            {confirmAction?.kind === 'suspend'
              ? `Confirm Member Suspension · ${confirmAction.member.fullName}`
              : `Confirm Member Removal · ${confirmAction?.member.fullName}`}
          </DialogTitle>
          <DialogDescription>
            {confirmAction?.kind === 'suspend'
              ? 'Suspended members immediately revert to default-deny permissions inside the frontend simulation. Last Organization Owner protection remains enforced.'
              : 'Removes the demonstration employee record from this workspace roster cleanly.'}
          </DialogDescription>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmAction(null)}
              className="rounded-xl border border-navy/15 px-3 py-1.5 text-xs font-semibold text-navy"
            >
              Cancel
            </button>
            <button type="button" onClick={executeConfirmed} className="btn-primary text-xs">
              {confirmAction?.kind === 'suspend' ? 'Confirm Suspend' : 'Confirm Remove'}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
