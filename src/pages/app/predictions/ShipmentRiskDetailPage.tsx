import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { usePredictionAssessment } from '@/hooks/usePredictionAssessment';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { RiskScoreIndicator } from '@/components/predictions/dashboard/RiskScoreIndicator';
import { RiskFactorPanel } from '@/components/predictions/shipment-risk/RiskFactorPanel';

export default function ShipmentRiskDetailPage(): JSX.Element {
  const { shipmentId } = useParams<{ shipmentId: string }>();
  const { selectedShipmentRisk } = usePredictionAssessment(shipmentId);

  if (!selectedShipmentRisk) {
    return (
      <PageContainer>
        <EmptyState
          title="Shipment risk assessment not found"
          description="Choose an active shipment from the Delay Risk Assessment directory."
          action={
            <Link to="/app/predictions/shipments" className="btn-primary text-xs">
              Back to Shipment Risk
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1320px] space-y-6">
      <PageHeader
        eyebrow={`${selectedShipmentRisk.id} · ${selectedShipmentRisk.corridor}`}
        title={`Delay Risk Breakdown — ${selectedShipmentRisk.shipmentId}`}
        description={`Customer: ${selectedShipmentRisk.customerName} · Vehicle: ${selectedShipmentRisk.assignedVehicleReg ?? 'Unassigned'} · Driver: ${selectedShipmentRisk.assignedDriverName ?? 'Unassigned'}`}
        badgeLabel={`${selectedShipmentRisk.risk.category} Risk (${selectedShipmentRisk.risk.numericScore ?? 'Unknown'})`}
        badgeTone={
          selectedShipmentRisk.risk.category === 'High'
            ? 'coral'
            : selectedShipmentRisk.risk.category === 'Medium'
              ? 'powder'
              : 'success'
        }
        actions={
          <>
            <Link
              to="/app/predictions/shipments"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Assessments
            </Link>
            <Link
              to={`/app/shipments/${selectedShipmentRisk.shipmentId}`}
              className="btn-primary text-xs"
            >
              Open Shipment Record
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 text-xs md:grid-cols-3">
        <div className="fv-card space-y-1.5 p-4">
          <span className="text-[11px] font-semibold text-navy-muted">
            Planned vs Estimated ETA
          </span>
          <strong className="block text-navy">
            Planned: {selectedShipmentRisk.plannedDeliveryTime}
          </strong>
          <strong className="block text-coral-deep">
            Estimated: {selectedShipmentRisk.currentEstimatedDeliveryTime}
          </strong>
          <span className="block text-navy-muted">
            Window Delta: {selectedShipmentRisk.estimatedDelayRangeMinutes}
          </span>
        </div>

        <div className="fv-card space-y-1.5 p-4">
          <span className="text-[11px] font-semibold text-navy-muted">Transit &amp; Telemetry</span>
          <strong className="block text-navy">
            Location: {selectedShipmentRisk.currentLocation}
          </strong>
          <span className="block text-navy-muted">
            Freshness: {selectedShipmentRisk.dataFreshnessLabel}
          </span>
          <RiskScoreIndicator risk={selectedShipmentRisk.risk} />
        </div>

        <div className="fv-card space-y-1.5 p-4">
          <span className="text-[11px] font-semibold text-navy-muted">Connected Entities</span>
          <span className="block text-navy">
            Incidents: {selectedShipmentRisk.relatedIncidentIds.join(', ') || 'None'}
          </span>
          <span className="block text-navy">
            Conversations: {selectedShipmentRisk.relatedConversationIds.join(', ') || 'None'}
          </span>
          <span className="block text-navy-muted">Priority: {selectedShipmentRisk.priority}</span>
        </div>
      </div>

      <RiskFactorPanel assessment={selectedShipmentRisk} />

      <section className="fv-card space-y-3 p-5 text-xs">
        <strong className="font-display text-base font-semibold text-navy">
          Assessment History Snapshots (Simulation)
        </strong>
        <ul className="space-y-2">
          {selectedShipmentRisk.historySnapshots.map((h) => (
            <li
              key={`${h.timestamp}-${h.note}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-navy/10 bg-frost/65 p-3"
            >
              <div>
                <strong className="text-navy">{h.timestamp}</strong>
                <p className="text-[11px] text-navy-muted">{h.note}</p>
              </div>
              <span className="font-mono font-bold text-navy">
                {h.category} ({h.score ?? '—'}/100)
              </span>
            </li>
          ))}
        </ul>
      </section>
    </PageContainer>
  );
}
