import { useMemo, useState } from 'react';
import { CheckCircle2, MapPin, MinusCircle, ShieldAlert } from 'lucide-react';
import { PERMISSION_CATEGORIES, PERMISSION_REGISTRY } from '@/config/permissions';
import type { PermissionCategory, RoleDefinition } from '@/types/permission.types';

export function PermissionMatrix({ roles }: { roles: ReadonlyArray<RoleDefinition> }): JSX.Element {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | PermissionCategory>('All');
  const [comparedRoleIds, setComparedRoleIds] = useState<string[]>(() =>
    roles.slice(0, 6).map((r) => r.id),
  );

  const visibleRoles = useMemo(
    () => roles.filter((r) => comparedRoleIds.includes(r.id)),
    [roles, comparedRoleIds],
  );

  const filteredPermissions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PERMISSION_REGISTRY.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.id.toLowerCase().includes(q) ||
        p.label.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [search, categoryFilter]);

  const toggleRoleCol = (roleId: string) => {
    setComparedRoleIds((prev) =>
      prev.includes(roleId)
        ? prev.length > 1
          ? prev.filter((id) => id !== roleId)
          : prev
        : [...prev, roleId],
    );
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="fv-card space-y-3 p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            type="search"
            aria-label="Search permission registry"
            placeholder="Search permission ID, label, or module..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          />
          <select
            aria-label="Filter matrix by module category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'All' | PermissionCategory)}
            className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 font-semibold text-navy"
          >
            <option value="All">All Application Modules ({PERMISSION_REGISTRY.length})</option>
            {PERMISSION_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="font-semibold text-navy-muted">Compare Roles:</span>
          {roles.map((r) => {
            const active = comparedRoleIds.includes(r.id);
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => toggleRoleCol(r.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                  active
                    ? 'bg-navy text-frost'
                    : 'border border-navy/15 bg-surface text-navy hover:bg-powder-soft'
                }`}
              >
                {r.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="fv-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
                <th className="px-4 py-3 font-semibold">Module · Permission</th>
                {visibleRoles.map((r) => (
                  <th key={r.id} className="px-3 py-3 text-center font-semibold text-navy">
                    {r.name}
                    <span className="block text-[10px] font-normal text-navy-muted">
                      {r.isProtected ? 'Protected System' : 'Custom Role'}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {filteredPermissions.map((perm) => (
                <tr key={perm.id} className="hover:bg-frost/50">
                  <td className="px-4 py-2.5">
                    <span className="block font-semibold text-navy">
                      [{perm.category}] {perm.label}
                    </span>
                    <code className="text-[10px] text-navy-muted">{perm.id}</code>
                  </td>
                  {visibleRoles.map((r) => {
                    const granted = r.permissions.includes(perm.id);
                    const state = !granted
                      ? 'Not allowed'
                      : perm.requiresApprovalNote
                        ? 'Approval required'
                        : r.defaultScopeType !== 'Organization-wide'
                          ? 'Restricted by scope'
                          : 'Allowed';

                    return (
                      <td key={`${perm.id}-${r.id}`} className="px-3 py-2.5 text-center">
                        {state === 'Allowed' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-success">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Allowed
                          </span>
                        ) : state === 'Approval required' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-coral-ink">
                            <ShieldAlert
                              className="h-3.5 w-3.5 text-coral-deep"
                              aria-hidden="true"
                            />
                            Approval
                          </span>
                        ) : state === 'Restricted by scope' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-navy">
                            <MapPin className="h-3.5 w-3.5 text-powder-deep" aria-hidden="true" />
                            Scoped
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-navy-muted">
                            <MinusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            Denied
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
