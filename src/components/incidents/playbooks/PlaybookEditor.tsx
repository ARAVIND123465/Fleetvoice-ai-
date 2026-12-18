import { useState } from 'react';
import { Lock, Save } from 'lucide-react';
import type { IncidentPlaybook } from '@/types/playbook.types';

interface PlaybookEditorProps {
  playbook: IncidentPlaybook;
  onCancel: () => void;
  onSave: (
    playbookId: string,
    patch: {
      name: string;
      description: string;
      recommendedActions: string[];
      escalationConditions: string[];
    },
  ) => void;
}

export function PlaybookEditor({ playbook, onCancel, onSave }: PlaybookEditorProps): JSX.Element {
  const [name, setName] = useState(playbook.name);
  const [description, setDescription] = useState(playbook.description);
  const [actionsText, setActionsText] = useState(playbook.recommendedActions.join('\n'));
  const [escalationText, setEscalationText] = useState(playbook.escalationConditions.join('\n'));

  const inputClass =
    'mt-1 w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-xs text-navy outline-none focus-visible:border-coral';

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim().length < 3) return;
        onSave(playbook.id, {
          name,
          description,
          recommendedActions: actionsText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          escalationConditions: escalationText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
        });
      }}
      className="fv-card space-y-4 p-5 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-lg font-semibold text-navy">
          Edit Simulated Playbook · {playbook.name}
        </h3>
        <span className="font-mono text-navy-muted">{playbook.id}</span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="font-semibold text-navy sm:col-span-2">
          Playbook Name *
          <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
        </label>

        <label className="font-semibold text-navy sm:col-span-2">
          Operational Description
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={inputClass}
          />
        </label>

        <label className="font-semibold text-navy">
          Recommended Actions (one per line)
          <textarea
            rows={4}
            value={actionsText}
            onChange={(e) => setActionsText(e.target.value)}
            className={inputClass}
          />
        </label>

        <label className="font-semibold text-navy">
          Escalation Triggers (one per line)
          <textarea
            rows={4}
            value={escalationText}
            onChange={(e) => setEscalationText(e.target.value)}
            className={inputClass}
          />
        </label>
      </div>

      <div className="rounded-2xl border border-coral-deep/30 bg-coral-soft/45 p-3.5 text-coral-ink">
        <strong className="inline-flex items-center gap-1.5">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          Immutable Safety &amp; Authorization Guardrails (Cannot Be Disabled)
        </strong>
        <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
          {playbook.mandatorySafetyLocks.map((l) => (
            <li key={l}>{l}</li>
          ))}
          {playbook.approvalRequirements.map((a) => (
            <li key={a}>Approval policy: {a}</li>
          ))}
        </ul>
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-navy/15 bg-surface px-4 py-2 font-semibold text-navy"
        >
          Cancel
        </button>
        <button type="submit" className="btn-primary gap-1.5 text-xs">
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          Save Playbook Configuration
        </button>
      </div>
    </form>
  );
}
