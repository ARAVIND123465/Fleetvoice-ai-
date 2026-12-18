import { Copy, Edit3, Lock, Workflow } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { IncidentPlaybook } from '@/types/playbook.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface PlaybookCardProps {
  playbook: IncidentPlaybook;
  onDuplicate: (playbookId: string) => void;
  onEdit: (playbook: IncidentPlaybook) => void;
}

export function PlaybookCard({ playbook, onDuplicate, onEdit }: PlaybookCardProps): JSX.Element {
  return (
    <article className="fv-card flex flex-col justify-between gap-4 p-5 text-xs">
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <StatusBadge tone="powder">{playbook.applicableCategory}</StatusBadge>
          <span className="font-mono text-[10px] font-bold text-navy-muted">
            {playbook.isTemplate ? 'Template' : 'Workspace Playbook'} · {playbook.updatedAt}
          </span>
        </div>

        <h3 className="font-display text-lg font-semibold text-navy">{playbook.name}</h3>
        <p className="leading-relaxed text-navy-muted">{playbook.description}</p>

        <div className="rounded-xl border border-navy/10 bg-frost/65 p-3">
          <strong className="block text-[11px] uppercase text-navy-muted">Recommended Steps</strong>
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-navy">
            {playbook.recommendedActions.map((act) => (
              <li key={act}>{act}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-coral-deep/25 bg-coral-soft/40 p-3 text-coral-ink">
          <strong className="inline-flex items-center gap-1 text-[11px]">
            <Lock className="h-3 w-3" aria-hidden="true" />
            Mandatory Safety Locks (Locked)
          </strong>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {playbook.mandatorySafetyLocks.map((lock) => (
              <li key={lock}>{lock}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-t border-navy/10 pt-3">
        <button
          type="button"
          onClick={() => onEdit(playbook)}
          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-navy px-3 font-semibold text-frost hover:bg-navy-mid"
        >
          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
          Configure
        </button>
        <button
          type="button"
          onClick={() => onDuplicate(playbook.id)}
          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-navy/15 bg-frost px-3 font-semibold text-navy hover:bg-powder-soft"
        >
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          Duplicate
        </button>
        <Link
          to="/app/workflows/templates"
          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-navy/15 bg-surface px-3 font-semibold text-navy hover:bg-powder-soft"
        >
          <Workflow className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />
          Automation Templates
        </Link>
      </div>
    </article>
  );
}
