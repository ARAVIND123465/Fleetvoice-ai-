import { Bot } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AuditEvent } from '@/types/audit.types';
import { AuditOutcomeBadge } from './AuditOutcomeBadge';

export function AgentAuditInspector({
  events,
}: {
  events: ReadonlyArray<AuditEvent>;
}): JSX.Element {
  const aiEvents = events.filter(
    (e) => e.actorType === 'Voice agent' || e.eventCategory === 'Voice AI',
  );

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-2xl border border-powder-deep/35 bg-powder-soft/30 p-4 text-navy">
        <strong>AI Transparency Boundary:</strong> Displays structured operational decisions,
        sanitized business tool inputs/outputs, permission gates, and approval outcomes. No private
        model chain-of-thought is exposed, and all tool actions remain simulated.
      </div>

      {aiEvents.map((ev) => (
        <article key={ev.id} className="fv-card space-y-2.5 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-2">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-coral-deep" aria-hidden="true" />
              <strong className="font-display text-sm font-semibold text-navy">
                {ev.actorDisplayName} · {ev.actionType}
              </strong>
            </div>
            <AuditOutcomeBadge outcome={ev.outcome} />
          </div>

          <p className="text-navy-muted">{ev.updatedValueSummary}</p>

          <div className="grid grid-cols-2 gap-2 rounded-xl border border-navy/10 bg-frost/60 p-3 text-[11px] sm:grid-cols-4">
            <div>
              <span className="text-navy-muted">Agent Version</span>
              <strong className="block font-mono text-navy">
                {ev.sanitizedMetadata.agentVersion ?? '2.4.0'}
              </strong>
            </div>
            <div>
              <span className="text-navy-muted">Business Tool</span>
              <strong className="block font-mono text-navy">
                {ev.sanitizedMetadata.toolName ?? 'conversation_manager'}
              </strong>
            </div>
            <div>
              <span className="text-navy-muted">Permission &amp; Approval</span>
              <strong className="block text-navy">
                {ev.sanitizedMetadata.requiredPermission ?? 'voice_agents.test'} ·{' '}
                {ev.sanitizedMetadata.approvalOutcome ?? 'Standard'}
              </strong>
            </div>
            <div>
              <span className="text-navy-muted">Latency (Sim)</span>
              <strong className="block font-mono text-navy">
                {ev.sanitizedMetadata.durationMs ?? '145ms'}
              </strong>
            </div>
          </div>

          <div className="flex flex-wrap justify-between gap-2 pt-1">
            <Link
              to={`/app/audit-logs/${ev.id}`}
              className="font-semibold text-coral-deep hover:underline"
            >
              Inspect Diff &amp; Correlation →
            </Link>
            {ev.relatedConversationId ? (
              <Link
                to={`/app/conversations/${ev.relatedConversationId}`}
                className="font-semibold text-navy hover:underline"
              >
                Conversation {ev.relatedConversationId} →
              </Link>
            ) : null}
          </div>
        </article>
      ))}
    </div>
  );
}
