import { CheckCircle2, FileCheck2 } from 'lucide-react';
import type { DeliveryConfirmation } from '@/types/delivery.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface ProofOfDeliveryPreviewProps {
  confirmation: DeliveryConfirmation;
}

export function ProofOfDeliveryPreview({ confirmation }: ProofOfDeliveryPreviewProps): JSX.Element {
  return (
    <div className="fv-card space-y-3 p-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
        <div className="flex items-center gap-2">
          <FileCheck2 className="h-4 w-4 text-success" aria-hidden="true" />
          <strong className="font-display text-base text-navy">
            Proof of Delivery Preview · {confirmation.proofOfDelivery.referenceId}
          </strong>
        </div>
        <StatusBadge tone={confirmation.exceptionReported ? 'coral' : 'success'}>
          {confirmation.condition}
        </StatusBadge>
      </div>

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <dt className="text-navy-muted">Delivered Timestamp</dt>
          <dd className="font-mono font-semibold text-navy">{confirmation.deliveredAt}</dd>
        </div>
        <div>
          <dt className="text-navy-muted">Recipient Placeholder</dt>
          <dd className="font-semibold text-navy">{confirmation.recipientNamePlaceholder}</dd>
        </div>
        <div>
          <dt className="text-navy-muted">Confirmation Method</dt>
          <dd className="font-semibold text-navy">{confirmation.confirmationMethod}</dd>
        </div>
        <div>
          <dt className="text-navy-muted">Delivered / Missing / Damaged</dt>
          <dd className="font-mono font-semibold text-navy">
            {confirmation.deliveredPackageCount} / {confirmation.missingPackageCount} /{' '}
            {confirmation.damagedPackageCount}
          </dd>
        </div>
        <div>
          <dt className="text-navy-muted">Simulated Document Metadata</dt>
          <dd className="font-mono font-semibold text-navy">
            {confirmation.proofOfDelivery.documentLabel}
          </dd>
        </div>
        <div>
          <dt className="text-navy-muted">Discrepancy Review</dt>
          <dd className="flex items-center gap-1 font-semibold text-success">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {confirmation.discrepancyReviewedByOperator ? 'Operator Reviewed' : 'Not Flagged'}
          </dd>
        </div>
      </dl>

      <p className="rounded-xl border border-navy/10 bg-frost/75 p-3 text-navy-muted">
        <strong>Notes:</strong> {confirmation.notes} (Simulated metadata only — no actual signature
        or photo stored.)
      </p>
    </div>
  );
}
