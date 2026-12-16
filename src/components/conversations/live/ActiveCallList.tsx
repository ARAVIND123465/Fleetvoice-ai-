import type { VoiceCall } from '@/types/call.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { cn } from '@/lib/utils';
import { ActiveCallCard } from './ActiveCallCard';

interface ActiveCallListProps {
  calls: ReadonlyArray<VoiceCall>;
  selectedCallId: string | null;
  onSelectCall: (callId: string) => void;
  onResetFilters: () => void;
}

export function ActiveCallList({
  calls,
  selectedCallId,
  onSelectCall,
  onResetFilters,
}: ActiveCallListProps): JSX.Element {
  if (calls.length === 0) {
    return (
      <EmptyState
        title="No active calls match filters"
        description="Reset filters or launch a simulated demo call to monitor live call progression."
        action={
          <button
            type="button"
            onClick={onResetFilters}
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
          >
            Reset Call Filters
          </button>
        }
      />
    );
  }

  return (
    <div className="space-y-2.5" aria-label="Active simulated calls list">
      {calls.map((call) => (
        <ActiveCallCard
          key={call.id}
          call={call}
          selected={selectedCallId === call.id}
          onSelect={onSelectCall}
        />
      ))}
    </div>
  );
}
