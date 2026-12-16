import { Archive, Copy, Edit3, Pause, Play, Rocket, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { VoiceAgent } from '@/types/voiceAgent.types';
import { AgentStatusBadge } from './AgentStatusBadge';

interface AgentCardProps {
  agent: VoiceAgent;
  onDuplicate: (agentId: string) => void;
  onPublishRequest: (agent: VoiceAgent) => void;
  onTogglePause: (agent: VoiceAgent) => void;
  onArchiveRequest: (agent: VoiceAgent) => void;
  onDeleteRequest: (agent: VoiceAgent) => void;
}

export function AgentCard({
  agent,
  onDuplicate,
  onPublishRequest,
  onTogglePause,
  onArchiveRequest,
  onDeleteRequest,
}: AgentCardProps): JSX.Element {
  return (
    <article className="fv-card flex flex-col justify-between gap-4 p-5">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-powder-soft px-2.5 py-0.5 text-[11px] font-bold text-navy">
            {agent.category}
          </span>
          <AgentStatusBadge status={agent.status} />
        </div>

        <h2 className="mt-3 font-display text-xl font-semibold text-navy">{agent.name}</h2>
        <p className="mt-1.5 text-xs leading-relaxed text-navy-muted">{agent.description}</p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {agent.config.voice.supportedLanguages.map((lang) => (
            <span
              key={lang}
              className="rounded-md border border-navy/10 bg-frost px-2 py-0.5 text-[11px] font-semibold text-navy"
            >
              {lang}
            </span>
          ))}
        </div>

        <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-navy/10 bg-frost/65 p-3 text-[11px]">
          <div>
            <dt className="text-navy-muted">Version</dt>
            <dd className="font-mono font-bold text-navy">{agent.draftVersionNumber}</dd>
          </div>
          <div>
            <dt className="text-navy-muted">Sim Calls</dt>
            <dd className="font-bold text-navy">{agent.simulatedConversationsCount}</dd>
          </div>
          <div>
            <dt className="text-navy-muted">Updated</dt>
            <dd className="truncate font-medium text-navy">{agent.lastUpdated}</dd>
          </div>
        </dl>
      </div>

      <div className="space-y-2 border-t border-navy/10 pt-3">
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/app/voice-agents/${agent.id}`}
            className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-navy px-3 text-xs font-semibold text-frost hover:bg-navy-mid"
          >
            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit</span>
          </Link>
          <Link
            to={`/app/voice-agents/${agent.id}/test`}
            className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-bold text-navy hover:bg-powder-soft"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Test</span>
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => onDuplicate(agent.id)}
              aria-label={`Duplicate ${agent.name}`}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-navy hover:bg-frost"
            >
              <Copy className="h-3 w-3" aria-hidden="true" />
              Duplicate
            </button>

            {agent.status !== 'Published' && agent.status !== 'Archived' ? (
              <button
                type="button"
                onClick={() => onPublishRequest(agent)}
                aria-label={`Publish ${agent.name}`}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-success hover:bg-success-soft/60"
              >
                <Rocket className="h-3 w-3" aria-hidden="true" />
                Publish
              </button>
            ) : null}

            {agent.status === 'Published' || agent.status === 'Paused' ? (
              <button
                type="button"
                onClick={() => onTogglePause(agent)}
                aria-label={`${agent.status === 'Paused' ? 'Resume' : 'Pause'} ${agent.name}`}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-navy hover:bg-frost"
              >
                <Pause className="h-3 w-3" aria-hidden="true" />
                {agent.status === 'Paused' ? 'Resume' : 'Pause'}
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-1">
            {agent.status !== 'Archived' ? (
              <button
                type="button"
                onClick={() => onArchiveRequest(agent)}
                aria-label={`Archive ${agent.name}`}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-navy-muted hover:bg-frost hover:text-navy"
              >
                <Archive className="h-3 w-3" aria-hidden="true" />
                Archive
              </button>
            ) : null}

            {agent.status === 'Draft' ? (
              <button
                type="button"
                onClick={() => onDeleteRequest(agent)}
                aria-label={`Delete draft ${agent.name}`}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-coral-deep hover:bg-coral-soft/60"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                Delete
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}
