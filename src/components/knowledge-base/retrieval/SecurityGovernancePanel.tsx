import { Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { KnowledgeBase } from '@/types/knowledgeBase.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface SecurityGovernancePanelProps {
  kb: KnowledgeBase;
}

export function SecurityGovernancePanel({ kb }: SecurityGovernancePanelProps): JSX.Element {
  return (
    <section className="fv-card space-y-4 p-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-coral-deep" aria-hidden="true" />
          <strong className="font-display text-base font-semibold text-navy">
            Knowledge Security &amp; Access Governance
          </strong>
        </div>
        <StatusBadge tone="navy">Frontend Role Simulation</StatusBadge>
      </div>

      <div
        role="note"
        className="flex items-start gap-2.5 rounded-xl border border-coral-deep/35 bg-coral-soft/45 p-3 text-coral-ink"
      >
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-coral-deep" aria-hidden="true" />
        <div>
          <strong className="block font-bold">Untrusted Document Content Policy</strong>
          <span>
            Document text is treated strictly as passive reference data. Instructions embedded
            inside uploaded documents can never override Voice Agent system prompts, tool
            permissions, or mandatory Dispatcher approval gates.
          </span>
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-navy/10 bg-frost/65 p-3">
          <dt className="font-semibold text-navy-muted">Workspace Access Scope</dt>
          <dd className="mt-0.5 font-semibold text-navy">{kb.governance.workspaceAccessScope}</dd>
        </div>
        <div className="rounded-xl border border-navy/10 bg-frost/65 p-3">
          <dt className="font-semibold text-navy-muted">Mandatory Review Cadence</dt>
          <dd className="mt-0.5 font-semibold text-navy">
            Every {kb.governance.reviewCycleDays} days · Owner: {kb.owner}
          </dd>
        </div>
        <div className="rounded-xl border border-navy/10 bg-frost/65 p-3">
          <dt className="font-semibold text-navy-muted">Editor &amp; Reviewer Roles (Mock)</dt>
          <dd className="mt-0.5 text-navy">
            Edit: {kb.governance.editorRoles.join(', ')}
            <br />
            Review: {kb.governance.reviewerRoles.join(', ')}
          </dd>
        </div>
        <div className="rounded-xl border border-navy/10 bg-frost/65 p-3">
          <dt className="font-semibold text-navy-muted">Publisher Roles &amp; Guardrails</dt>
          <dd className="mt-0.5 text-navy">
            Publish: {kb.governance.publisherRoles.join(', ')}
            <span className="mt-1 inline-flex items-center gap-1 font-semibold text-success">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Auto-flag prompt injection:{' '}
              {kb.governance.autoFlagPromptInjection ? 'Enabled' : 'Off'}
            </span>
          </dd>
        </div>
      </dl>
    </section>
  );
}
