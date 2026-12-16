import { useState } from 'react';
import { Check, Copy, Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import type { AgentInstructions } from '@/types/voiceAgent.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { cn } from '@/lib/utils';

interface InstructionsEditorProps {
  instructions: AgentInstructions;
  hasUnsavedDraft: boolean;
  onChange: (patch: Partial<AgentInstructions>) => void;
  onResetToTemplate: () => void;
}

export function InstructionsEditor({
  instructions,
  hasUnsavedDraft,
  onChange,
  onResetToTemplate,
}: InstructionsEditorProps): JSX.Element {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const charCount = instructions.systemInstructions.length;
  const tooShort = instructions.systemInstructions.trim().length < 30;

  const handleCopy = (): void => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(instructions.systemInstructions).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="inst-role"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Agent Role
          </label>
          <input
            id="inst-role"
            type="text"
            value={instructions.role}
            onChange={(e) => onChange({ role: e.target.value })}
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost/80 px-3 text-xs text-navy"
          />
        </div>

        <div>
          <label
            htmlFor="inst-objective"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Primary Objective
          </label>
          <input
            id="inst-objective"
            type="text"
            value={instructions.primaryObjective}
            onChange={(e) => onChange({ primaryObjective: e.target.value })}
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost/80 px-3 text-xs text-navy"
          />
        </div>

        <div>
          <label
            htmlFor="inst-context"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Business Context
          </label>
          <input
            id="inst-context"
            type="text"
            value={instructions.businessContext}
            onChange={(e) => onChange({ businessContext: e.target.value })}
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost/80 px-3 text-xs text-navy"
          />
        </div>

        <div>
          <label
            htmlFor="inst-collect"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Information to Collect
          </label>
          <input
            id="inst-collect"
            type="text"
            value={instructions.infoToCollect}
            onChange={(e) => onChange({ infoToCollect: e.target.value })}
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost/80 px-3 text-xs text-navy"
          />
        </div>

        <div>
          <label
            htmlFor="inst-opening"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Conversation Opening
          </label>
          <input
            id="inst-opening"
            type="text"
            value={instructions.conversationOpening}
            onChange={(e) => onChange({ conversationOpening: e.target.value })}
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost/80 px-3 text-xs text-navy"
          />
        </div>

        <div>
          <label
            htmlFor="inst-closing"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Conversation Closing
          </label>
          <input
            id="inst-closing"
            type="text"
            value={instructions.conversationClosing}
            onChange={(e) => onChange({ conversationClosing: e.target.value })}
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost/80 px-3 text-xs text-navy"
          />
        </div>

        <div>
          <label
            htmlFor="inst-workflow"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Conversation Workflow
          </label>
          <textarea
            id="inst-workflow"
            rows={2}
            value={instructions.workflowSteps}
            onChange={(e) => onChange({ workflowSteps: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-navy/15 bg-frost/80 p-2.5 text-xs text-navy"
          />
        </div>

        <div>
          <label
            htmlFor="inst-escalation"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Escalation Conditions
          </label>
          <textarea
            id="inst-escalation"
            rows={2}
            value={instructions.escalationConditions}
            onChange={(e) => onChange({ escalationConditions: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-navy/15 bg-frost/80 p-2.5 text-xs text-navy"
          />
        </div>

        <div>
          <label
            htmlFor="inst-allowed"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Allowed Actions
          </label>
          <textarea
            id="inst-allowed"
            rows={2}
            value={instructions.allowedActions}
            onChange={(e) => onChange({ allowedActions: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-navy/15 bg-frost/80 p-2.5 text-xs text-navy"
          />
        </div>

        <div>
          <label
            htmlFor="inst-prohibited"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Prohibited Actions
          </label>
          <textarea
            id="inst-prohibited"
            rows={2}
            value={instructions.prohibitedActions}
            onChange={(e) => onChange({ prohibitedActions: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-navy/15 bg-frost/80 p-2.5 text-xs text-navy"
          />
        </div>
      </div>

      {/* Large System Instructions Editor */}
      <div className="rounded-2xl border border-navy/15 bg-frost/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="inst-system"
              className="text-xs font-bold uppercase tracking-[0.08em] text-navy"
            >
              System Instructions Configuration
            </label>
            {hasUnsavedDraft ? <StatusBadge tone="coral">Unsaved Changes</StatusBadge> : null}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onResetToTemplate}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2.5 text-[11px] font-semibold text-navy hover:bg-powder-soft"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset to Template
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2.5 text-[11px] font-semibold text-navy hover:bg-powder-soft"
            >
              {copied ? (
                <Check className="h-3 w-3 text-success" aria-hidden="true" />
              ) : (
                <Copy className="h-3 w-3" aria-hidden="true" />
              )}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              aria-label={expanded ? 'Collapse instructions editor' : 'Expand instructions editor'}
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2.5 text-[11px] font-semibold text-navy hover:bg-powder-soft"
            >
              {expanded ? (
                <Minimize2 className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-3 w-3" aria-hidden="true" />
              )}
              {expanded ? 'Compact' : 'Expand'}
            </button>
          </div>
        </div>

        <textarea
          id="inst-system"
          rows={expanded ? 11 : 5}
          value={instructions.systemInstructions}
          onChange={(e) => onChange({ systemInstructions: e.target.value })}
          className={cn(
            'mt-2.5 w-full rounded-xl border bg-surface p-3 font-mono text-xs leading-relaxed text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral',
            tooShort ? 'border-coral' : 'border-navy/15',
          )}
        />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className={tooShort ? 'font-semibold text-coral-deep' : 'text-navy-muted'}>
            {tooShort
              ? 'Minimum 30 characters required for configuration instructions.'
              : 'Configuration data only — not executed by a live LLM.'}
          </span>
          <span className="font-mono font-semibold text-navy">{charCount} chars</span>
        </div>
      </div>
    </div>
  );
}
