import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  Kanban,
  OctagonAlert,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Table2,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useIncidentSimulation } from '@/hooks/useIncidentSimulation';
import { calculateIncidentKPIs, calculateSLAStatus } from '@/services/mockIncident.service';
import { useApprovalsStore } from '@/stores/approvals.store';
import { useIncidentsStore } from '@/stores/incidents.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { IncidentFilters, type IncidentFilterValues } from '../management/IncidentFilters';
import { IncidentKanbanBoard } from '../management/IncidentKanbanBoard';
import { IncidentTable } from '../management/IncidentTable';
import { IncidentKPICard } from './IncidentKPICard';
import { IncidentSimulationControls } from './IncidentSimulationControls';

const DEFAULT_FILTERS: IncidentFilterValues = {
  search: '',
  category: 'All',
  severity: 'All',
  status: 'All',
  operator: 'All',
  region: 'All Regions',
};

export function IncidentCommandCenter(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  useIncidentSimulation(activeWorkspace.id);

  const allIncidents = useIncidentsStore((s) => s.incidents);
  const allPlans = useIncidentsStore((s) => s.recoveryPlans);
  const policies = useIncidentsStore((s) => s.slaPolicies);
  const allApprovals = useApprovalsStore((s) => s.requests);

  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [filters, setFilters] = useState<IncidentFilterValues>(DEFAULT_FILTERS);

  const wsIncidents = useMemo(
    () => allIncidents.filter((i) => i.workspaceId === activeWorkspace.id),
    [allIncidents, activeWorkspace.id],
  );
  const wsApprovals = useMemo(
    () =>
      allApprovals.filter(
        (a) =>
          a.workspaceId === activeWorkspace.id &&
          (a.status === 'Pending' || a.status === 'Revision requested'),
      ),
    [allApprovals, activeWorkspace.id],
  );
  const wsPlans = useMemo(
    () => allPlans.filter((p) => p.workspaceId === activeWorkspace.id),
    [allPlans, activeWorkspace.id],
  );

  const kpis = useMemo(() => calculateIncidentKPIs(wsIncidents, policies), [wsIncidents, policies]);

  const operators = useMemo(
    () => Array.from(new Set(wsIncidents.map((i) => i.assignedOperator))),
    [wsIncidents],
  );

  const filteredIncidents = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return wsIncidents.filter((inc) => {
      if (filters.category !== 'All' && inc.category !== filters.category) return false;
      if (filters.severity !== 'All' && inc.severity !== filters.severity) return false;
      if (filters.status !== 'All' && inc.status !== filters.status) return false;
      if (filters.operator !== 'All' && inc.assignedOperator !== filters.operator) return false;
      if (filters.region !== 'All Regions' && inc.region !== filters.region) return false;
      if (!q) return true;
      return (
        inc.id.toLowerCase().includes(q) ||
        inc.title.toLowerCase().includes(q) ||
        (inc.shipmentId?.toLowerCase().includes(q) ?? false) ||
        (inc.vehicleReg?.toLowerCase().includes(q) ?? false) ||
        inc.reportedLocation.toLowerCase().includes(q)
      );
    });
  }, [wsIncidents, filters]);

  const severityCounts = useMemo(
    () =>
      (['Critical', 'High', 'Medium', 'Low', 'Informational'] as const).map((sev) => ({
        sev,
        count: wsIncidents.filter((i) => i.severity === sev).length,
      })),
    [wsIncidents],
  );

  const recentEvents = useMemo(
    () => wsIncidents.flatMap((inc) => inc.timeline).slice(0, 6),
    [wsIncidents],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Exception Command`}
        title="Incident & Exception Command Center"
        description="Triage operational breakdowns, freight delays, warehouse detention, AI recovery proposals, SLA targets, and human approvals across the workspace."
        badgeLabel="Simulation Mode"
        badgeTone="coral"
        actions={
          <>
            <Link
              to="/app/incidents/escalations"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              Escalations ({kpis.escalatedIncidents})
            </Link>
            <Link
              to="/app/incidents/playbooks"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Playbooks
            </Link>
            <Link
              to="/app/incidents/analytics"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              Analytics
            </Link>
            <Link
              to="/app/approvals"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Approvals ({wsApprovals.length})
            </Link>
            <Link
              to="/app/incidents/create"
              className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Report Incident
            </Link>
          </>
        }
      />

      <IncidentSimulationControls workspaceId={activeWorkspace.id} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <IncidentKPICard
          label="Total Incidents"
          value={kpis.totalIncidents}
          caption="Workspace exception records"
          icon={AlertTriangle}
        />
        <IncidentKPICard
          label="Open / Unresolved"
          value={kpis.openIncidents}
          caption="Requiring triage or recovery"
          icon={Clock}
          tone="navy"
        />
        <IncidentKPICard
          label="Critical Severity"
          value={kpis.criticalIncidents}
          caption="Immediate triage priority"
          icon={OctagonAlert}
          tone="coral"
        />
        <IncidentKPICard
          label="High Priority"
          value={kpis.highPriorityIncidents}
          caption="Elevated schedule exposure"
          icon={AlertTriangle}
          tone="coral"
        />
        <IncidentKPICard
          label="Awaiting Approval"
          value={kpis.awaitingApprovalIncidents}
          caption="Human review required"
          icon={ShieldCheck}
          tone="coral"
          to="/app/approvals"
        />
        <IncidentKPICard
          label="Escalated"
          value={kpis.escalatedIncidents}
          caption="Active escalation queue"
          icon={ShieldAlert}
          tone="coral"
          to="/app/incidents/escalations"
        />
        <IncidentKPICard
          label="Overdue SLA"
          value={kpis.overdueIncidents}
          caption="Demo target threshold breached"
          icon={Clock}
          tone={kpis.overdueIncidents > 0 ? 'coral' : 'success'}
        />
        <IncidentKPICard
          label="Resolved Today"
          value={kpis.resolvedTodayIncidents}
          caption="Verified or closed records"
          icon={CheckCircle2}
          tone="success"
        />
        <IncidentKPICard
          label="Avg Resolution"
          value={`${kpis.avgResolutionTimeMin}m`}
          caption="Mean simulated resolution time"
          icon={Clock}
        />
        <IncidentKPICard
          label="SLA Target Rate"
          value={`${kpis.slaComplianceRatePct}%`}
          caption="Demo configuration benchmark"
          icon={TrendingUp}
          tone="success"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="fv-card space-y-2.5 p-4 text-xs">
          <strong className="font-display text-base font-semibold text-navy">
            Severity Distribution
          </strong>
          <div className="flex flex-wrap gap-2">
            {severityCounts.map((s) => (
              <StatusBadge
                key={s.sev}
                tone={s.sev === 'Critical' || s.sev === 'High' ? 'coral' : 'powder'}
              >
                {s.sev}: {s.count}
              </StatusBadge>
            ))}
          </div>
          <p className="text-[11px] text-navy-muted">
            Pending Approval Queue: <strong className="text-navy">{wsApprovals.length}</strong> ·{' '}
            Recovery Plans Drafted: <strong className="text-navy">{wsPlans.length}</strong>
          </p>
        </div>

        <div className="fv-card space-y-2 p-4 text-xs">
          <div className="flex items-center justify-between">
            <strong className="font-display text-base font-semibold text-navy">
              Pending Approval Queue
            </strong>
            <Link to="/app/approvals" className="font-semibold text-powder-deep hover:underline">
              Review All →
            </Link>
          </div>
          {wsApprovals.length === 0 ? (
            <p className="text-navy-muted">Zero pending approvals in workspace.</p>
          ) : (
            <ul className="space-y-1.5">
              {wsApprovals.slice(0, 3).map((apr) => (
                <li
                  key={apr.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-navy/10 bg-frost/60 px-2.5 py-1.5"
                >
                  <Link
                    to={`/app/approvals/${apr.id}`}
                    className="truncate font-semibold text-navy hover:underline"
                  >
                    {apr.id} · {apr.title}
                  </Link>
                  <StatusBadge tone="coral">{apr.priority}</StatusBadge>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="fv-card space-y-2 p-4 text-xs">
          <strong className="font-display text-base font-semibold text-navy">
            Recent Incident Activity
          </strong>
          {recentEvents.length === 0 ? (
            <p className="text-navy-muted">No recent simulated events.</p>
          ) : (
            <ul className="space-y-1.5">
              {recentEvents.slice(0, 3).map((ev) => (
                <li
                  key={ev.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-navy/10 bg-frost/60 px-2.5 py-1.5"
                >
                  <Link
                    to={`/app/incidents/${ev.incidentId}`}
                    className="truncate font-semibold text-navy hover:underline"
                  >
                    {ev.incidentId}: {ev.eventType}
                  </Link>
                  <span className="font-mono text-[10px] text-navy-muted">
                    {
                      calculateSLAStatus(
                        wsIncidents.find((i) => i.id === ev.incidentId) ?? wsIncidents[0],
                        policies,
                      ).status
                    }
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <IncidentFilters
        filters={filters}
        operators={operators}
        onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
        onReset={() => setFilters(DEFAULT_FILTERS)}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-navy-muted">
          Showing {filteredIncidents.length} of {wsIncidents.length} workspace incidents
        </span>
        <div className="inline-flex rounded-xl border border-navy/15 bg-surface p-1">
          <button
            type="button"
            aria-pressed={viewMode === 'table'}
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 font-semibold ${
              viewMode === 'table' ? 'bg-navy text-frost' : 'text-navy-muted'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
            Table View
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'kanban'}
            onClick={() => setViewMode('kanban')}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 font-semibold ${
              viewMode === 'kanban' ? 'bg-navy text-frost' : 'text-navy-muted'
            }`}
          >
            <Kanban className="h-3.5 w-3.5" aria-hidden="true" />
            Kanban Board
          </button>
        </div>
      </div>

      {viewMode === 'table' ? (
        <IncidentTable incidents={filteredIncidents} policies={policies} />
      ) : (
        <IncidentKanbanBoard incidents={filteredIncidents} />
      )}
    </div>
  );
}
