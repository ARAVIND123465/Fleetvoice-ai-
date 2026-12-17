import { Activity } from 'lucide-react';
import type { FleetActivityEvent } from '@/types/fleet.types';
import { EmptyState } from '@/components/shared/EmptyState';

interface ActivityTimelineProps {
  events: ReadonlyArray<FleetActivityEvent>;
  emptyTitle?: string;
}

export function ActivityTimeline({
  events,
  emptyTitle = 'No simulated activity recorded yet',
}: ActivityTimelineProps): JSX.Element {
  if (events.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description="Status updates, check-ins, maintenance edits, and assignment actions appear here."
      />
    );
  }

  return (
    <ol className="space-y-3" aria-label="Operational activity timeline">
      {events.map((evt) => (
        <li
          key={evt.id}
          className="flex gap-3 rounded-2xl border border-navy/10 bg-frost/60 p-3.5 text-xs"
        >
          <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-xl bg-powder-soft text-navy">
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-sm font-semibold text-navy">{evt.title}</strong>
              <span className="text-[11px] font-medium text-navy-muted">{evt.timestamp}</span>
            </div>
            <p className="mt-1 text-navy-muted">{evt.description}</p>
            <span className="mt-1 inline-block text-[11px] font-semibold text-navy/80">
              Actor: {evt.actor}
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}
