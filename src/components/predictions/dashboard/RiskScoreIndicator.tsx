import { AlertOctagon, AlertTriangle, CheckCircle2, HelpCircle } from 'lucide-react';
import type { RiskScore } from '@/types/prediction.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function RiskScoreIndicator({ risk }: { risk: RiskScore }): JSX.Element {
  const Icon =
    risk.category === 'High'
      ? AlertOctagon
      : risk.category === 'Medium'
        ? AlertTriangle
        : risk.category === 'Low'
          ? CheckCircle2
          : HelpCircle;

  const tone =
    risk.category === 'High'
      ? 'coral'
      : risk.category === 'Medium'
        ? 'powder'
        : risk.category === 'Low'
          ? 'success'
          : 'powder';

  return (
    <div className="inline-flex items-center gap-2">
      <StatusBadge tone={tone}>
        <Icon className="mr-1 inline h-3 w-3" aria-hidden="true" />
        {risk.category} Risk
      </StatusBadge>
      <span className="font-mono text-xs font-bold text-navy">
        {risk.numericScore !== null ? `${risk.numericScore}/100` : 'Score Unknown'}
      </span>
    </div>
  );
}
