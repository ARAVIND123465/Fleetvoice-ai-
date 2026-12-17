import type { DocumentStatus } from '@/types/fleet.types';
import { StatusBadge, type StatusTone } from '@/components/shared/StatusBadge';
import { calculateDocumentStatus } from '@/services/mockFleet.service';

const DOC_TONE: Readonly<Record<DocumentStatus, StatusTone>> = {
  Valid: 'success',
  'Expiring soon': 'coral',
  Expired: 'coral',
  Missing: 'coral',
  'Pending review': 'powder',
};

interface DocumentExpiryBadgeProps {
  expiryDate?: string;
  explicitStatus?: DocumentStatus;
  className?: string;
}

export function DocumentExpiryBadge({
  expiryDate,
  explicitStatus,
  className,
}: DocumentExpiryBadgeProps): JSX.Element {
  const status = explicitStatus ?? calculateDocumentStatus(expiryDate ?? '');
  return (
    <StatusBadge tone={DOC_TONE[status]} className={className}>
      {status}
    </StatusBadge>
  );
}
