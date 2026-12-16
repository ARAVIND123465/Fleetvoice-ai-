import { useMemo } from 'react';
import { Bot } from 'lucide-react';
import { useDashboardStore } from '@/stores/dashboard.store';
import type { AIActionState } from '@/types/dashboard.types';
import { StatusBadge, type StatusTone } from '@/components/shared/StatusBadge';
import { DashboardEmptyState } from './DashboardEmptyState';

interface AIActivityFeedProps {
  workspaceId: string;
}

const ACTION_STATE_TONE: Readonly<Record<AIActionState, StatusTone>> = {
  Proposed: 'powder',
  'Awaiting approval': 'coral',
  Completed: 'success',
  Failed: 'coral',
};

export function AIActivityFeed({ workspaceId }: AIActivityFeedProps): JSX.Element {
  const aiActivities = useDashboardStore((s) => s.aiActivities);
  const regionFilter = useDashboardStore((s) => s.regionFilter);
  const setRegionFilter = useDashboardStore((s) => s.setRegionFilter);

  const filteredEvents = useMemo(
    () =>
      aiActivities.filter(
        (evt) =>
          evt.workspaceId === workspaceId &&
          (regionFilter === 'All Regions' || evt.region === regionFilter),
      ),
    [aiActivities, workspaceId, regionFilter],
  );

  return (
    <section aria-label="AI activity feed" className="fv-card flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-navy" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold text-navy">AI Activity Feed</h2>
          </div>
          <p className="mt-1 text-xs text-navy-muted">
            Chronological operational summaries. Proposed actions require explicit execution or
            approval before completion.
          </p>
        </div>

        <StatusBadge tone="powder">Simulated Stream</StatusBadge>
      </div>

      {filteredEvents.length === 0 ? (
        <DashboardEmptyState
          title="No AI activity in this region"
          description="Switch region filter to All Regions to view workspace activity."
          onResetFilters={() => setRegionFilter('All Regions')}
        />
      ) : (
        <ol className="space-y-3">
          {filteredEvents.map((evt) => (
            <li
              key={evt.id}
              className="rounded-2xl border border-navy/10 bg-frost/70 p-3.5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <StatusBadge tone={ACTION_STATE_TONE[evt.status]}>{evt.status}</StatusBadge>
                  {evt.requiresApproval ? (
                    <span className="rounded-full border border-navy/15 bg-surface px-2 py-0.5 text-[10px] font-bold text-navy">
                      Human Approval Required
                    </span>
                  ) : null}
                </div>
                <span className="text-[11px] text-navy-muted">{evt.timestamp}</span>
              </div>

              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
                <strong className="text-sm font-bold text-navy">{evt.actionType}</strong>
                <span className="font-mono text-[11px] font-semibold text-navy-muted">
                  {evt.relatedEntity}
                </span>
              </div>

              <p className="mt-1 text-navy-muted">{evt.operationalSummary}</p>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 pt-2 text-[11px]">
                <span className="font-semibold text-navy">{evt.voiceAgent}</span>
                <span className="text-navy-muted">{evt.executionResult}</span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
