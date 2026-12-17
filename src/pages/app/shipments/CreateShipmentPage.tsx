import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useCustomersStore } from '@/stores/customers.store';
import { useDriversStore } from '@/stores/drivers.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { ShipmentCreationWizard } from '@/components/shipments/creation/ShipmentCreationWizard';

export default function CreateShipmentPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);

  const customers = useCustomersStore((s) => s.customers);
  const warehouses = useCustomersStore((s) => s.warehouses);
  const vehicles = useFleetStore((s) => s.vehicles);
  const drivers = useDriversStore((s) => s.drivers);
  const shipments = useShipmentsStore((s) => s.shipments);
  const createShipment = useShipmentsStore((s) => s.createShipment);

  const wsCustomers = useMemo(
    () => customers.filter((c) => c.workspaceId === activeWorkspace.id && c.status !== 'Archived'),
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
  const existingIds = useMemo(
    () =>
      shipments.filter((s) => s.workspaceId === activeWorkspace.id).map((s) => s.id.toUpperCase()),
    [shipments, activeWorkspace.id],
  );

  return (
    <PageContainer className="max-w-[1160px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Order Creation`}
        title="Create Simulated Shipment"
        description="Complete the 6-step logistics order wizard with cargo capacity verification and customer metadata. Does not issue external carrier bookings."
        badgeLabel="Simulated Booking Wizard"
        badgeTone="powder"
        actions={
          <Link
            to="/app/shipments"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Shipments
          </Link>
        }
      />

      <ShipmentCreationWizard
        mode="create"
        customers={wsCustomers}
        warehouses={wsWarehouses}
        vehicles={wsVehicles}
        drivers={wsDrivers}
        existingShipmentIds={existingIds}
        onSubmitShipment={(values, asDraft) =>
          createShipment(activeWorkspace.id, values, actorName, asDraft)
        }
      />
    </PageContainer>
  );
}
