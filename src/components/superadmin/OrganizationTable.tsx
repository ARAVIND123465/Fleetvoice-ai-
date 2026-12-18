import { useMemo, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { PlatformOrganization } from '@/types/superAdmin.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function OrganizationTable({
  organizations,
}: {
  organizations: ReadonlyArray<PlatformOrganization>;
}): JSX.Element {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | PlatformOrganization['lifecycleStatus']>(
    'All',
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return organizations.filter((org) => {
      if (statusFilter !== 'All' && org.lifecycleStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        org.name.toLowerCase().includes(q) ||
        org.id.toLowerCase().includes(q) ||
        org.region.toLowerCase().includes(q) ||
        org.planTier.toLowerCase().includes(q)
      );
    });
  }, [organizations, search, statusFilter]);

  return (
    <div className="space-y-4 text-xs">
      <div className="fv-card flex flex-wrap items-center gap-3 p-4">
        <label className="relative min-w-[220px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-navy-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search organizations"
            placeholder="Search organization name, ID, region, or tier..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 py-2 pl-8 pr-3 text-navy"
          />
        </label>

        <select
          aria-label="Filter organizations by lifecycle status"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'All' | PlatformOrganization['lifecycleStatus'])
          }
          className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
        >
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Trial">Trial</option>
          <option value="Suspended">Suspended</option>
          <option value="Archived">Archived</option>
        </select>
      </div>

      <div className="fv-card overflow-x-auto p-0">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-navy/10 bg-frost/75 text-[10px] uppercase text-navy-muted">
              <th className="px-4 py-3 font-semibold">Organization</th>
              <th className="px-4 py-3 font-semibold">Plan Tier</th>
              <th className="px-4 py-3 font-semibold">Lifecycle</th>
              <th className="px-4 py-3 font-semibold">Fleet / Calls (Sim)</th>
              <th className="px-4 py-3 font-semibold">Est. MRR / Cost</th>
              <th className="px-4 py-3 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            {filtered.map((org) => (
              <tr key={org.id} className="hover:bg-frost/50">
                <td className="px-4 py-3">
                  <strong className="block text-navy">{org.name}</strong>
                  <span className="font-mono text-[10px] text-navy-muted">
                    {org.id} · {org.region}
                  </span>
                </td>
                <td className="px-4 py-3 text-navy">
                  <span className="font-semibold">{org.planTier}</span>
                  <span className="block text-[10px] text-navy-muted">
                    Sub: {org.subscriptionStatus}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge
                    tone={
                      org.lifecycleStatus === 'Active'
                        ? 'success'
                        : org.lifecycleStatus === 'Suspended'
                          ? 'coral'
                          : 'powder'
                    }
                  >
                    {org.lifecycleStatus}
                  </StatusBadge>
                </td>
                <td className="px-4 py-3 text-navy">
                  {org.vehicleCount} vehicles · {org.monthlyCallVolume.toLocaleString()} calls/mo
                </td>
                <td className="px-4 py-3 font-mono text-navy">
                  ${org.estMonthlyRevenueUsd} / ${org.estMonthlyPlatformCostUsd}
                </td>
                <td className="px-4 py-3">
                  <Link
                    to={`/superadmin/organizations/${org.id}`}
                    className="inline-flex items-center gap-1 font-semibold text-coral-ink hover:underline"
                  >
                    Manage
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
