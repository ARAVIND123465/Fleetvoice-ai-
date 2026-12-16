import { useMemo, useState } from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { INCIDENT_SEVERITIES, INCIDENT_STATUSES } from '@/data/incidents.mock';
import { useDashboardStore } from '@/stores/dashboard.store';
import type {
  ControlTowerIncident,
  IncidentSeverity,
  IncidentStatus,
} from '@/types/incident.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { cn } from '@/lib/utils';
import { DashboardEmptyState } from './DashboardEmptyState';

interface PriorityIncidentPanelProps {
  workspaceId: string;
  onInspectIncident: (incident: ControlTowerIncident) => void;
  onAcknowledgeIncident: (incidentId: string) => void;
}

const SEVERITY_ORDER: Readonly<Record<IncidentSeverity, number>> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

export function PriorityIncidentPanel({
  workspaceId,
  onInspectIncident,
  onAcknowledgeIncident,
}: PriorityIncidentPanelProps): JSX.Element {
  const incidents = useDashboardStore((s) => s.incidents);
  const regionFilter = useDashboardStore((s) => s.regionFilter);
  const selectedIncidentId = useDashboardStore((s) => s.selectedIncidentId);

  const [severityFilter, setSeverityFilter] = useState<'All' | IncidentSeverity>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | IncidentStatus>('All');

  const filteredIncidents = useMemo(
    () =>
      incidents
        .filter(
          (i) =>
            i.workspaceId === workspaceId &&
            (regionFilter === 'All Regions' || i.region === regionFilter) &&
            (severityFilter === 'All' || i.severity === severityFilter) &&
            (statusFilter === 'All' || i.status === statusFilter),
        )
        .sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]),
    [incidents, workspaceId, regionFilter, severityFilter, statusFilter],
  );

  return (
    <section aria-label="Priority incident center" className="fv-card flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-coral-deep" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold text-navy">
              Priority Incident Center
            </h2>
          </div>
          <p className="mt-1 text-xs text-navy-muted">
            Simulated breakdowns, delays, and dock alerts ranked by urgency.
          </p>
        </div>

        <Link
          to="/app/incidents"
          className="text-xs font-bold text-navy hover:text-coral-deep hover:underline"
        >
          Open Incidents →
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="inc-sev-filter" className="sr-only">
          Filter incidents by severity
        </label>
        <select
          id="inc-sev-filter"
          aria-label="Filter incidents by severity"
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value as 'All' | IncidentSeverity)}
          className="min-h-[34px] rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
        >
          <option value="All">All Severities</option>
          {INCIDENT_SEVERITIES.map((sev) => (
            <option key={sev} value={sev}>
              {sev}
            </option>
          ))}
        </select>

        <label htmlFor="inc-status-filter" className="sr-only">
          Filter incidents by status
        </label>
        <select
          id="inc-status-filter"
          aria-label="Filter incidents by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | IncidentStatus)}
          className="min-h-[34px] rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
        >
          <option value="All">All Statuses</option>
          {INCIDENT_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {filteredIncidents.length === 0 ? (
        <DashboardEmptyState
          title="No incidents match filters"
          description="Reset severity or status filters to inspect workspace incident records."
          onResetFilters={() => {
            setSeverityFilter('All');
            setStatusFilter('All');
          }}
        />
      ) : (
        <div className="space-y-2.5">
          {filteredIncidents.map((inc) => {
            const isSelected = selectedIncidentId === inc.id;
            return (
              <div
                key={inc.id}
                className={cn(
                  'rounded-2xl border p-3.5 transition-colors',
                  isSelected
                    ? 'border-coral bg-powder-soft/45'
                    : 'border-navy/10 bg-frost/70 hover:border-navy/25',
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-extrabold text-navy">{inc.id}</span>
                      <StatusBadge
                        tone={
                          inc.severity === 'Critical' || inc.severity === 'High'
                            ? 'coral'
                            : 'powder'
                        }
                      >
                        {inc.severity}
                      </StatusBadge>
                      <StatusBadge tone={inc.status === 'Resolved' ? 'success' : 'navy'}>
                        {inc.status}
                      </StatusBadge>
                      <span className="text-[11px] text-navy-muted">{inc.reportedTime}</span>
                    </div>

                    <h3 className="mt-1.5 text-sm font-bold text-navy">
                      {inc.category} · {inc.vehicleRef}
                    </h3>
                    <p className="mt-0.5 text-xs text-navy-muted">
                      Shipment {inc.shipmentRef} · Operator: {inc.assignedOperator}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {inc.status === 'Open' ? (
                      <button
                        type="button"
                        onClick={() => onAcknowledgeIncident(inc.id)}
                        className="inline-flex min-h-[30px] items-center gap-1 rounded-lg bg-navy px-2.5 text-[11px] font-semibold text-frost hover:bg-navy-mid"
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                        Acknowledge
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => onInspectIncident(inc)}
                      className="min-h-[30px] rounded-lg border border-navy/15 bg-surface px-2.5 text-[11px] font-bold text-navy hover:bg-powder-soft"
                    >
                      Details
                    </button>
                  </div>
                </div>

                <p className="mt-2 rounded-xl bg-surface px-3 py-2 text-xs text-navy-muted">
                  <strong className="text-navy">Next action:</strong> {inc.recommendedNextAction}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
