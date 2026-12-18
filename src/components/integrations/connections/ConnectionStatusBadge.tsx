import type { ConnectionStatus, HealthState } from '@/types/integration.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function ConnectionStatusBadge({ status }: { status: ConnectionStatus }): JSX.Element {
  const tone =
    status === 'Simulated connected'
      ? 'success'
      : status === 'Simulated degraded' || status === 'Configuration error'
        ? 'coral'
        : status === 'Paused'
          ? 'navy'
          : 'powder';
  return <StatusBadge tone={tone}>{status}</StatusBadge>;
}

export function HealthStateBadge({ state }: { state: HealthState }): JSX.Element {
  const tone =
    state === 'Healthy'
      ? 'success'
      : state === 'Degraded' || state === 'Unavailable' || state === 'Configuration required'
        ? 'coral'
        : 'powder';
  return <StatusBadge tone={tone}>{state}</StatusBadge>;
}
