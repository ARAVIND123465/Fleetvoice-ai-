import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

export interface ApprovalCountdownProps {
  expiresAtEpoch: number;
  nowOverrideEpoch?: number;
}

function formatRemaining(seconds: number): string {
  if (seconds <= 0) return 'Expired';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s left`;
}

export function ApprovalCountdown({
  expiresAtEpoch,
  nowOverrideEpoch,
}: ApprovalCountdownProps): JSX.Element {
  const [nowEpoch, setNowEpoch] = useState<number>(
    () => nowOverrideEpoch ?? Math.floor(Date.now() / 1000),
  );

  useEffect(() => {
    if (nowOverrideEpoch !== undefined) {
      setNowEpoch(nowOverrideEpoch);
      return;
    }
    const timer = window.setInterval(() => {
      setNowEpoch(Math.floor(Date.now() / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [nowOverrideEpoch]);

  const remaining = expiresAtEpoch - nowEpoch;
  const expired = remaining <= 0;

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-medium ${
        expired ? 'text-coral-ink' : 'text-navy-muted'
      }`}
      aria-label="Approval expiration countdown"
    >
      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
      {formatRemaining(remaining)}
    </span>
  );
}
