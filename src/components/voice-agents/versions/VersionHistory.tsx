import { History, Plus, RotateCcw } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import type { VoiceAgent } from '@/types/voiceAgent.types';
import { AgentStatusBadge } from '@/components/voice-agents/management/AgentStatusBadge';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { VersionComparison } from './VersionComparison';

interface VersionHistoryProps {
  agent: VoiceAgent;
}

export function VersionHistory({ agent }: VersionHistoryProps): JSX.Element {
  const restoreVersion = useVoiceAgentsStore((s) => s.restoreVersion);
  const createNewDraftFromPublished = useVoiceAgentsStore((s) => s.createNewDraftFromPublished);
  const operatorName = useAuthStore((s) => s.user.fullName);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-navy/15 bg-frost/75 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-navy text-frost">
            <History className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <strong className="text-sm font-bold text-navy">
                Working Version: {agent.draftVersionNumber}
              </strong>
              <AgentStatusBadge status={agent.status} />
            </div>
            <p className="text-xs text-navy-muted">
              Latest published immutable version:{' '}
              <strong className="text-navy">
                {agent.publishedVersionNumber ?? 'None published yet'}
              </strong>
            </p>
          </div>
        </div>

        {agent.status === 'Published' ? (
          <button
            type="button"
            onClick={() => createNewDraftFromPublished(agent.id)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-bold text-navy hover:bg-powder-soft"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Create New Draft
          </button>
        ) : null}
      </div>

      {agent.versions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-navy/20 bg-frost/60 p-6 text-center text-xs text-navy-muted">
          No published snapshots yet. Save and publish this agent to record version v1.0.
        </div>
      ) : (
        <div className="space-y-2.5">
          {agent.versions.map((ver) => (
            <div
              key={`${ver.versionNumber}-${ver.createdAt}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-navy/10 bg-surface p-4 text-xs"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-extrabold text-navy">
                    {ver.versionNumber}
                  </span>
                  <AgentStatusBadge status={ver.status} />
                  {ver.status === 'Published' ? (
                    <StatusBadge tone="powder">Immutable</StatusBadge>
                  ) : null}
                </div>
                <p className="mt-1 font-medium text-navy">{ver.changeSummary}</p>
                <span className="mt-0.5 block text-[11px] text-navy-muted">
                  Created {ver.createdAt} by {ver.createdBy}
                </span>
              </div>

              <button
                type="button"
                onClick={() => restoreVersion(agent.id, ver.versionNumber, operatorName)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-navy/15 bg-frost px-3 font-semibold text-navy hover:bg-powder-soft"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Restore as Draft
              </button>
            </div>
          ))}
        </div>
      )}

      <VersionComparison versions={agent.versions} />
    </div>
  );
}
