import { useMemo, useState } from 'react';
import { ArrowLeft, Route } from 'lucide-react';
import { Link } from 'react-router-dom';
import { calculateRouteProgressSummary } from '@/services/mockTracking.service';
import { useTrackingStore } from '@/stores/tracking.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { RouteStatus } from '@/types/tracking.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { RouteVisualization } from '@/components/tracking/routes/RouteVisualization';

const ROUTE_STATUSES: ReadonlyArray<'All' | RouteStatus> = [
  'All',
  'Planned',
  'In progress',
  'Delayed',
  'Deviated',
  'Interrupted',
  'Completed',
];

export default function RoutesPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allRoutes = useTrackingStore((s) => s.routes);
  const [statusFilter, setStatusFilter] = useState<'All' | RouteStatus>('All');
  const [search, setSearch] = useState('');

  const wsRoutes = useMemo(
    () => allRoutes.filter((r) => r.workspaceId === activeWorkspace.id),
    [allRoutes, activeWorkspace.id],
  );

  const summary = useMemo(() => {
    const totalRoutes = wsRoutes.length;
    const inProgressCount = wsRoutes.filter((r) => r.status === 'In progress').length;
    const deviatedOrInterruptedCount = wsRoutes.filter(
      (r) => r.status === 'Deviated' || r.status === 'Interrupted' || r.status === 'Delayed',
    ).length;
    const progressValues = wsRoutes.map((r) => calculateRouteProgressSummary(r).progressPct);
    const averageProgressPct =
      progressValues.length > 0
        ? Math.round(progressValues.reduce((sum, val) => sum + val, 0) / progressValues.length)
        : 0;
    return {
      totalRoutes,
      inProgressCount,
      deviatedOrInterruptedCount,
      averageProgressPct,
    };
  }, [wsRoutes]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return wsRoutes.filter((route) => {
      if (statusFilter !== 'All' && route.status !== statusFilter) return false;
      if (!q) return true;
      return (
        route.id.toLowerCase().includes(q) ||
        route.tripId.toLowerCase().includes(q) ||
        route.origin.toLowerCase().includes(q) ||
        route.destination.toLowerCase().includes(q)
      );
    });
  }, [wsRoutes, statusFilter, search]);

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Route Intelligence`}
        title="Corridor Route Progress & Deviations"
        description="Compare planned corridor stops, completed legs, remaining legs, and illustrative route deviations across active trips."
        badgeLabel="Illustrative Corridors"
        badgeTone="powder"
        actions={
          <Link
            to="/app/tracking"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Live Fleet Map
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="fv-card p-4 text-xs">
          <span className="font-bold uppercase tracking-wider text-navy-muted">Tracked Routes</span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {summary.totalRoutes}
          </strong>
        </div>
        <div className="fv-card p-4 text-xs">
          <span className="font-bold uppercase tracking-wider text-navy-muted">In Progress</span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {summary.inProgressCount}
          </strong>
        </div>
        <div className="fv-card p-4 text-xs">
          <span className="font-bold uppercase tracking-wider text-navy-muted">
            Deviated / Interrupted
          </span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-coral-ink">
            {summary.deviatedOrInterruptedCount}
          </strong>
        </div>
        <div className="fv-card p-4 text-xs">
          <span className="font-bold uppercase tracking-wider text-navy-muted">
            Average Corridor Progress
          </span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {summary.averageProgressPct}%
          </strong>
        </div>
      </div>

      <div className="fv-card flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
        <div className="flex flex-wrap gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search route ID, trip, origin, destination..."
            aria-label="Search routes"
            className="min-h-[36px] min-w-[240px] rounded-xl border border-navy/15 bg-frost/60 px-3 text-navy outline-none focus-visible:border-coral"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | RouteStatus)}
            aria-label="Filter routes by status"
            className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/60 px-3 font-semibold text-navy"
          >
            {ROUTE_STATUSES.map((st) => (
              <option key={st} value={st}>
                Status: {st}
              </option>
            ))}
          </select>
        </div>
        <p className="inline-flex items-center gap-1.5 text-[11px] text-navy-muted">
          <Route className="h-3.5 w-3.5" aria-hidden="true" />
          Distances and ETAs are illustrative fixtures — no live route optimization APIs connected.
        </p>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No simulated routes match filters"
          description="Clear the route status filter or search query to inspect workspace corridors."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filtered.map((route) => (
            <RouteVisualization key={route.id} route={route} />
          ))}
        </div>
      )}
    </PageContainer>
  );
}
