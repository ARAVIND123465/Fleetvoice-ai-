import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { MOCK_CONTROL_TOWER_INCIDENTS } from '@/data/incidents.mock';
import { useCustomersStore } from '@/stores/customers.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { useTripsStore } from '@/stores/trips.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { ShipmentStatusBadge } from '@/components/shipments/management/ShipmentStatusBadge';

export default function WarehouseDetailPage(): JSX.Element {
  const { warehouseId } = useParams<{ warehouseId: string }>();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());

  const warehouse = useCustomersStore((s) =>
    s.warehouses.find((w) => w.id === warehouseId && w.workspaceId === activeWorkspace.id),
  );
  const allShipments = useShipmentsStore((s) => s.shipments);
  const allTrips = useTripsStore((s) => s.trips);

  const relatedShipments = useMemo(
    () =>
      allShipments.filter(
        (s) =>
          s.workspaceId === activeWorkspace.id &&
          (s.pickupWarehouseId === warehouse?.id ||
            s.origin === warehouse?.name ||
            s.destination === warehouse?.name),
      ),
    [allShipments, activeWorkspace.id, warehouse],
  );

  const relatedTrips = useMemo(
    () =>
      allTrips.filter(
        (t) =>
          t.workspaceId === activeWorkspace.id &&
          (t.origin === warehouse?.name || t.destination === warehouse?.name),
      ),
    [allTrips, activeWorkspace.id, warehouse],
  );

  const waitingIncidents = useMemo(
    () =>
      MOCK_CONTROL_TOWER_INCIDENTS.filter(
        (inc) =>
          inc.workspaceId === activeWorkspace.id &&
          inc.category === 'Warehouse waiting' &&
          inc.region === warehouse?.region,
      ),
    [activeWorkspace.id, warehouse],
  );

  if (!warehouse) {
    return (
      <PageContainer>
        <EmptyState
          title="Simulated location not found"
          description="The requested warehouse or depot ID was not found in the active workspace."
          action={
            <Link to="/app/warehouses" className="btn-primary text-xs">
              Back to Warehouses
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${warehouse.id} · ${warehouse.locationType}`}
        title={warehouse.name}
        description={`${warehouse.demoAddress} · ${warehouse.city}, ${warehouse.state} · Hours: ${warehouse.operatingHours}`}
        badgeLabel={warehouse.status}
        badgeTone={warehouse.status === 'Congested' ? 'coral' : 'success'}
        actions={
          <Link
            to="/app/warehouses"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Locations
          </Link>
        }
      />

      <div className="fv-card grid grid-cols-1 gap-4 p-5 text-xs sm:grid-cols-2">
        <div>
          <span className="text-navy-muted">Demo Facility Contact</span>
          <strong className="mt-1 block text-navy">{warehouse.demoContactDetails}</strong>
        </div>
        <div>
          <span className="text-navy-muted">Loading &amp; Dock Instructions</span>
          <strong className="mt-1 block text-navy">{warehouse.loadingInstructions}</strong>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="fv-card space-y-3 p-5 text-xs">
          <h2 className="font-display text-lg font-semibold text-navy">
            Related Shipments ({relatedShipments.length})
          </h2>
          {relatedShipments.length === 0 ? (
            <p className="text-navy-muted">No active shipments linked to this location.</p>
          ) : (
            <ul className="space-y-2">
              {relatedShipments.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between rounded-xl border border-navy/10 bg-frost/75 p-3"
                >
                  <div>
                    <Link
                      to={`/app/shipments/${s.id}`}
                      className="font-mono font-bold text-navy hover:underline"
                    >
                      {s.id}
                    </Link>
                    <span className="ml-2 text-navy-muted">→ {s.destination}</span>
                  </div>
                  <ShipmentStatusBadge status={s.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="fv-card space-y-3 p-5 text-xs">
          <h2 className="font-display text-lg font-semibold text-navy">
            Related Trips &amp; Dock Waiting Alerts
          </h2>
          {relatedTrips.map((t) => (
            <div key={t.id} className="rounded-xl border border-navy/10 bg-frost/75 p-3">
              <Link
                to={`/app/trips/${t.id}`}
                className="font-mono font-bold text-navy hover:underline"
              >
                {t.id} · {t.tripName}
              </Link>
              <div className="mt-0.5 text-navy-muted">{t.status}</div>
            </div>
          ))}
          {waitingIncidents.map((inc) => (
            <div
              key={inc.id}
              className="rounded-xl border border-coral-deep/25 bg-coral-soft/40 p-3"
            >
              <div className="flex justify-between font-bold text-coral-ink">
                <span>
                  {inc.id} · {inc.vehicleRef}
                </span>
                <StatusBadge tone="coral">{inc.status}</StatusBadge>
              </div>
              <p className="mt-1 text-navy-muted">{inc.summary}</p>
            </div>
          ))}
        </section>
      </div>
    </PageContainer>
  );
}
