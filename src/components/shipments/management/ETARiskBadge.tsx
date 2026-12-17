import type { EtaRiskStatus } from '@/types/shipment.types';
import { StatusBadge, type StatusTone } from '@/components/shared/StatusBadge';

const RISK_TONES: Readonly<Record<EtaRiskStatus, StatusTone>> = {
  'On track': 'success',
  'At risk': 'coral',
  Delayed: 'coral',
  Unknown: 'powder',
};

interface ETARiskBadgeProps {
  risk: EtaRiskStatus;
  className?: string;
}

export function ETARiskBadge({ risk, className }: ETARiskBadgeProps): JSX.Element {
  return (
    <StatusBadge tone={RISK_TONES[risk]} className={className}>
      {risk}
    </StatusBadge>
  );
}
