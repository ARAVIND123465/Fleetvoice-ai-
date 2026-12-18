import type { StatusTone } from '@/components/shared/StatusBadge';
import { StatusBadge } from '@/components/shared/StatusBadge';
import type { AuditEventOutcome } from '@/types/audit.types';

export function AuditOutcomeBadge({ outcome }: { outcome: AuditEventOutcome }): JSX.Element {
  const tone: StatusTone =
    outcome === 'Succeeded'
      ? 'success'
      : outcome === 'Failed' || outcome === 'Denied'
        ? 'coral'
        : outcome === 'Simulated'
          ? 'navy'
          : 'powder';

  return <StatusBadge tone={tone}>{outcome}</StatusBadge>;
}
