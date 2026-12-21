import { Bot, CheckCircle2, Clock, ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { AgentOperationalMetadata } from '../types/voice.types';

interface AgentOperationalPanelProps {
  agent: AgentOperationalMetadata | null;
}

export function AgentOperationalPanel({ agent }: AgentOperationalPanelProps): JSX.Element | null {
  if (!agent) return null;

  return (
    <div
      aria-label="Sanitized LangGraph agent workflow status"
      className="space-y-2.5 rounded-2xl border border-powder/25 bg-navy-mid/70 p-3.5 text-xs text-frost"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-powder">
          <Bot className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
          <span>LangGraph Agent Status</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
          <span className="rounded bg-surface/10 px-2 py-0.5 text-frost">
            Intent: <strong>{agent.intent}</strong>
          </span>
          <span className="rounded bg-powder/15 px-2 py-0.5 text-powder">
            Workflow: <strong>{agent.workflow}</strong>
          </span>
          <span
            className={cn(
              'rounded px-2 py-0.5 font-bold',
              agent.safety_status === 'blocked'
                ? 'bg-coral/25 text-coral'
                : 'bg-surface/10 text-frost',
            )}
          >
            {agent.workflow_status}
          </span>
        </div>
      </div>

      {agent.missing_information.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-powder">
          <Clock className="h-3.5 w-3.5 shrink-0 text-coral" aria-hidden="true" />
          <span>Missing info:</span>
          {agent.missing_information.map((field) => (
            <span
              key={field}
              className="rounded-md border border-coral/35 bg-coral/10 px-1.5 py-0.5 font-mono text-[10px] text-frost"
            >
              {field}
            </span>
          ))}
        </div>
      ) : null}

      {agent.sanitized_proposed_actions.length > 0 ? (
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-powder">
              Proposed Actions (Planning Only — Zero Execution)
            </span>
            {agent.approval_required ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-coral/40 bg-coral/15 px-2 py-0.5 font-mono text-[10px] font-bold text-coral">
                <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                Approval Required ({agent.approval_status})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-frost/20 bg-surface/10 px-2 py-0.5 font-mono text-[10px] text-powder">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                {agent.approval_status}
              </span>
            )}
          </div>

          <ul className="space-y-1">
            {agent.sanitized_proposed_actions.map((act) => (
              <li
                key={act.action_id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-frost/10 bg-surface/5 px-2.5 py-1.5 text-[11px]"
              >
                <div>
                  <span className="font-mono font-bold text-frost">{act.action_type}</span>
                  <span className="ml-2 text-powder/85">{act.description}</span>
                </div>
                <span className="rounded bg-navy px-1.5 py-0.5 font-mono text-[10px] text-coral">
                  {act.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
