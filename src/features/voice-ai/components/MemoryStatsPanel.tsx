import { useState } from 'react';
import { Brain, Languages, RefreshCw, Trash2 } from 'lucide-react';
import { formatLanguageDisplayName } from '../utils/audio';
import type { SessionMemoryStatsSnapshot } from '../services/memoryApi';

interface MemoryStatsPanelProps {
  sessionId: string | null;
  stats: SessionMemoryStatsSnapshot | null;
  localMessageCount: number;
  currentLanguage: string;
  activeWorkflow: string | null;
  onRefreshStats?: () => void;
  onConfirmResetMemory: () => void;
}

export function MemoryStatsPanel({
  sessionId,
  stats,
  localMessageCount,
  currentLanguage,
  activeWorkflow,
  onRefreshStats,
  onConfirmResetMemory,
}: MemoryStatsPanelProps): JSX.Element {
  const [confirmingReset, setConfirmingReset] = useState<boolean>(false);

  const displayedMessages = stats ? stats.recent_message_count : localMessageCount;
  const displayedWorkflow = stats?.active_workflow ?? activeWorkflow ?? 'general_assistant';
  const displayedLanguage = formatLanguageDisplayName(
    stats?.language_preference ?? currentLanguage,
  );
  const tokenEstimate = stats?.estimated_context_tokens ?? 0;
  const summaryActive = Boolean(stats?.summary_available);

  return (
    <div
      aria-label="Conversation memory and context telemetry"
      className="space-y-2.5 rounded-2xl border border-powder/25 bg-navy-mid/60 p-3.5 text-xs text-frost"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-powder">
          <Brain className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
          <span>Session Memory &amp; Context</span>
        </div>

        <div className="flex items-center gap-2">
          {sessionId && onRefreshStats ? (
            <button
              type="button"
              onClick={onRefreshStats}
              aria-label="Refresh memory stats"
              className="inline-flex items-center gap-1 rounded-lg border border-frost/20 px-2 py-1 text-[11px] font-semibold text-powder hover:text-frost"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              <span>Stats</span>
            </button>
          ) : null}

          {!confirmingReset ? (
            <button
              type="button"
              disabled={!sessionId && localMessageCount === 0}
              onClick={() => setConfirmingReset(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-coral/40 bg-coral/15 px-2.5 py-1 text-[11px] font-bold text-coral hover:bg-coral hover:text-navy disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              <span>Reset Memory</span>
            </button>
          ) : (
            <div
              className="flex items-center gap-1.5"
              role="group"
              aria-label="Confirm memory reset"
            >
              <button
                type="button"
                onClick={() => {
                  setConfirmingReset(false);
                  onConfirmResetMemory();
                }}
                className="rounded-lg bg-coral px-2.5 py-1 text-[11px] font-bold text-navy hover:opacity-90"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="rounded-lg border border-frost/20 px-2 py-1 text-[11px] text-powder hover:text-frost"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-5">
        <div className="rounded-xl border border-frost/10 bg-surface/5 px-2.5 py-1.5">
          <span className="block text-[10px] text-powder/80">Messages</span>
          <strong className="font-mono text-frost">{displayedMessages}</strong>
        </div>
        <div className="rounded-xl border border-frost/10 bg-surface/5 px-2.5 py-1.5">
          <span className="block text-[10px] text-powder/80">Active Workflow</span>
          <strong className="block truncate font-mono text-frost">{displayedWorkflow}</strong>
        </div>
        <div className="rounded-xl border border-frost/10 bg-surface/5 px-2.5 py-1.5">
          <span className="flex items-center gap-1 text-[10px] text-powder/80">
            <Languages className="h-2.5 w-2.5" aria-hidden="true" />
            <span>Language</span>
          </span>
          <strong className="block truncate text-frost">{displayedLanguage}</strong>
        </div>
        <div className="rounded-xl border border-frost/10 bg-surface/5 px-2.5 py-1.5">
          <span className="block text-[10px] text-powder/80">Context Tokens</span>
          <strong className="font-mono text-frost">
            {tokenEstimate} ({stats?.token_count_source ?? 'estimated'})
          </strong>
        </div>
        <div className="rounded-xl border border-frost/10 bg-surface/5 px-2.5 py-1.5">
          <span className="block text-[10px] text-powder/80">Summary</span>
          <strong className="font-mono text-frost">
            {summaryActive ? 'Active' : 'Not Triggered'}
          </strong>
        </div>
      </div>
    </div>
  );
}
