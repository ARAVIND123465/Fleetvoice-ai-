import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { DeliveryConfirmationForm } from '@/components/shipments/delivery/DeliveryConfirmationForm';
import { ProofOfDeliveryPreview } from '@/components/shipments/delivery/ProofOfDeliveryPreview';

export default function DeliveryConfirmationPage(): JSX.Element {
  const { shipmentId } = useParams<{ shipmentId: string }>();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);

  const shipment = useShipmentsStore((s) =>
    s.shipments.find(
      (sItem) => sItem.id === shipmentId && sItem.workspaceId === activeWorkspace.id,
    ),
  );
  const allDeliveries = useShipmentsStore((s) => s.deliveries);
  const deliveries = useMemo(
    () => allDeliveries.filter((d) => d.shipmentId === shipmentId),
    [allDeliveries, shipmentId],
  );
  const recordDeliveryConfirmation = useShipmentsStore((s) => s.recordDeliveryConfirmation);

  if (!shipment) {
    return (
      <PageContainer>
        <EmptyState
          title="Simulated shipment not found"
          description="Select a valid workspace shipment to record delivery confirmation."
          action={
            <Link to="/app/shipments" className="btn-primary text-xs">
              Back to Shipments
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1100px] space-y-6">
      <PageHeader
        eyebrow={`Delivery Confirmation · ${shipment.id}`}
        title={`POD for ${shipment.id} (${shipment.customerName})`}
        description="Log simulated package counts, discrepancy reviews, and proof-of-delivery metadata. Never stores real customer signatures or photos."
        badgeLabel="Simulated POD"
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

      <DeliveryConfirmationForm
        shipment={shipment}
        onConfirmDelivery={(values) =>
          recordDeliveryConfirmation({
            shipmentId: shipment.id,
            values,
            actor: actorName,
          })
        }
      />

      {deliveries.length > 0 ? (
        <div className="space-y-4">
          <h2 className="font-display text-lg font-semibold text-navy">
            Recorded Delivery Confirmations
          </h2>
          {deliveries.map((d) => (
            <ProofOfDeliveryPreview key={d.id} confirmation={d} />
          ))}
        </div>
      ) : null}
    </PageContainer>
  );
}
