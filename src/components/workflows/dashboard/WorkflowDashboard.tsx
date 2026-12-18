import { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookTemplate,
  CheckCircle2,
  Clock,
  FileEdit,
  LayoutGrid,
  PauseCircle,
  Plus,
  Rocket,
  ShieldCheck,
  Table2,
  Workflow as WorkflowIcon,
  XCircle,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { calculateWorkflowKPIs } from '@/services/mockWorkflow.service';
import { useAuthStore } from '@/stores/auth.store';
import { useWorkflowExecutionStore } from '@/stores/workflowExecution.store';
import { useWorkflowsStore } from '@/stores/workflows.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { Workflow } from '@/types/workflow.types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { WorkflowCard } from './WorkflowCard';
import { WorkflowFilters, type WorkflowFilterValues } from './WorkflowFilters';
import { WorkflowTable } from './WorkflowTable';

const DEFAULT_FILTERS: WorkflowFilterValues = {
  search: '',
  category: 'All',
  status: 'All',
  sortBy: 'modified',
};

export function WorkflowDashboard(): JSX.Element {
  const navigate = useNavigate();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);

  const allWorkflows = useWorkflowsStore((s) => s.workflows);
  const duplicateWorkflow = useWorkflowsStore((s) => s.duplicateWorkflow);
  const publishWorkflow = useWorkflowsStore((s) => s.publishWorkflow);
  const pauseWorkflow = useWorkflowsStore((s) => s.pauseWorkflow);
  const archiveWorkflow = useWorkflowsStore((s) => s.archiveWorkflow);
  const deleteDraftWorkflow = useWorkflowsStore((s) => s.deleteDraftWorkflow);

  const allExecutions = useWorkflowExecutionStore((s) => s.executions);
  const startWorkflowTestRun = useWorkflowExecutionStore((s) => s.startWorkflowTestRun);

  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [filters, setFilters] = useState<WorkflowFilterValues>(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmDestructive, setConfirmDestructive] = useState<{
    mode: 'archive' | 'delete';
    workflow: Workflow;
  } | null>(null);

  const wsWorkflows = useMemo(
    () => allWorkflows.filter((w) => w.workspaceId === activeWorkspace.id),
    [allWorkflows, activeWorkspace.id],
  );
  const wsExecutions = useMemo(
    () => allExecutions.filter((e) => e.workspaceId === activeWorkspace.id),
    [allExecutions, activeWorkspace.id],
  );

  const kpis = useMemo(
    () => calculateWorkflowKPIs(wsWorkflows, wsExecutions),
    [wsWorkflows, wsExecutions],
  );

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const list = wsWorkflows.filter((w) => {
      if (filters.category !== 'All' && w.category !== filters.category) return false;
      if (filters.status !== 'All' && w.status !== filters.status) return false;
      if (!q) return true;
      return (
        w.id.toLowerCase().includes(q) ||
        w.name.toLowerCase().includes(q) ||
        w.description.toLowerCase().includes(q) ||
        (w.associatedVoiceAgentName?.toLowerCase().includes(q) ?? false)
      );
    });
    return [...list].sort((a, b) => {
      if (filters.sortBy === 'executions')
        return b.simulatedExecutionCount - a.simulatedExecutionCount;
      if (filters.sortBy === 'name') return a.name.localeCompare(b.name);
      return b.lastModified.localeCompare(a.lastModified);
    });
  }, [wsWorkflows, filters]);

  const pageSize = 6;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleTestRun = (wf: Workflow) => {
    const run = startWorkflowTestRun({
      workflow: wf,
      triggerPayloadJson: wf.trigger.samplePayloadJson,
      isolatedTestRun: true,
    });
    navigate(`/app/workflows/executions/${run.id}`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Automation Studio`}
        title="Workflow Builder & Automation Studio"
        description="Visually orchestrate Voice AI conversations, conditional branching, FleetVoice business tools, notifications, and mandatory human approvals."
        badgeLabel="Simulation Mode"
        badgeTone="coral"
        actions={
          <>
            <Link
              to="/app/workflows/templates"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <BookTemplate className="h-3.5 w-3.5" aria-hidden="true" />
              Browse Templates
            </Link>
            <Link
              to="/app/workflows/executions"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
              Executions ({wsExecutions.length})
            </Link>
            <Link
              to="/app/workflows/analytics"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              Analytics
            </Link>
            <Link
              to="/app/workflows/create"
              className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Create Workflow
            </Link>
          </>
        }
      />

      {notice ? (
        <div
          role={notice.ok ? 'status' : 'alert'}
          className={`rounded-2xl border px-4 py-3 text-xs font-semibold ${
            notice.ok
              ? 'border-success/25 bg-success-soft text-success'
              : 'border-coral-deep/35 bg-coral-soft/60 text-coral-ink'
          }`}
        >
          {notice.text}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3 lg:grid-cols-9">
        <div className="fv-card p-3.5">
          <span className="inline-flex items-center gap-1 font-bold uppercase text-navy-muted">
            <WorkflowIcon className="h-3.5 w-3.5" aria-hidden="true" /> Total
          </span>
          <strong className="mt-1 block font-display text-xl font-semibold text-navy">
            {kpis.totalWorkflows}
          </strong>
        </div>
        <div className="fv-card p-3.5">
          <span className="inline-flex items-center gap-1 font-bold uppercase text-success">
            <Rocket className="h-3.5 w-3.5" aria-hidden="true" /> Published
          </span>
          <strong className="mt-1 block font-display text-xl font-semibold text-navy">
            {kpis.publishedWorkflows}
          </strong>
        </div>
        <div className="fv-card p-3.5">
          <span className="inline-flex items-center gap-1 font-bold uppercase text-navy-muted">
            <FileEdit className="h-3.5 w-3.5" aria-hidden="true" /> Drafts
          </span>
          <strong className="mt-1 block font-display text-xl font-semibold text-navy">
            {kpis.draftWorkflows}
          </strong>
        </div>
        <div className="fv-card p-3.5">
          <span className="inline-flex items-center gap-1 font-bold uppercase text-navy-muted">
            <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" /> Paused
          </span>
          <strong className="mt-1 block font-display text-xl font-semibold text-navy">
            {kpis.pausedWorkflows}
          </strong>
        </div>
        <div className="fv-card p-3.5">
          <span className="inline-flex items-center gap-1 font-bold uppercase text-navy-muted">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" /> Running
          </span>
          <strong className="mt-1 block font-display text-xl font-semibold text-navy">
            {kpis.runningExecutions}
          </strong>
        </div>
        <div className="fv-card p-3.5">
          <span className="inline-flex items-center gap-1 font-bold uppercase text-success">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Succeeded
          </span>
          <strong className="mt-1 block font-display text-xl font-semibold text-navy">
            {kpis.successfulExecutions}
          </strong>
        </div>
        <div className="fv-card p-3.5">
          <span className="inline-flex items-center gap-1 font-bold uppercase text-coral-ink">
            <XCircle className="h-3.5 w-3.5" aria-hidden="true" /> Failed
          </span>
          <strong className="mt-1 block font-display text-xl font-semibold text-coral-ink">
            {kpis.failedExecutions}
          </strong>
        </div>
        <div className="fv-card p-3.5">
          <span className="inline-flex items-center gap-1 font-bold uppercase text-coral-ink">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Await Appr
          </span>
          <strong className="mt-1 block font-display text-xl font-semibold text-coral-ink">
            {kpis.awaitingApprovalExecutions}
          </strong>
        </div>
        <div className="fv-card p-3.5">
          <span className="inline-flex items-center gap-1 font-bold uppercase text-navy-muted">
            Success Rate
          </span>
          <strong className="mt-1 block font-display text-xl font-semibold text-navy">
            {kpis.successRatePct}%
          </strong>
        </div>
      </div>

      <WorkflowFilters
        filters={filters}
        onChange={(patch) => {
          setPage(1);
          setFilters((prev) => ({ ...prev, ...patch }));
        }}
        onReset={() => {
          setPage(1);
          setFilters(DEFAULT_FILTERS);
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-navy-muted">
          Showing {paged.length} of {filtered.length} workspace workflows (Simulated)
        </span>
        <div className="inline-flex rounded-xl border border-navy/15 bg-surface p-1">
          <button
            type="button"
            aria-pressed={viewMode === 'grid'}
            onClick={() => setViewMode('grid')}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 font-semibold ${
              viewMode === 'grid' ? 'bg-navy text-frost' : 'text-navy-muted'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            Grid
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'table'}
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 font-semibold ${
              viewMode === 'table' ? 'bg-navy text-frost' : 'text-navy-muted'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
            Table
          </button>
        </div>
      </div>

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {paged.map((wf) => (
            <WorkflowCard
              key={wf.id}
              workflow={wf}
              onDuplicate={(id) => {
                const copy = duplicateWorkflow(id, actorName);
                if (copy) setNotice({ ok: true, text: `Duplicated into draft ${copy.id}.` });
              }}
              onTestRun={handleTestRun}
              onPublish={(id) => {
                const res = publishWorkflow(id, actorName);
                setNotice({
                  ok: res.ok,
                  text: res.ok
                    ? `Published immutable snapshot for ${id} (Simulated).`
                    : (res.error ?? 'Publish blocked by validation.'),
                });
              }}
              onPause={(id) => {
                pauseWorkflow(id);
                setNotice({ ok: true, text: `Paused simulated workflow ${id}.` });
              }}
              onArchive={(item) => setConfirmDestructive({ mode: 'archive', workflow: item })}
              onDeleteDraft={(item) => setConfirmDestructive({ mode: 'delete', workflow: item })}
            />
          ))}
        </div>
      ) : (
        <WorkflowTable
          workflows={paged}
          onDuplicate={(id) => {
            const copy = duplicateWorkflow(id, actorName);
            if (copy) setNotice({ ok: true, text: `Duplicated into draft ${copy.id}.` });
          }}
          onTestRun={handleTestRun}
          onArchive={(item) => setConfirmDestructive({ mode: 'archive', workflow: item })}
          onDeleteDraft={(item) => setConfirmDestructive({ mode: 'delete', workflow: item })}
        />
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-end gap-2 text-xs">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-lg border border-navy/15 bg-surface px-3 py-1 font-semibold text-navy disabled:opacity-45"
          >
            Prev
          </button>
          <span className="font-mono text-navy-muted">
            Page {safePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-lg border border-navy/15 bg-surface px-3 py-1 font-semibold text-navy disabled:opacity-45"
          >
            Next
          </button>
        </div>
      ) : null}

      <Dialog
        open={Boolean(confirmDestructive)}
        onOpenChange={(open) => !open && setConfirmDestructive(null)}
      >
        <DialogContent>
          <DialogTitle>
            {confirmDestructive?.mode === 'delete' ? 'Delete Draft Workflow?' : 'Archive Workflow?'}
          </DialogTitle>
          <DialogDescription>
            {confirmDestructive
              ? `${confirmDestructive.workflow.name} (${confirmDestructive.workflow.id}) will be ${
                  confirmDestructive.mode === 'delete'
                    ? 'permanently removed from drafts'
                    : 'archived cleanly while preserving historical executions'
                }.`
              : ''}
          </DialogDescription>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmDestructive(null)}
              className="rounded-xl border border-navy/15 px-3 py-1.5 text-xs font-semibold text-navy"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (!confirmDestructive) return;
                if (confirmDestructive.mode === 'delete') {
                  const res = deleteDraftWorkflow(confirmDestructive.workflow.id);
                  setNotice({
                    ok: res.ok,
                    text: res.ok
                      ? `Deleted draft ${confirmDestructive.workflow.id}.`
                      : (res.error ?? 'Could not delete workflow.'),
                  });
                } else {
                  archiveWorkflow(confirmDestructive.workflow.id);
                  setNotice({
                    ok: true,
                    text: `Archived ${confirmDestructive.workflow.id}.`,
                  });
                }
                setConfirmDestructive(null);
              }}
              className="rounded-xl bg-coral-deep px-3 py-1.5 text-xs font-semibold text-frost"
            >
              Confirm {confirmDestructive?.mode === 'delete' ? 'Delete' : 'Archive'}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
