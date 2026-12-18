import type { StatusTone } from '@/components/shared/StatusBadge';
import { StatusBadge } from '@/components/shared/StatusBadge';
import type { AuditSeverity } from '@/types/audit.types';

export function AuditSeverityBadge({ severity }: { severity: AuditSeverity }): JSX.Element {
  const tone: StatusTone =
    severity === 'Critical' || severity === 'High'
      ? 'coral'
      : severity === 'Medium'
        ? 'powder'
        : 'navy';

  return <StatusBadge tone={tone}>{severity}</StatusBadge>;
}
