import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useCustomersStore } from '@/stores/customers.store';
import { useDriversStore } from '@/stores/drivers.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { ShipmentCreationWizard } from '@/components/shipments/creation/ShipmentCreationWizard';

export default function EditShipmentPage(): JSX.Element {
  const { shipmentId } = useParams<{ shipmentId: string }>();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);

  const shipments = useShipmentsStore((s) => s.shipments);
  const updateShipment = useShipmentsStore((s) => s.updateShipment);
  const customers = useCustomersStore((s) => s.customers);
  const warehouses = useCustomersStore((s) => s.warehouses);
  const vehicles = useFleetStore((s) => s.vehicles);
  const drivers = useDriversStore((s) => s.drivers);

  const shipment = shipments.find(
    (s) => s.id === shipmentId && s.workspaceId === activeWorkspace.id,
  );

  const wsCustomers = useMemo(
    () => customers.filter((c) => c.workspaceId === activeWorkspace.id),
    [customers, activeWorkspace.id],
  );
  const wsWarehouses = useMemo(
    () => warehouses.filter((w) => w.workspaceId === activeWorkspace.id),
    [warehouses, activeWorkspace.id],
  );
  const wsVehicles = useMemo(
    () => vehicles.filter((v) => v.workspaceId === activeWorkspace.id && !v.archived),
    [vehicles, activeWorkspace.id],
  );
  const wsDrivers = useMemo(
    () => drivers.filter((d) => d.workspaceId === activeWorkspace.id && !d.archived),
    [drivers, activeWorkspace.id],
  );

  if (!shipment) {
    return (
      <PageContainer>
        <EmptyState
          title="Simulated shipment not found"
          description="The requested shipment ID does not exist in the active workspace."
          action={
            <Link to="/app/shipments" className="btn-primary text-xs">
              Return to Shipments
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1160px] space-y-6">
      <PageHeader
        eyebrow={`Edit Shipment · ${shipment.id}`}
        title={`Edit ${shipment.id}`}
        description="Modify simulated cargo specifications, warehouse origin, or scheduled delivery window."
        badgeLabel="Simulated Edit"
        badgeTone="powder"
        actions={
          <Link
            to={`/app/shipments/${shipment.id}`}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Shipment
          </Link>
        }
      />

      <ShipmentCreationWizard
        mode="edit"
        initialShipment={shipment}
        customers={wsCustomers}
        warehouses={wsWarehouses}
        vehicles={wsVehicles}
        drivers={wsDrivers}
        existingShipmentIds={[]}
        onSubmitShipment={(values) => updateShipment(shipment.id, values, actorName)}
      />
    </PageContainer>
  );
}
