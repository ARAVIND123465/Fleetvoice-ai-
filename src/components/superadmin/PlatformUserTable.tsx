import { useMemo, useState } from 'react';
import { ArrowUpRight, Unlock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { hasPlatformPermission } from '@/services/platformAuth.service';
import { useSuperAdminStore } from '@/stores/superAdmin.store';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function PlatformUserTable(): JSX.Element {
  const users = useSuperAdminStore((s) => s.users);
  const role = useSuperAdminStore((s) => s.platformSession.role);
  const updatePlatformUserStatus = useSuperAdminStore((s) => s.updatePlatformUserStatus);

  const [search, setSearch] = useState('');
  const canManageUsers = hasPlatformPermission(role, 'platform.users.manage');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter(
      (u) =>
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.organizationName.toLowerCase().includes(q),
    );
  }, [users, search]);

  return (
    <div className="space-y-4 text-xs">
      <div className="fv-card flex flex-wrap items-center justify-between gap-3 p-4">
        <input
          type="search"
          aria-label="Search platform users"
          placeholder="Search user name, demo email, or organization..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-w-[260px] flex-1 rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
        />
        <span className="text-navy-muted">
          Showing {filtered.length} cross-tenant identity record(s) (Passwords never exposed)
        </span>
      </div>

      <div className="fv-card overflow-x-auto p-0">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-navy/10 bg-frost/75 text-[10px] uppercase text-navy-muted">
              <th className="px-4 py-3 font-semibold">User</th>
              <th className="px-4 py-3 font-semibold">Organization</th>
              <th className="px-4 py-3 font-semibold">Role</th>
              <th className="px-4 py-3 font-semibold">MFA Preview</th>
              <th className="px-4 py-3 font-semibold">Account Status</th>
              <th className="px-4 py-3 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            {filtered.map((u) => (
              <tr key={u.id} className="hover:bg-frost/50">
                <td className="px-4 py-3">
                  <strong className="block text-navy">{u.name}</strong>
                  <span className="font-mono text-[10px] text-navy-muted">{u.email}</span>
                </td>
                <td className="px-4 py-3 text-navy">{u.organizationName}</td>
                <td className="px-4 py-3 text-navy">{u.roleLabel}</td>
                <td className="px-4 py-3 text-navy">
                  {u.mfaPreviewEnabled ? 'Configured (Sim)' : 'Pending setup'}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge
                    tone={
                      u.accountStatus === 'Active'
                        ? 'success'
                        : u.accountStatus === 'Locked' || u.accountStatus === 'Suspended'
                          ? 'coral'
                          : 'powder'
                    }
                  >
                    {u.accountStatus}
                  </StatusBadge>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/superadmin/users/${u.id}`}
                      className="inline-flex items-center gap-1 font-semibold text-navy hover:underline"
                    >
                      Inspect
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                    {canManageUsers && u.accountStatus === 'Locked' ? (
                      <button
                        type="button"
                        onClick={() =>
                          updatePlatformUserStatus(
                            u.id,
                            'Active',
                            'Simulated account lockout cleared by platform support',
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-powder-soft px-2 py-1 font-semibold text-navy hover:bg-powder"
                      >
                        <Unlock className="h-3 w-3" aria-hidden="true" />
                        Unlock (Sim)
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
  );
}
