import type { AgentStatus } from '@/types/voiceAgent.types';
import { StatusBadge, type StatusTone } from '@/components/shared/StatusBadge';

const STATUS_TONES: Readonly<Record<AgentStatus, StatusTone>> = {
  Draft: 'powder',
  Published: 'success',
  Paused: 'coral',
  Archived: 'navy',
};

interface AgentStatusBadgeProps {
  status: AgentStatus;
}

export function AgentStatusBadge({ status }: AgentStatusBadgeProps): JSX.Element {
  return <StatusBadge tone={STATUS_TONES[status]}>{status}</StatusBadge>;
}
