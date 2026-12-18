import type {
  Workflow,
  WorkflowCategory,
  WorkflowVersion,
  WorkflowVersionDiff,
} from '@/types/workflow.types';
import type { WorkflowExecution } from '@/types/workflowExecution.types';

export interface WorkflowKPIs {
  totalWorkflows: number;
  publishedWorkflows: number;
  draftWorkflows: number;
  pausedWorkflows: number;
  runningExecutions: number;
  successfulExecutions: number;
  failedExecutions: number;
  awaitingApprovalExecutions: number;
  successRatePct: number;
}

export function calculateWorkflowKPIs(
  workflows: ReadonlyArray<Workflow>,
  executions: ReadonlyArray<WorkflowExecution>,
): WorkflowKPIs {
  const nonArchived = workflows.filter((w) => w.status !== 'Archived');
  const publishedWorkflows = nonArchived.filter((w) => w.status === 'Published').length;
  const draftWorkflows = nonArchived.filter((w) => w.status === 'Draft').length;
  const pausedWorkflows = nonArchived.filter((w) => w.status === 'Paused').length;

  const runningExecutions = executions.filter(
    (e) => e.status === 'Running' || e.status === 'Queued' || e.status === 'Waiting',
  ).length;
  const successfulExecutions = executions.filter((e) => e.status === 'Completed').length;
  const failedExecutions = executions.filter((e) => e.status === 'Failed').length;
  const awaitingApprovalExecutions = executions.filter(
    (e) => e.status === 'Awaiting approval',
  ).length;

  const terminalCount = successfulExecutions + failedExecutions;
  const successRatePct =
    terminalCount > 0 ? Math.round((successfulExecutions / terminalCount) * 100) : 100;

  return {
    totalWorkflows: nonArchived.length,
    publishedWorkflows,
    draftWorkflows,
    pausedWorkflows,
    runningExecutions,
    successfulExecutions,
    failedExecutions,
    awaitingApprovalExecutions,
    successRatePct,
  };
}

export function compareWorkflowVersions(
  older: WorkflowVersion,
  newer: WorkflowVersion,
): WorkflowVersionDiff {
  const oldMap = new Map(older.nodes.map((n) => [n.id, n]));
  const newMap = new Map(newer.nodes.map((n) => [n.id, n]));

  const addedNodeIds = newer.nodes.filter((n) => !oldMap.has(n.id)).map((n) => n.id);
  const removedNodeIds = older.nodes.filter((n) => !newMap.has(n.id)).map((n) => n.id);
  const modifiedNodeIds = newer.nodes
    .filter((n) => {
      const prev = oldMap.get(n.id);
      if (!prev) return false;
      return JSON.stringify(prev.data) !== JSON.stringify(n.data);
    })
    .map((n) => n.id);

  const oldEdges = new Set(older.edges.map((e) => `${e.source}->${e.target}`));
  const newEdges = new Set(newer.edges.map((e) => `${e.source}->${e.target}`));
  const addedEdgeCount = newer.edges.filter(
    (e) => !oldEdges.has(`${e.source}->${e.target}`),
  ).length;
  const removedEdgeCount = older.edges.filter(
    (e) => !newEdges.has(`${e.source}->${e.target}`),
  ).length;

  return {
    addedNodeIds,
    removedNodeIds,
    modifiedNodeIds,
    addedEdgeCount,
    removedEdgeCount,
  };
}

export interface WorkflowAnalyticsSummary {
  totalExecutions: number;
  successRatePct: number;
  avgDurationMs: number;
  approvalFrequencyPct: number;
  retryFrequencyPct: number;
  automatedCompletionRatePct: number;
  volumeSeries: Array<{ name: string; success: number; failed: number }>;
  categorySeries: Array<{ category: string; count: number }>;
  topWorkflowSeries: Array<{ name: string; runs: number }>;
  failedNodesSeries: Array<{ node: string; failures: number }>;
}

export function deriveWorkflowAnalytics(params: {
  workflows: ReadonlyArray<Workflow>;
  executions: ReadonlyArray<WorkflowExecution>;
  workflowFilter: string;
  categoryFilter: 'All' | WorkflowCategory;
}): WorkflowAnalyticsSummary {
  const { workflows, executions, workflowFilter, categoryFilter } = params;

  const allowedWorkflowIds = new Set(
    workflows
      .filter((w) => {
        if (workflowFilter !== 'All' && w.id !== workflowFilter) return false;
        if (categoryFilter !== 'All' && w.category !== categoryFilter) return false;
        return true;
      })
      .map((w) => w.id),
  );

  const filteredExecs = executions.filter((e) => allowedWorkflowIds.has(e.workflowId));
  const completed = filteredExecs.filter((e) => e.status === 'Completed').length;
  const failed = filteredExecs.filter((e) => e.status === 'Failed').length;
  const terminal = completed + failed;
  const successRatePct = terminal > 0 ? Math.round((completed / terminal) * 100) : 100;

  const avgDurationMs =
    filteredExecs.length > 0
      ? Math.round(filteredExecs.reduce((acc, e) => acc + e.durationMs, 0) / filteredExecs.length)
      : 0;

  const withApproval = filteredExecs.filter((e) => e.approvalStatus !== 'Not required').length;
  const approvalFrequencyPct =
    filteredExecs.length > 0 ? Math.round((withApproval / filteredExecs.length) * 100) : 0;

  const withRetries = filteredExecs.filter((e) =>
    e.nodeExecutions.some((ne) => ne.attempt > 1),
  ).length;
  const retryFrequencyPct =
    filteredExecs.length > 0 ? Math.round((withRetries / filteredExecs.length) * 100) : 0;

  const automatedWithoutHumanGate = filteredExecs.filter(
    (e) => e.status === 'Completed' && e.approvalStatus === 'Not required',
  ).length;
  const automatedCompletionRatePct =
    filteredExecs.length > 0
      ? Math.round((automatedWithoutHumanGate / filteredExecs.length) * 100)
      : 0;

  const catMap = new Map<string, number>();
  workflows
    .filter((w) => allowedWorkflowIds.has(w.id))
    .forEach((w) => catMap.set(w.category, (catMap.get(w.category) ?? 0) + 1));

  const wfRunMap = new Map<string, number>();
  filteredExecs.forEach((e) =>
    wfRunMap.set(e.workflowName, (wfRunMap.get(e.workflowName) ?? 0) + 1),
  );

  const failedNodeMap = new Map<string, number>();
  filteredExecs.forEach((e) =>
    e.nodeExecutions
      .filter((ne) => ne.status === 'Failed')
      .forEach((ne) => failedNodeMap.set(ne.nodeLabel, (failedNodeMap.get(ne.nodeLabel) ?? 0) + 1)),
  );

  return {
    totalExecutions: filteredExecs.length,
    successRatePct,
    avgDurationMs,
    approvalFrequencyPct,
    retryFrequencyPct,
    automatedCompletionRatePct,
    volumeSeries: [
      {
        name: 'Morning Batch',
        success: Math.max(0, Math.ceil(completed * 0.6)),
        failed: Math.floor(failed * 0.4),
      },
      {
        name: 'Afternoon Live Sim',
        success: Math.max(0, Math.floor(completed * 0.4)),
        failed: Math.ceil(failed * 0.6),
      },
    ],
    categorySeries: Array.from(catMap.entries()).map(([category, count]) => ({
      category,
      count,
    })),
    topWorkflowSeries: Array.from(wfRunMap.entries()).map(([name, runs]) => ({
      name,
      runs,
    })),
    failedNodesSeries: Array.from(failedNodeMap.entries()).map(([node, failures]) => ({
      node,
      failures,
    })),
  };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function exportExecutionsToCsv(executions: ReadonlyArray<WorkflowExecution>): string {
  const headers = [
    'Execution ID',
    'Workflow Name',
    'Version',
    'Trigger',
    'Start Time',
    'Duration (ms)',
    'Executed Nodes',
    'Failed Nodes',
    'Approval Status',
    'Execution Status',
  ];
  const rows = executions.map((e) =>
    [
      e.id,
      e.workflowName,
      `v${e.workflowVersion}`,
      e.triggerType,
      e.startTime,
      e.durationMs,
      e.executedNodeCount,
      e.failedNodeCount,
      e.approvalStatus,
      e.status,
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [headers.join(','), ...rows].join('\n');
}
