import { ShieldAlert } from 'lucide-react';
import { computeEffectivePermissions } from '@/services/permission.service';
import type { RoleDefinition } from '@/types/permission.types';
import type { OrganizationMember } from '@/types/team.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function EffectivePermissionViewer({
  members,
  roles,
  selectedMemberId,
  onSelectMember,
}: {
  members: ReadonlyArray<OrganizationMember>;
  roles: ReadonlyArray<RoleDefinition>;
  selectedMemberId: string;
  onSelectMember: (memberId: string) => void;
}): JSX.Element {
  const member = members.find((m) => m.id === selectedMemberId) ?? members[0];
  if (!member) {
    return (
      <div className="fv-card p-5 text-xs text-navy-muted">
        No members available in active workspace.
      </div>
    );
  }

  const resolution = computeEffectivePermissions({ member, roles });
  const activeEntries = resolution.entries.filter((e) => e.status !== 'Not allowed');

  return (
    <section aria-label="Effective permission preview" className="fv-card space-y-4 p-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 pb-3">
        <div>
          <strong className="block font-display text-base font-semibold text-navy">
            Effective Permission Resolution Inspector (No Impersonation)
          </strong>
          <p className="text-[11px] text-navy-muted">{resolution.safetyPrecedenceNotice}</p>
        </div>

        <select
          aria-label="Inspect effective permissions for member"
          value={member.id}
          onChange={(e) => onSelectMember(e.target.value)}
          className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 font-semibold text-navy"
        >
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.fullName} ({m.status})
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-navy/10 bg-frost/70 p-3">
          <span className="text-[10px] font-semibold uppercase text-navy-muted">
            Assigned Roles
          </span>
          <strong className="mt-0.5 block text-navy">
            {resolution.roleNames.join(', ') || 'None'}
          </strong>
        </div>
        <div className="rounded-xl border border-navy/10 bg-frost/70 p-3">
          <span className="text-[10px] font-semibold uppercase text-navy-muted">
            Resource Access Scope
          </span>
          <strong className="mt-0.5 block text-navy">{resolution.scopeSummary}</strong>
        </div>
        <div className="rounded-xl border border-navy/10 bg-frost/70 p-3">
          <span className="text-[10px] font-semibold uppercase text-navy-muted">
            Approval Authority
          </span>
          <strong className="mt-0.5 block text-navy">{resolution.approvalAuthoritySummary}</strong>
        </div>
      </div>

      {resolution.restrictedActions.length > 0 ? (
        <div className="rounded-xl border border-coral-deep/30 bg-coral-soft/20 p-3 text-navy">
          <strong className="inline-flex items-center gap-1.5 text-coral-ink">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            Active Constraints &amp; Safety Precedence Rules
          </strong>
          <ul className="mt-1 list-disc pl-5 text-[11px]">
            {resolution.restrictedActions.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="max-h-72 overflow-y-auto rounded-xl border border-navy/10">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-navy/10 bg-frost/80 text-[10px] uppercase text-navy-muted">
              <th className="px-3 py-2 font-semibold">Permission ID</th>
              <th className="px-3 py-2 font-semibold">Resolved Status</th>
              <th className="px-3 py-2 font-semibold">Grant Source / Restriction</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            {activeEntries.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-3 py-4 text-center text-coral-ink">
                  Zero active permissions granted ({member.status} default-deny state).
                </td>
              </tr>
            ) : (
              activeEntries.map((entry) => (
                <tr key={entry.permissionId}>
                  <td className="px-3 py-2 font-mono font-semibold text-navy">
                    {entry.permissionId}
                  </td>
                  <td className="px-3 py-2">
                    <StatusBadge
                      tone={
                        entry.status === 'Allowed'
                          ? 'success'
                          : entry.status === 'Approval required'
                            ? 'coral'
                            : 'powder'
                      }
                    >
                      {entry.status}
                    </StatusBadge>
                  </td>
                  <td className="px-3 py-2 text-navy-muted">
                    <strong className="text-navy">{entry.sourceLabel}</strong>
                    {entry.restrictionReason ? ` · ${entry.restrictionReason}` : ''}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
