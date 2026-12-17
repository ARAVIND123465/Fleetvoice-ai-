import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useCustomersStore } from '@/stores/customers.store';
import { useTrackingStore } from '@/stores/tracking.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { GeofenceEditor } from '@/components/tracking/geofences/GeofenceEditor';

export default function CreateGeofencePage(): JSX.Element {
  const navigate = useNavigate();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allWarehouses = useCustomersStore((s) => s.warehouses);
  const createGeofence = useTrackingStore((s) => s.createGeofence);

  const wsWarehouses = useMemo(
    () => allWarehouses.filter((w) => w.workspaceId === activeWorkspace.id),
    [allWarehouses, activeWorkspace.id],
  );

  return (
    <PageContainer className="max-w-[1160px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Geofencing`}
        title="Create Circular Geofence"
        description="Define a schematic operational zone, link a regional warehouse if applicable, and preview the boundary radius."
        badgeLabel="Simulation Boundary"
        badgeTone="powder"
        actions={
          <Link
            to="/app/tracking/geofences"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Geofences
          </Link>
        }
      />

      <GeofenceEditor
        mode="create"
        warehouses={wsWarehouses}
        onSubmitGeofence={(values) => {
          const created = createGeofence(activeWorkspace.id, values);
          navigate(`/app/tracking/geofences/${created.id}`);
        }}
      />
    </PageContainer>
  );
}
