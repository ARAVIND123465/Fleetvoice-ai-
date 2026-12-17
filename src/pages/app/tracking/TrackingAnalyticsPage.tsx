import { Suspense, lazy, useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTrackingStore } from '@/stores/tracking.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';

const TrackingAnalyticsPanel = lazy(
  () => import('@/components/tracking/analytics/TrackingAnalyticsPanel'),
);

export default function TrackingAnalyticsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allLocations = useTrackingStore((s) => s.locations);
  const allRoutes = useTrackingStore((s) => s.routes);
  const allGeoEvents = useTrackingStore((s) => s.geofenceEvents);
  const allAlerts = useTrackingStore((s) => s.alerts);
  const allQueue = useTrackingStore((s) => s.warehouseQueue);

  const wsLocations = useMemo(
    () => allLocations.filter((l) => l.workspaceId === activeWorkspace.id),
    [allLocations, activeWorkspace.id],
  );
  const wsRoutes = useMemo(
    () => allRoutes.filter((r) => r.workspaceId === activeWorkspace.id),
    [allRoutes, activeWorkspace.id],
  );
  const wsEvents = useMemo(
    () => allGeoEvents.filter((e) => e.workspaceId === activeWorkspace.id),
    [allGeoEvents, activeWorkspace.id],
  );
  const wsAlerts = useMemo(
    () => allAlerts.filter((a) => a.workspaceId === activeWorkspace.id),
    [allAlerts, activeWorkspace.id],
  );
  const wsQueue = useMemo(
    () => allQueue.filter((q) => q.workspaceId === activeWorkspace.id),
    [allQueue, activeWorkspace.id],
  );

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Location Intelligence`}
        title="Tracking & Geofence Analytics"
        description="Illustrative utilization, stop-vs-delay frequency, warehouse waiting duration, geofence event distribution, and route deviation ratios computed from workspace records."
        badgeLabel="Illustrative Data"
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

      <Suspense fallback={<LoadingSkeleton rows={5} />}>
        <TrackingAnalyticsPanel
          locations={wsLocations}
          routes={wsRoutes}
          geofenceEvents={wsEvents}
          alerts={wsAlerts}
          warehouseQueue={wsQueue}
        />
      </Suspense>
    </PageContainer>
  );
}
