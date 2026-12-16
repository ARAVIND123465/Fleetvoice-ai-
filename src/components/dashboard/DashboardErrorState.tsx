import { AlertTriangle, RefreshCw } from 'lucide-react';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { cn } from '@/lib/utils';

interface DashboardErrorStateProps {
  message: string;
  onRetry: () => void;
}

export function DashboardErrorState({ message, onRetry }: DashboardErrorStateProps): JSX.Element {
  return (
    <div
      role="alert"
      className="fv-card flex flex-col items-center justify-center border-coral-deep/25 bg-surface px-6 py-10 text-center"
    >
      <span className="grid h-11 w-11 place-items-center rounded-xl bg-coral-soft text-coral-ink">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </span>
      <h2 className="mt-3 font-display text-xl font-semibold text-navy">
        Unable to load simulated telemetry
      </h2>
      <p className="mt-1.5 max-w-[440px] text-sm text-navy-muted">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'mt-4 gap-1.5')}
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        Retry Simulation
      </button>
    </div>
  );
}
