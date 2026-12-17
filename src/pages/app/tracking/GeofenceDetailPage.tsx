import { useMemo, useState } from 'react';
import { Archive, ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useGeofenceEvents } from '@/hooks/useGeofenceEvents';
import { useCustomersStore } from '@/stores/customers.store';
import { useTrackingStore } from '@/stores/tracking.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { GeofenceEditor } from '@/components/tracking/geofences/GeofenceEditor';
import { GeofenceEventTimeline } from '@/components/tracking/geofences/GeofenceEventTimeline';

export default function GeofenceDetailPage(): JSX.Element {
  const { geofenceId } = useParams<{ geofenceId: string }>();
  const navigate = useNavigate();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allGeofences = useTrackingStore((s) => s.geofences);
  const updateGeofence = useTrackingStore((s) => s.updateGeofence);
  const archiveGeofence = useTrackingStore((s) => s.archiveGeofence);
  const allWarehouses = useCustomersStore((s) => s.warehouses);
  const events = useGeofenceEvents(geofenceId);

  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);

  const geofence = useMemo(
    () =>
      allGeofences.find(
        (g) => g.id === geofenceId && g.workspaceId === activeWorkspace.id && !g.archived,
      ),
    [allGeofences, geofenceId, activeWorkspace.id],
  );

  const wsWarehouses = useMemo(
    () => allWarehouses.filter((w) => w.workspaceId === activeWorkspace.id),
    [allWarehouses, activeWorkspace.id],
  );

  if (!geofence) {
    return (
      <PageContainer>
        <EmptyState
          title="Geofence not found"
          description="The requested geofence does not exist or has been archived in this workspace."
          action={
            <Link to="/app/tracking/geofences" className="btn-primary text-xs">
              Back to Geofences
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1200px] space-y-6">
      <PageHeader
        eyebrow={`${geofence.id} · ${geofence.geofenceType}`}
        title={geofence.name}
        description={`Center: ${geofence.centerLabel} (${geofence.region}) · Radius: ${geofence.radiusKm} km · Waiting Threshold: ${geofence.waitingThresholdMin} min`}
        badgeLabel={geofence.enabled ? 'Enabled' : 'Disabled'}
        badgeTone={geofence.enabled ? 'success' : 'neutral'}
        actions={
          <>
            <Link
              to="/app/tracking/geofences"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Geofences
            </Link>
            <button
              type="button"
              onClick={() => setConfirmArchive(true)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-coral-deep/30 bg-coral-soft/50 px-3 text-xs font-semibold text-coral-ink hover:bg-coral-soft"
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              Archive Zone
            </button>
          </>
        }
      />

      {savedNotice ? (
        <div
          role="status"
          className="rounded-2xl border border-success/25 bg-success-soft px-4 py-3 text-xs font-semibold text-success"
        >
          Simulated geofence boundary and alert thresholds updated in workspace store.
        </div>
      ) : null}

      <GeofenceEditor
        mode="edit"
        initialGeofence={geofence}
        warehouses={wsWarehouses}
        onSubmitGeofence={(values) => {
          updateGeofence(geofence.id, values);
          setSavedNotice(true);
        }}
      />

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-navy">
          Recorded Crossing Events ({events.length})
        </h2>
        <GeofenceEventTimeline events={events} />
      </section>

      <Dialog open={confirmArchive} onOpenChange={setConfirmArchive}>
        <DialogContent>
          <DialogTitle>Archive {geofence.name}?</DialogTitle>
          <DialogDescription>
            Archiving removes this circular boundary from live simulation evaluation while keeping
            past crossing records intact.
          </DialogDescription>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmArchive(false)}
              className="rounded-xl border border-navy/15 px-3 py-1.5 text-xs font-semibold text-navy"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                archiveGeofence(geofence.id);
                navigate('/app/tracking/geofences');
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
