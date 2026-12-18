import { useMemo, useState } from 'react';
import { LayoutGrid, Table2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { INTEGRATION_CATALOG } from '@/data/integrations.mock';
import { useIntegrationsStore } from '@/stores/integrations.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { IntegrationCard } from './IntegrationCard';
import { IntegrationFilters, type IntegrationFilterState } from './IntegrationFilters';

const DEFAULT_FILTERS: IntegrationFilterState = {
  search: '',
  category: 'All',
  availability: 'All',
  connectedOnly: false,
};

export function IntegrationMarketplace(): JSX.Element {
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const allConnections = useIntegrationsStore((s) => s.connections);

  const [filters, setFilters] = useState<IntegrationFilterState>(DEFAULT_FILTERS);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const connectedIntegrationIds = useMemo(() => {
    const ids = new Set<string>();
    allConnections
      .filter((c) => c.workspaceId === activeWorkspaceId && c.status !== 'Simulated disconnected')
      .forEach((c) => ids.add(c.integrationId));
    return ids;
  }, [allConnections, activeWorkspaceId]);

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return INTEGRATION_CATALOG.filter((item) => {
      if (filters.category !== 'All' && item.category !== filters.category) return false;
      if (filters.availability !== 'All' && item.availability !== filters.availability)
        return false;
      if (filters.connectedOnly && !connectedIntegrationIds.has(item.id)) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.plannedActions.some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [filters, connectedIntegrationIds]);

  const featuredConnectors = useMemo(() => INTEGRATION_CATALOG.filter((i) => i.featured), []);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-navy/10 bg-powder-soft/35 p-3.5 text-xs text-navy">
        <strong>Planned &amp; Simulated Catalog Notice:</strong> FleetVoice AI does not claim
        official provider partnerships, certifications, or verified live compatibility. All
        connectors configure frontend simulation previews only.
      </div>

      <section className="space-y-2.5">
        <strong className="font-display text-base font-semibold text-navy">
          Featured Connectors
        </strong>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {featuredConnectors.slice(0, 4).map((item) => (
            <IntegrationCard
              key={`feat-${item.id}`}
              integration={item}
              isConnectedInWorkspace={connectedIntegrationIds.has(item.id)}
            />
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="font-display text-base font-semibold text-navy">
          All Connectors ({filtered.length} of {INTEGRATION_CATALOG.length})
        </strong>
        <div className="flex items-center gap-1 rounded-xl border border-navy/15 bg-frost p-1 text-xs">
          <button
            type="button"
            aria-label="Grid view"
            onClick={() => setViewMode('grid')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold ${
              viewMode === 'grid' ? 'bg-navy text-frost' : 'text-navy-muted'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            Grid
          </button>
          <button
            type="button"
            aria-label="Table view"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold ${
              viewMode === 'table' ? 'bg-navy text-frost' : 'text-navy-muted'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
            Table
          </button>
        </div>
      </div>

      <IntegrationFilters value={filters} onChange={setFilters} />

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching integrations"
          description="Clear category or availability filters to browse all 14 ecosystem categories."
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => (
            <IntegrationCard
              key={item.id}
              integration={item}
              isConnectedInWorkspace={connectedIntegrationIds.has(item.id)}
            />
          ))}
        </div>
      ) : (
        <div className="fv-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
                  <th className="px-4 py-3 font-semibold">Integration</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Auth Method</th>
                  <th className="px-4 py-3 font-semibold">Availability</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {filtered.map((item) => {
                  const connected = connectedIntegrationIds.has(item.id);
                  return (
                    <tr key={item.id} className="hover:bg-frost/50">
                      <td className="px-4 py-3">
                        <Link
                          to={`/app/integrations/catalog/${item.id}`}
                          className="font-semibold text-navy hover:text-coral-deep"
                        >
                          {item.name}
                        </Link>
                        <p className="text-[11px] text-navy-muted">{item.description}</p>
                      </td>
                      <td className="px-4 py-3 text-navy">{item.category}</td>
                      <td className="px-4 py-3 text-navy-muted">{item.defaultAuthMethod}</td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          tone={
                            connected
                              ? 'success'
                              : item.availability === 'Simulated Ready'
                                ? 'powder'
                                : 'coral'
                          }
                        >
                          {connected ? 'Simulated Connected' : item.availability}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          to={`/app/integrations/catalog/${item.id}`}
                          className="rounded-lg bg-navy px-2.5 py-1 text-[11px] font-semibold text-frost hover:bg-navy-mid"
                        >
                          Configure
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
