import { useMemo, useState } from 'react';
import { Archive, ArrowLeft, Plus, Radar } from 'lucide-react';
import { Link } from 'react-router-dom';
import { OPERATIONAL_REGIONS } from '@/data/fleet.mock';
import { GEOFENCE_TYPES } from '@/data/geofences.mock';
import { useGeofenceEvents } from '@/hooks/useGeofenceEvents';
import { useTrackingStore } from '@/stores/tracking.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { Geofence } from '@/types/geofence.types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { GeofenceEventTimeline } from '@/components/tracking/geofences/GeofenceEventTimeline';

export default function GeofencesPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allGeofences = useTrackingStore((s) => s.geofences);
  const toggleGeofenceEnabled = useTrackingStore((s) => s.toggleGeofenceEnabled);
  const archiveGeofence = useTrackingStore((s) => s.archiveGeofence);
  const recentEvents = useGeofenceEvents();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [regionFilter, setRegionFilter] = useState<string>('All');
  const [archiveTarget, setArchiveTarget] = useState<Geofence | null>(null);

  const wsGeofences = useMemo(
    () => allGeofences.filter((g) => g.workspaceId === activeWorkspace.id && !g.archived),
    [allGeofences, activeWorkspace.id],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return wsGeofences.filter((geo) => {
      if (typeFilter !== 'All' && geo.geofenceType !== typeFilter) return false;
      if (regionFilter !== 'All' && geo.region !== regionFilter) return false;
      if (!q) return true;
      return (
        geo.name.toLowerCase().includes(q) ||
        geo.centerLabel.toLowerCase().includes(q) ||
        geo.id.toLowerCase().includes(q)
      );
    });
  }, [wsGeofences, typeFilter, regionFilter, search]);

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Geofencing`}
        title="Geofence Zones & Event Rules"
        description="Configure circular warehouse, depot, and restricted-zone geofences with entry/exit alerts and waiting-time thresholds."
        badgeLabel="Simulated Boundaries"
        badgeTone="powder"
        actions={
          <>
            <Link
              to="/app/tracking"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Live Fleet Map
            </Link>
            <Link
              to="/app/tracking/geofences/create"
              className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Create Geofence
            </Link>
          </>
        }
      />

      <div className="fv-card flex flex-wrap items-center gap-2 p-4 text-xs">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search geofence name, hub, or ID..."
          aria-label="Search geofences"
          className="min-h-[36px] min-w-[220px] flex-1 rounded-xl border border-navy/15 bg-frost/60 px-3 text-navy outline-none focus-visible:border-coral"
        />
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label="Filter geofences by type"
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/60 px-3 font-semibold text-navy"
        >
          <option value="All">All Types</option>
          {GEOFENCE_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          value={regionFilter}
          onChange={(e) => setRegionFilter(e.target.value)}
          aria-label="Filter geofences by region"
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/60 px-3 font-semibold text-navy"
        >
          <option value="All">All Regions</option>
          {OPERATIONAL_REGIONS.map((reg) => (
            <option key={reg} value={reg}>
              {reg}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No geofences configured"
          description="Create a simulated circular boundary to track warehouse arrivals, waiting times, and zone entries."
          action={
            <Link to="/app/tracking/geofences/create" className="btn-primary text-xs">
              Create Geofence
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((geo) => (
            <article
              key={geo.id}
              className="fv-card flex flex-col justify-between gap-4 p-5 text-xs"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[11px] font-bold text-navy-muted">
                      {geo.id} · {geo.geofenceType}
                    </span>
                    <h2 className="mt-0.5 font-display text-lg font-semibold text-navy">
                      {geo.name}
                    </h2>
                  </div>
                  <StatusBadge
                    tone={
                      !geo.enabled
                        ? 'neutral'
                        : geo.geofenceType === 'Restricted operational zone'
                          ? 'coral'
                          : 'success'
                    }
                  >
                    {geo.enabled ? 'Enabled' : 'Disabled'}
                  </StatusBadge>
                </div>

                <dl className="grid grid-cols-2 gap-2 rounded-xl border border-navy/10 bg-frost/60 p-3">
                  <div>
                    <dt className="text-[11px] text-navy-muted">Center / Region</dt>
                    <dd className="font-semibold text-navy">
                      {geo.centerLabel} ({geo.region})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-navy-muted">Radius / Threshold</dt>
                    <dd className="font-mono font-semibold text-navy">
                      {geo.radiusKm} km · {geo.waitingThresholdMin} min wait
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 pt-3">
                <div className="flex flex-wrap gap-1.5">
                  <Link
                    to={`/app/tracking/geofences/${geo.id}`}
                    className="inline-flex min-h-[30px] items-center gap-1 rounded-lg bg-navy px-2.5 font-semibold text-frost hover:bg-navy-mid"
                  >
                    <Radar className="h-3 w-3" aria-hidden="true" />
                    Inspect &amp; Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleGeofenceEnabled(geo.id)}
                    className="min-h-[30px] rounded-lg border border-navy/15 bg-frost px-2.5 font-semibold text-navy hover:bg-powder-soft"
                  >
                    {geo.enabled ? 'Disable' : 'Enable'}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setArchiveTarget(geo)}
                  aria-label={`Archive ${geo.name}`}
                  className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-coral-deep/30 bg-coral-soft/45 px-2.5 font-semibold text-coral-ink hover:bg-coral-soft"
                >
                  <Archive className="h-3 w-3" aria-hidden="true" />
                  Archive
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-navy">
          Workspace Geofence Event Stream ({recentEvents.length})
        </h2>
        <GeofenceEventTimeline events={recentEvents} />
      </section>

      <Dialog
        open={Boolean(archiveTarget)}
        onOpenChange={(open) => (!open ? setArchiveTarget(null) : undefined)}
      >
        <DialogContent>
          <DialogTitle>Archive geofence zone?</DialogTitle>
          <DialogDescription>
            {archiveTarget
              ? `${archiveTarget.name} (${archiveTarget.id}) will be removed from active simulation monitoring. Historical geofence events remain intact.`
              : ''}
          </DialogDescription>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setArchiveTarget(null)}
              className="rounded-xl border border-navy/15 px-3 py-1.5 text-xs font-semibold text-navy"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (archiveTarget) {
                  archiveGeofence(archiveTarget.id);
                }
                setArchiveTarget(null);
              }}
              className="rounded-xl bg-coral-deep px-3 py-1.5 text-xs font-semibold text-frost"
            >
              Confirm Archive
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
