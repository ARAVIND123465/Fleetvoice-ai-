import { useMemo, useState } from 'react';
import { ArrowLeft, Sliders } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useTrackingStore } from '@/stores/tracking.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type {
  LocationAlertCategory,
  LocationAlertSeverity,
  LocationAlertStatus,
} from '@/types/locationAlert.types';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { LocationAlertTable } from '@/components/tracking/alerts/LocationAlertTable';

const SEVERITIES: ReadonlyArray<'All' | LocationAlertSeverity> = [
  'All',
  'Critical',
  'High',
  'Medium',
  'Low',
  'Informational',
];

const ALERT_STATUSES: ReadonlyArray<'All' | LocationAlertStatus> = [
  'All',
  'New',
  'Acknowledged',
  'Under review',
  'Escalated',
  'Resolved',
  'Dismissed',
];

const ALERT_CATEGORIES: ReadonlyArray<'All' | LocationAlertCategory> = [
  'All',
  'Route deviation',
  'Extended vehicle stop',
  'Warehouse waiting threshold exceeded',
  'Missed planned stop',
  'Delayed arrival',
  'Vehicle location unavailable',
  'Stale location update',
  'Geofence entry',
  'Geofence exit',
  'Reported breakdown',
];

export default function LocationAlertsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);

  const allAlerts = useTrackingStore((s) => s.alerts);
  const delayedMin = useTrackingStore((s) => s.simulation.freshnessThresholdDelayedMin);
  const staleMin = useTrackingStore((s) => s.simulation.freshnessThresholdStaleMin);
  const setFreshnessThresholds = useTrackingStore((s) => s.setFreshnessThresholds);
  const acknowledgeAlert = useTrackingStore((s) => s.acknowledgeAlert);
  const assignAlertOperator = useTrackingStore((s) => s.assignAlertOperator);
  const resolveAlert = useTrackingStore((s) => s.resolveAlert);
  const dismissAlert = useTrackingStore((s) => s.dismissAlert);

  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'All' | LocationAlertSeverity>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | LocationAlertStatus>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | LocationAlertCategory>('All');
  const [draftDelayedInput, setDraftDelayedInput] = useState(String(delayedMin));
  const [draftStaleInput, setDraftStaleInput] = useState(String(staleMin));
  const [thresholdNotice, setThresholdNotice] = useState(false);

  const wsAlerts = useMemo(
    () => allAlerts.filter((a) => a.workspaceId === activeWorkspace.id),
    [allAlerts, activeWorkspace.id],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return wsAlerts.filter((alert) => {
      if (severityFilter !== 'All' && alert.severity !== severityFilter) return false;
      if (statusFilter !== 'All' && alert.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && alert.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        alert.id.toLowerCase().includes(q) ||
        alert.vehicleReg.toLowerCase().includes(q) ||
        alert.driverName.toLowerCase().includes(q) ||
        alert.reason.toLowerCase().includes(q) ||
        (alert.shipmentId?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [wsAlerts, severityFilter, statusFilter, categoryFilter, search]);

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Exception Center`}
        title="Location Alerts & Freshness Rules"
        description="Acknowledge route deviations, extended stops, warehouse dock detentions, stale telemetry warnings, and breakdown exceptions."
        badgeLabel="Simulated Alert Queue"
        badgeTone="coral"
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

      <div className="fv-card space-y-3 p-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-semibold text-navy">
            <Sliders className="h-4 w-4 text-coral-ink" aria-hidden="true" />
            <span>Configurable Location Freshness Thresholds (Simulation)</span>
          </div>
          {thresholdNotice ? (
            <span role="status" className="font-semibold text-success">
              Updated freshness classification ({delayedMin}m delayed · {staleMin}m stale)
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="space-y-1">
            <span className="text-[11px] font-semibold text-navy-muted">
              Delayed Update Threshold (mins)
            </span>
            <input
              type="number"
              min={1}
              max={60}
              value={draftDelayedInput}
              onChange={(e) => setDraftDelayedInput(e.target.value)}
              className="block w-36 rounded-xl border border-navy/15 bg-frost/60 px-3 py-1.5 font-mono text-navy"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] font-semibold text-navy-muted">
              Stale Location Threshold (mins)
            </span>
            <input
              type="number"
              min={2}
              max={240}
              value={draftStaleInput}
              onChange={(e) => setDraftStaleInput(e.target.value)}
              className="block w-36 rounded-xl border border-navy/15 bg-frost/60 px-3 py-1.5 font-mono text-navy"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              const parsedDelayed = Number.parseInt(draftDelayedInput, 10);
              const safeDelayed = Number.isFinite(parsedDelayed) ? Math.max(1, parsedDelayed) : 1;
              const parsedStale = Number.parseInt(draftStaleInput, 10);
              const safeStale = Number.isFinite(parsedStale)
                ? Math.max(safeDelayed + 1, parsedStale)
                : safeDelayed + 5;
              setDraftDelayedInput(String(safeDelayed));
              setDraftStaleInput(String(safeStale));
              setFreshnessThresholds(safeDelayed, safeStale);
              setThresholdNotice(true);
            }}
            className="btn-primary min-h-[34px] text-xs"
          >
            Apply Thresholds
          </button>
        </div>
      </div>

      <div className="fv-card grid grid-cols-1 gap-2 p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search vehicle, alert ID, driver..."
          aria-label="Search location alerts"
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/60 px-3 text-navy outline-none focus-visible:border-coral"
        />
        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value as 'All' | LocationAlertSeverity)}
          aria-label="Filter alerts by severity"
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/60 px-3 font-semibold text-navy"
        >
          {SEVERITIES.map((sev) => (
            <option key={sev} value={sev}>
              Severity: {sev}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | LocationAlertStatus)}
          aria-label="Filter alerts by status"
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/60 px-3 font-semibold text-navy"
        >
          {ALERT_STATUSES.map((st) => (
            <option key={st} value={st}>
              Status: {st}
            </option>
          ))}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'All' | LocationAlertCategory)}
          aria-label="Filter alerts by category"
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/60 px-3 font-semibold text-navy"
        >
          {ALERT_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              Category: {cat}
            </option>
          ))}
        </select>
      </div>

      <LocationAlertTable
        alerts={filtered}
        onAcknowledge={(id) => acknowledgeAlert(id, actorName)}
        onAssignOperator={assignAlertOperator}
        onResolve={(id) => resolveAlert(id, actorName)}
        onDismiss={dismissAlert}
      />
    </PageContainer>
  );
}
