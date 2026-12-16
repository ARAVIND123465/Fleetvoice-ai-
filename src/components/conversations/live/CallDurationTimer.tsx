import { Clock } from 'lucide-react';
import { formatDurationClock } from '@/services/mockConversation.service';

interface CallDurationTimerProps {
  seconds: number;
  labelPrefix?: string;
}

export function CallDurationTimer({ seconds, labelPrefix }: CallDurationTimerProps): JSX.Element {
  return (
    <span className="inline-flex items-center gap-1 font-mono text-xs font-bold">
      <Clock className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
      {labelPrefix ? <span>{labelPrefix}</span> : null}
      <span>{formatDurationClock(seconds)}</span>
    </span>
  );
}
