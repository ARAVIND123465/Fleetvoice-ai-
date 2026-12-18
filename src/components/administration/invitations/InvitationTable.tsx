import { useMemo, useState } from 'react';
import { RefreshCw, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { RoleDefinition } from '@/types/permission.types';
import type { InvitationStatus, TeamInvitationRecord } from '@/types/team.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function InvitationTable({
  invitations,
  roles,
  canManageInvites,
  onResend,
  onRevoke,
  onChangeRole,
  onAcceptPreview,
}: {
  invitations: ReadonlyArray<TeamInvitationRecord>;
  roles: ReadonlyArray<RoleDefinition>;
  canManageInvites: boolean;
  onResend: (id: string) => void;
  onRevoke: (id: string) => void;
  onChangeRole: (id: string, role: RoleDefinition) => void;
  onAcceptPreview: (id: string) => void;
}): JSX.Element {
  const [statusFilter, setStatusFilter] = useState<'All' | InvitationStatus>('All');
  const [previewInv, setPreviewInv] = useState<TeamInvitationRecord | null>(null);

  const visible = useMemo(
    () => invitations.filter((i) => (statusFilter === 'All' ? true : i.status === statusFilter)),
    [invitations, statusFilter],
  );

  return (
    <div className="space-y-4 text-xs">
      <div className="fv-card flex flex-wrap items-center justify-between gap-2 p-4">
        <strong className="text-navy">Workspace Invitation Directory ({visible.length})</strong>
        <div className="flex flex-wrap gap-1.5">
          {(['All', 'Pending', 'Accepted', 'Expired', 'Revoked'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3 py-1 font-semibold ${
                statusFilter === st
                  ? 'bg-navy text-frost'
                  : 'border border-navy/15 bg-surface text-navy hover:bg-powder-soft'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {previewInv ? (
        <div className="rounded-2xl border border-powder-deep/40 bg-powder-soft/25 p-4 text-navy">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong>
              Invitation Link Preview · {previewInv.inviteeName} ({previewInv.id})
            </strong>
            <div className="flex gap-2">
              {previewInv.status === 'Pending' ? (
                <button
                  type="button"
                  onClick={() => onAcceptPreview(previewInv.id)}
                  className="btn-primary text-xs"
                >
                  Simulate Accept Invitation Now
                </button>
              ) : null}
              <Link
                to={`/login?invite=${previewInv.id}`}
                className="rounded-xl border border-navy/15 bg-surface px-3 py-1.5 font-semibold text-navy hover:bg-powder-soft"
              >
                Open in Task 5 Sign-In View →
              </Link>
              <button
                type="button"
                onClick={() => setPreviewInv(null)}
                className="rounded-xl border border-navy/15 px-3 py-1.5 font-semibold"
              >
                Close
              </button>
            </div>
          </div>
          <p className="mt-1 text-[11px] text-navy-muted">
            Demo email: {previewInv.demoWorkEmail} · Role: {previewInv.roleName} · Invited by:{' '}
            {previewInv.invitedByName}. No real emails or cryptographic tokens are generated.
          </p>
        </div>
      ) : null}

      <div className="fv-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
                <th className="px-4 py-3 font-semibold">Invitee</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Invited By &amp; Created</th>
                <th className="px-4 py-3 font-semibold">Expiry</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {visible.map((inv) => (
                <tr key={inv.id} className="hover:bg-frost/50">
                  <td className="px-4 py-3">
                    <strong className="block text-navy">{inv.inviteeName}</strong>
                    <span className="text-[11px] text-navy-muted">
                      {inv.id} · {inv.demoWorkEmail}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {canManageInvites && inv.status === 'Pending' ? (
                      <select
                        aria-label={`Change invite role for ${inv.inviteeName}`}
                        value={inv.roleId}
                        onChange={(e) => {
                          const role = roles.find((r) => r.id === e.target.value);
                          if (role) onChangeRole(inv.id, role);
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
                      <strong className="text-navy">{inv.roleName}</strong>
                    )}
                  </td>
                  <td className="px-4 py-3 text-navy-muted">
                    <strong className="block text-navy">{inv.invitedByName}</strong>
                    <span>{inv.createdTimestampLabel}</span>
                  </td>
                  <td className="px-4 py-3 font-mono text-navy-muted">{inv.expiryTimestampIso}</td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      tone={
                        inv.status === 'Accepted'
                          ? 'success'
                          : inv.status === 'Pending'
                            ? 'powder'
                            : 'coral'
                      }
                    >
                      {inv.status}
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreviewInv(inv)}
                        className="rounded-lg border border-navy/15 bg-surface px-2.5 py-1 font-semibold text-navy hover:bg-powder-soft"
                      >
                        Preview
                      </button>
                      {canManageInvites &&
                      (inv.status === 'Pending' || inv.status === 'Expired') ? (
                        <button
                          type="button"
                          onClick={() => onResend(inv.id)}
                          aria-label={`Resend invite ${inv.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2.5 py-1 font-semibold text-navy hover:bg-powder-soft"
                        >
                          <RefreshCw className="h-3 w-3" aria-hidden="true" />
                          Resend
                        </button>
                      ) : null}
                      {canManageInvites && inv.status === 'Pending' ? (
                        <button
                          type="button"
                          onClick={() => onRevoke(inv.id)}
                          aria-label={`Revoke invite ${inv.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-coral-deep/30 bg-coral-soft/45 px-2.5 py-1 font-semibold text-coral-ink"
                        >
                          <XCircle className="h-3 w-3" aria-hidden="true" />
                          Revoke
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
