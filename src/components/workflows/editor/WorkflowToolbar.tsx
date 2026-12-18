import {
  CheckCircle2,
  Expand,
  History,
  Pause,
  Play,
  Redo2,
  Rocket,
  Save,
  Settings,
  Undo2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Workflow } from '@/types/workflow.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface WorkflowToolbarProps {
  workflow: Workflow;
  draftName: string;
  draftDescription: string;
  dirty: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onChangeMeta: (name: string, description: string) => void;
  onSaveDraft: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onValidate: () => void;
  onTestRun: () => void;
  onPublish: () => void;
  onPause: () => void;
  onToggleFullscreen: () => void;
}

export function WorkflowToolbar({
  workflow,
  draftName,
  draftDescription,
  dirty,
  canUndo,
  canRedo,
  onChangeMeta,
  onSaveDraft,
  onUndo,
  onRedo,
  onValidate,
  onTestRun,
  onPublish,
  onPause,
  onToggleFullscreen,
}: WorkflowToolbarProps): JSX.Element {
  return (
    <header className="fv-card flex flex-wrap items-center justify-between gap-3 p-3.5 text-xs">
      <div className="min-w-[240px] flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            aria-label="Workflow editor title"
            value={draftName}
            onChange={(e) => onChangeMeta(e.target.value, draftDescription)}
            className="min-w-[240px] rounded-lg border border-transparent bg-frost/60 px-2 py-1 font-display text-base font-semibold text-navy focus:border-coral focus:bg-surface focus:outline-none"
          />
          <StatusBadge
            tone={
              workflow.status === 'Published'
                ? 'success'
                : workflow.status === 'Paused'
                  ? 'coral'
                  : 'powder'
            }
          >
            {workflow.status} · v{workflow.currentVersionNumber}
          </StatusBadge>
          {dirty ? <StatusBadge tone="coral">Unsaved Changes</StatusBadge> : null}
        </div>

        <input
          type="text"
          aria-label="Workflow editor description"
          value={draftDescription}
          onChange={(e) => onChangeMeta(draftName, e.target.value)}
          className="w-full max-w-[620px] rounded-lg border border-transparent bg-transparent px-2 py-0.5 text-[11px] text-navy-muted focus:border-navy/15 focus:bg-surface focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={!canUndo}
          onClick={onUndo}
          aria-label="Undo workflow edit"
          className="grid h-8 w-8 place-items-center rounded-lg border border-navy/15 bg-frost text-navy disabled:opacity-40"
        >
          <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={!canRedo}
          onClick={onRedo}
          aria-label="Redo workflow edit"
          className="grid h-8 w-8 place-items-center rounded-lg border border-navy/15 bg-frost text-navy disabled:opacity-40"
        >
          <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onSaveDraft}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-navy/15 bg-frost px-3 font-semibold text-navy hover:bg-powder-soft"
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          Save Draft
        </button>

        <button
          type="button"
          onClick={onValidate}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-navy/15 bg-frost px-3 font-semibold text-navy hover:bg-powder-soft"
        >
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Validate Workflow
        </button>

        <button
          type="button"
          onClick={onTestRun}
          className="inline-flex h-8 items-center gap-1 rounded-lg bg-powder-soft px-3 font-bold text-navy hover:bg-powder"
        >
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          Test Run
        </button>

        <button type="button" onClick={onPublish} className="btn-primary h-8 gap-1 px-3 text-xs">
          <Rocket className="h-3.5 w-3.5" aria-hidden="true" />
          Publish
        </button>

        {workflow.status === 'Published' ? (
          <button
            type="button"
            onClick={onPause}
            aria-label="Pause published workflow"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-coral-deep/30 bg-coral-soft/50 px-2.5 font-semibold text-coral-ink"
          >
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : null}

        <Link
          to={`/app/workflows/${workflow.id}/versions`}
          aria-label="Workflow version history"
          className="grid h-8 w-8 place-items-center rounded-lg border border-navy/15 bg-surface text-navy hover:bg-powder-soft"
        >
          <History className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        <Link
          to={`/app/workflows/${workflow.id}/settings`}
          aria-label="Workflow settings"
          className="grid h-8 w-8 place-items-center rounded-lg border border-navy/15 bg-surface text-navy hover:bg-powder-soft"
        >
          <Settings className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label="Toggle fullscreen editor"
          className="grid h-8 w-8 place-items-center rounded-lg border border-navy/15 bg-surface text-navy hover:bg-powder-soft"
        >
          <Expand className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
