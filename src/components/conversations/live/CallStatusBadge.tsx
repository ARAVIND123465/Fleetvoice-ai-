import type { LiveCallStatus } from '@/types/call.types';
import { StatusBadge, type StatusTone } from '@/components/shared/StatusBadge';

const CALL_STATUS_TONES: Readonly<Record<LiveCallStatus, StatusTone>> = {
  Queued: 'powder',
  Ringing: 'powder',
  Connected: 'success',
  'In progress': 'success',
  'On hold': 'navy',
  'Human takeover requested': 'coral',
  Transferred: 'coral',
  Completed: 'navy',
  Failed: 'coral',
  Cancelled: 'navy',
};

interface CallStatusBadgeProps {
  status: LiveCallStatus;
}

export function CallStatusBadge({ status }: CallStatusBadgeProps): JSX.Element {
  return <StatusBadge tone={CALL_STATUS_TONES[status]}>{status}</StatusBadge>;
}
