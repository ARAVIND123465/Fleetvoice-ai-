import { Link } from 'react-router-dom';
import type { VoiceAgent } from '@/types/voiceAgent.types';
import { AgentStatusBadge } from './AgentStatusBadge';

interface AgentTableProps {
  agents: ReadonlyArray<VoiceAgent>;
  onDuplicate: (agentId: string) => void;
  onPublishRequest: (agent: VoiceAgent) => void;
  onArchiveRequest: (agent: VoiceAgent) => void;
  onDeleteRequest: (agent: VoiceAgent) => void;
}

export function AgentTable({
  agents,
  onDuplicate,
  onPublishRequest,
  onArchiveRequest,
  onDeleteRequest,
}: AgentTableProps): JSX.Element {
  return (
    <div className="fv-card overflow-x-auto p-0">
      <table className="w-full min-w-[820px] border-collapse text-left text-xs">
        <thead className="bg-frost text-[11px] font-bold uppercase tracking-[0.06em] text-navy-muted">
          <tr>
            <th className="px-4 py-3">Agent Name</th>
            <th className="px-4 py-3">Category</th>
            <th className="px-4 py-3">Languages</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Version</th>
            <th className="px-4 py-3">Sim Calls</th>
            <th className="px-4 py-3">Updated</th>
            <th className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-navy/10 bg-surface">
          {agents.map((agent) => (
            <tr key={agent.id} className="hover:bg-powder-soft/30">
              <td className="px-4 py-3">
                <Link
                  to={`/app/voice-agents/${agent.id}`}
                  className="font-bold text-navy hover:underline"
                >
                  {agent.name}
                </Link>
                <div className="max-w-[260px] truncate text-[11px] text-navy-muted">
                  {agent.description}
                </div>
              </td>
              <td className="px-4 py-3 text-navy">{agent.category}</td>
              <td className="px-4 py-3 text-navy-muted">
                {agent.config.voice.supportedLanguages.join(', ')}
              </td>
              <td className="px-4 py-3">
                <AgentStatusBadge status={agent.status} />
              </td>
              <td className="px-4 py-3 font-mono font-semibold text-navy">
                {agent.draftVersionNumber}
              </td>
              <td className="px-4 py-3 font-semibold text-navy">
                {agent.simulatedConversationsCount}
              </td>
              <td className="px-4 py-3 text-navy-muted">{agent.lastUpdated}</td>
              <td className="px-4 py-3 text-right">
                <div className="inline-flex flex-wrap items-center justify-end gap-2">
                  <Link
                    to={`/app/voice-agents/${agent.id}`}
                    className="font-bold text-navy hover:underline"
                  >
                    Edit
                  </Link>
                  <Link
                    to={`/app/voice-agents/${agent.id}/test`}
                    className="font-bold text-coral-deep hover:underline"
                  >
                    Test
                  </Link>
                  <button
                    type="button"
                    onClick={() => onDuplicate(agent.id)}
                    className="font-semibold text-navy-muted hover:text-navy"
                  >
                    Duplicate
                  </button>
                  {agent.status !== 'Published' && agent.status !== 'Archived' ? (
                    <button
                      type="button"
                      onClick={() => onPublishRequest(agent)}
                      className="font-semibold text-success hover:underline"
                    >
                      Publish
                    </button>
                  ) : null}
                  {agent.status !== 'Archived' ? (
                    <button
                      type="button"
                      onClick={() => onArchiveRequest(agent)}
                      className="font-semibold text-navy-muted hover:text-navy"
                    >
                      Archive
                    </button>
                  ) : null}
                  {agent.status === 'Draft' ? (
                    <button
                      type="button"
                      onClick={() => onDeleteRequest(agent)}
                      className="font-semibold text-coral-deep hover:underline"
                    >
                      Delete
                    </button>
                  ) : null}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
