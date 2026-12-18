import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowUpDown,
  CheckCircle2,
  Download,
  Eye,
  FlaskConical,
  Play,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useWorkflowHistory } from '@/hooks/useWorkflowHistory';
import { exportExecutionsToCsv } from '@/services/mockWorkflow.service';
import { useWorkflowExecutionStore } from '@/stores/workflowExecution.store';
import { useWorkflowsStore } from '@/stores/workflows.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { ExecutionStatus } from '@/types/workflowExecution.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';

const STATUS_FILTERS: ReadonlyArray<'All' | ExecutionStatus> = [
  'All',
  'Completed',
  'Awaiting approval',
  'Running',
  'Queued',
  'Waiting',
  'Failed',
  'Cancelled',
];

const PAGE_SIZE = 6;

export default function WorkflowExecutionsPage(): JSX.Element {
  const { workflowId } = useParams<{ workflowId?: string }>();
  const navigate = useNavigate();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allWorkflows = useWorkflowsStore((s) => s.workflows);
  const startWorkflowTestRun = useWorkflowExecutionStore((s) => s.startWorkflowTestRun);
  const scopedExecutions = useWorkflowHistory(workflowId);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ExecutionStatus>('All');
  const [modeFilter, setModeFilter] = useState<'All' | 'isolated' | 'standard'>('All');
  const [sortBy, setSortBy] = useState<'startTime' | 'durationMs' | 'status'>('startTime');
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);

  const targetWorkflow = workflowId
    ? allWorkflows.find((w) => w.id === workflowId && w.workspaceId === activeWorkspace.id)
    : undefined;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = scopedExecutions.filter((ex) => {
      if (statusFilter !== 'All' && ex.status !== statusFilter) return false;
      if (modeFilter === 'isolated' && !ex.isolatedTestRun) return false;
      if (modeFilter === 'standard' && ex.isolatedTestRun) return false;
      if (!q) return true;
      return (
        ex.id.toLowerCase().includes(q) ||
        ex.workflowName.toLowerCase().includes(q) ||
        ex.triggerType.toLowerCase().includes(q) ||
        (ex.linkedShipmentId?.toLowerCase().includes(q) ?? false) ||
        (ex.linkedIncidentId?.toLowerCase().includes(q) ?? false)
      );
    });

    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'durationMs') cmp = a.durationMs - b.durationMs;
      else if (sortBy === 'status') cmp = a.status.localeCompare(b.status);
      else cmp = a.startTime.localeCompare(b.startTime);
      return sortAsc ? cmp : -cmp;
    });
  }, [scopedExecutions, search, statusFilter, modeFilter, sortBy, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const completedCount = scopedExecutions.filter((e) => e.status === 'Completed').length;
  const approvalCount = scopedExecutions.filter((e) => e.status === 'Awaiting approval').length;
  const failedCount = scopedExecutions.filter((e) => e.status === 'Failed').length;

  const handleExportCsv = () => {
    const csv = exportExecutionsToCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${workflowId ? workflowId : activeWorkspace.id}-simulated-executions.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleReplay = (wfId: string, triggerPayloadJson: string) => {
    const wf = allWorkflows.find((w) => w.id === wfId && w.workspaceId === activeWorkspace.id);
    if (!wf) return;
    const created = startWorkflowTestRun({
      workflow: wf,
      triggerPayloadJson,
      isolatedTestRun: true,
    });
    navigate(`/app/workflows/executions/${created.id}`);
  };

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={
          targetWorkflow
            ? `${targetWorkflow.id} · Simulated Execution Audit`
            : `${activeWorkspace.organizationName} · Automation Run History`
        }
        title={
          targetWorkflow ? `Executions — ${targetWorkflow.name}` : 'Workflow Execution History'
        }
        description="Inspect simulated runs, approval pauses, node timings, and isolated test replays. Demonstration data only."
        badgeLabel="Simulated Logs"
        badgeTone="powder"
        actions={
          <>
            <Link
              to={targetWorkflow ? `/app/workflows/${targetWorkflow.id}` : '/app/workflows'}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              {targetWorkflow ? 'Workflow Overview' : 'All Workflows'}
            </Link>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
        <div className="fv-card p-4">
          <span className="inline-flex items-center gap-1.5 font-bold uppercase text-navy-muted">
            <Activity className="h-3.5 w-3.5 text-navy" aria-hidden="true" /> Total Logged Runs
          </span>
          <strong className="mt-1.5 block font-display text-2xl font-semibold text-navy">
            {scopedExecutions.length}
          </strong>
          <span className="text-[11px] text-navy-muted">Workspace simulated runs</span>
        </div>
        <div className="fv-card p-4">
          <span className="inline-flex items-center gap-1.5 font-bold uppercase text-success">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Completed Runs
          </span>
          <strong className="mt-1.5 block font-display text-2xl font-semibold text-navy">
            {completedCount}
          </strong>
          <span className="text-[11px] text-navy-muted">Reached terminal End node</span>
        </div>
        <div className="fv-card p-4">
          <span className="inline-flex items-center gap-1.5 font-bold uppercase text-coral-deep">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" /> Awaiting Approval
          </span>
          <strong className="mt-1.5 block font-display text-2xl font-semibold text-navy">
            {approvalCount}
          </strong>
          <span className="text-[11px] text-navy-muted">Paused at Approval Gate</span>
        </div>
        <div className="fv-card p-4">
          <span className="inline-flex items-center gap-1.5 font-bold uppercase text-coral-deep">
            <XCircle className="h-3.5 w-3.5" aria-hidden="true" /> Failed Runs
          </span>
          <strong className="mt-1.5 block font-display text-2xl font-semibold text-navy">
            {failedCount}
          </strong>
          <span className="text-[11px] text-navy-muted">Bounded retries exhausted</span>
        </div>
      </div>

      <section className="fv-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <input
          type="search"
          aria-label="Search workflow executions"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search EXE ID, workflow, shipment, incident..."
          className="rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-xs text-navy"
        />

        <select
          aria-label="Filter executions by status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as 'All' | ExecutionStatus);
            setPage(1);
          }}
          className="rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-xs font-semibold text-navy"
        >
          {STATUS_FILTERS.map((st) => (
            <option key={st} value={st}>
              Status: {st}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by test mode"
          value={modeFilter}
          onChange={(e) => {
            setModeFilter(e.target.value as 'All' | 'isolated' | 'standard');
            setPage(1);
          }}
          className="rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-xs font-semibold text-navy"
        >
          <option value="All">Mode: All Runs</option>
          <option value="isolated">Isolated Test Runs</option>
          <option value="standard">Production Preview Runs</option>
        </select>

        <div className="flex items-center gap-2">
          <select
            aria-label="Sort workflow executions"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'startTime' | 'durationMs' | 'status')}
            className="flex-1 rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-xs font-semibold text-navy"
          >
            <option value="startTime">Sort: Start Time</option>
            <option value="durationMs">Sort: Duration</option>
            <option value="status">Sort: Status</option>
          </select>
          <button
            type="button"
            aria-label="Toggle sort order"
            onClick={() => setSortAsc((p) => !p)}
            className="rounded-xl border border-navy/15 bg-frost/60 p-2 text-navy hover:bg-powder-soft"
          >
            <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching simulated executions"
          description="Adjust your filters or run a Test Simulation from the Visual Workflow Editor."
        />
      ) : (
        <div className="fv-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-navy/10 bg-frost/70 text-[11px] uppercase tracking-wider text-navy-muted">
                  <th className="px-4 py-3 font-semibold">Execution</th>
                  <th className="px-4 py-3 font-semibold">Workflow</th>
                  <th className="px-4 py-3 font-semibold">Trigger</th>
                  <th className="px-4 py-3 font-semibold">Duration</th>
                  <th className="px-4 py-3 font-semibold">Nodes</th>
                  <th className="px-4 py-3 font-semibold">Approval</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {paginated.map((ex) => (
                  <tr key={ex.id} className="hover:bg-frost/50">
                    <td className="px-4 py-3">
                      <Link
                        to={`/app/workflows/executions/${ex.id}`}
                        className="font-mono font-bold text-navy hover:text-coral-deep"
                      >
                        {ex.id}
                      </Link>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-navy-muted">
                        <span>{ex.startTime}</span>
                        {ex.isolatedTestRun ? (
                          <span className="inline-flex items-center gap-0.5 rounded bg-powder-soft px-1.5 py-0.5 font-semibold text-navy">
                            <FlaskConical className="h-2.5 w-2.5" aria-hidden="true" />
                            Test
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/app/workflows/${ex.workflowId}`}
                        className="font-semibold text-navy hover:text-coral-deep"
                      >
                        {ex.workflowName}
                      </Link>
                      <p className="font-mono text-[10px] text-navy-muted">
                        {ex.workflowId} · v{ex.workflowVersion}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-navy-muted">{ex.triggerType}</td>
                    <td className="px-4 py-3 font-mono text-navy">{ex.durationMs}ms</td>
                    <td className="px-4 py-3 font-mono text-navy">
                      {ex.executedNodeCount}
                      {ex.failedNodeCount > 0 ? (
                        <span className="ml-1 text-coral-deep">({ex.failedNodeCount} fail)</span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        tone={
                          ex.approvalStatus === 'Approved'
                            ? 'success'
                            : ex.approvalStatus === 'Pending' || ex.approvalStatus === 'Rejected'
                              ? 'coral'
                              : 'powder'
                        }
                      >
                        {ex.approvalStatus}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        tone={
                          ex.status === 'Completed'
                            ? 'success'
                            : ex.status === 'Failed' || ex.status === 'Awaiting approval'
                              ? 'coral'
                              : 'powder'
                        }
                      >
                        {ex.status}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={`/app/workflows/executions/${ex.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
                        >
                          <Eye className="h-3 w-3" aria-hidden="true" />
                          Inspect
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleReplay(ex.workflowId, ex.triggerPayloadJson)}
                          className="inline-flex items-center gap-1 rounded-lg bg-navy px-2.5 py-1 text-[11px] font-semibold text-frost hover:bg-navy-mid"
                        >
                          <Play className="h-3 w-3" aria-hidden="true" />
                          Replay
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 ? (
            <div className="flex items-center justify-between border-t border-navy/10 px-4 py-3 text-xs">
              <span className="text-navy-muted">
                Page {safePage} of {totalPages} ({filtered.length} records)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-navy/15 px-3 py-1 font-semibold text-navy disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-navy/15 px-3 py-1 font-semibold text-navy disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </PageContainer>
  );
}
