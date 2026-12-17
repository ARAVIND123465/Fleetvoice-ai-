import { useMemo } from 'react';
import { ArrowLeft, ExternalLink, Truck } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useTrackingStore } from '@/stores/tracking.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { TripPlaybackPlayer } from '@/components/tracking/playback/TripPlaybackPlayer';

export default function TripPlaybackPage(): JSX.Element {
  const { tripId } = useParams<{ tripId: string }>();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allHistory = useTrackingStore((s) => s.historyRecords);

  const wsHistory = useMemo(
    () => allHistory.filter((h) => h.workspaceId === activeWorkspace.id),
    [allHistory, activeWorkspace.id],
  );

  const selectedHistory = useMemo(
    () => wsHistory.find((h) => h.tripId === tripId) ?? null,
    [wsHistory, tripId],
  );

  if (!selectedHistory) {
    return (
      <PageContainer>
        <EmptyState
          title="No playback telemetry found for trip"
          description="Select one of the seeded workspace trips below to launch simulated route replay."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {wsHistory.map((h) => (
                <Link
                  key={h.id}
                  to={`/app/tracking/playback/${h.tripId}`}
                  className="btn-primary text-xs"
                >
                  Replay {h.tripId} ({h.vehicleReg})
                </Link>
              ))}
              <Link
                to="/app/tracking/history"
                className="rounded-xl border border-navy/15 bg-surface px-3 py-2 text-xs font-semibold text-navy"
              >
                All Location History
              </Link>
            </div>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Trip Route Playback`}
        title={`Simulated Playback · ${selectedHistory.tripId}`}
        description={`Step through recorded location timestamps, speeds, geofence events, and exceptions for ${selectedHistory.vehicleReg} on ${selectedHistory.dateIso}.`}
        badgeLabel="Synchronized Replay"
        badgeTone="coral"
        actions={
          <>
            <Link
              to="/app/tracking/history"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Location History
            </Link>
            <Link
              to={`/app/tracking/vehicles/${selectedHistory.vehicleId}`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
              Vehicle Tracker
            </Link>
            <Link
              to={`/app/trips/${selectedHistory.tripId}`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              Trip Manifest
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </>
        }
      />

      {wsHistory.length > 1 ? (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-navy-muted">Switch Trip Replay:</span>
          {wsHistory.map((h) => (
            <Link
              key={h.tripId}
              to={`/app/tracking/playback/${h.tripId}`}
              className={`rounded-xl px-3 py-1.5 font-semibold transition-colors ${
                h.tripId === selectedHistory.tripId
                  ? 'bg-navy text-frost'
                  : 'border border-navy/15 bg-surface text-navy hover:bg-powder-soft'
              }`}
            >
              {h.tripId} · {h.vehicleReg}
            </Link>
          ))}
        </div>
      ) : null}

      <TripPlaybackPlayer history={selectedHistory} />
    </PageContainer>
  );
}
