import { Link } from 'react-router-dom';
import type { ShipmentDelayAssessment } from '@/types/prediction.types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { RiskScoreIndicator } from '../dashboard/RiskScoreIndicator';
import { RiskFactorPanel } from './RiskFactorPanel';

export function PredictionDetailDrawer({
  assessment,
  onClose,
}: {
  assessment: ShipmentDelayAssessment | null;
  onClose: () => void;
}): JSX.Element {
  return (
    <Dialog open={Boolean(assessment)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto">
        {assessment ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <DialogTitle>{assessment.shipmentId} · Simulated Risk Summary</DialogTitle>
                <DialogDescription>
                  {assessment.customerName} · {assessment.corridor} · Planned:{' '}
                  {assessment.plannedDeliveryTime}
                </DialogDescription>
              </div>
              <RiskScoreIndicator risk={assessment.risk} />
            </div>

            <RiskFactorPanel assessment={assessment} />

            <div className="flex justify-end gap-2">
              <Link
                to={`/app/predictions/shipments/${assessment.shipmentId}`}
                onClick={onClose}
                className="btn-primary text-xs"
              >
                Open Full Shipment Risk View
              </Link>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
