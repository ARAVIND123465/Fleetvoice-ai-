import { create } from 'zustand';
import { INITIAL_WORKFLOW_EXECUTIONS } from '@/data/workflowExecutions.mock';
import {
  advancePausedWorkflowExecution,
  startDeterministicWorkflowSimulation,
} from '@/services/workflowSimulation.service';
import type { Workflow } from '@/types/workflow.types';
import type { NodeExecutionStatus, WorkflowExecution } from '@/types/workflowExecution.types';

function cloneExecutions(): WorkflowExecution[] {
  return INITIAL_WORKFLOW_EXECUTIONS.map((ex) => ({
    ...ex,
    nodeExecutions: ex.nodeExecutions.map((ne) => ({ ...ne })),
    logs: ex.logs.map((l) => ({ ...l })),
  }));
}

export interface WorkflowExecutionStoreState {
  executions: WorkflowExecution[];
  activeExecutionId: string | null;
  simulationRunning: boolean;
  lastUpdatedLabel: string;

  selectExecution: (executionId: string | null) => void;
  startWorkflowTestRun: (params: {
    workflow: Workflow;
    triggerPayloadJson: string;
    isolatedTestRun: boolean;
    forceFailNodeId?: string;
  }) => WorkflowExecution;

  resolvePausedApprovalExecution: (params: {
    executionId: string;
    workflow: Workflow;
    decision: 'Approved' | 'Rejected' | 'Expired';
    actorName: string;
  }) => WorkflowExecution | null;

  retryExecution: (executionId: string, workflow: Workflow) => WorkflowExecution | null;
  cancelExecution: (executionId: string) => void;
  getNodeStatusMap: (executionId: string | null) => Record<string, NodeExecutionStatus>;
  tickSimulationHeartbeat: () => void;
  resetExecutionStore: () => void;
}

export const useWorkflowExecutionStore = create<WorkflowExecutionStoreState>((set, get) => ({
  executions: cloneExecutions(),
  activeExecutionId: 'EXE-WF-901',
  simulationRunning: false,
  lastUpdatedLabel: 'Seeded execution history',

  selectExecution: (executionId) => set({ activeExecutionId: executionId }),

  startWorkflowTestRun: ({ workflow, triggerPayloadJson, isolatedTestRun, forceFailNodeId }) => {
    const created = startDeterministicWorkflowSimulation({
      workflow,
      triggerPayloadJson,
      isolatedTestRun,
      forceFailNodeId,
    });

    set((state) => ({
      executions: [created, ...state.executions],
      activeExecutionId: created.id,
      simulationRunning: created.status === 'Running' || created.status === 'Awaiting approval',
      lastUpdatedLabel: `${created.id}: ${created.status}`,
    }));

    return created;
  },

  resolvePausedApprovalExecution: ({ executionId, workflow, decision, actorName }) => {
    const target = get().executions.find((e) => e.id === executionId);
    if (!target) return null;

    const updated = advancePausedWorkflowExecution({
      execution: target,
      workflow,
      decision,
      actorName,
    });

    set((state) => ({
      executions: state.executions.map((e) => (e.id === executionId ? updated : e)),
      simulationRunning: false,
      lastUpdatedLabel: `${updated.id}: ${updated.status} (${decision})`,
    }));

    return updated;
  },

  retryExecution: (executionId, workflow) => {
    const prev = get().executions.find((e) => e.id === executionId);
    if (!prev) return null;
    const retried = startDeterministicWorkflowSimulation({
      workflow,
      triggerPayloadJson: prev.triggerPayloadJson,
      isolatedTestRun: prev.isolatedTestRun,
    });
    set((state) => ({
      executions: [retried, ...state.executions],
      activeExecutionId: retried.id,
      lastUpdatedLabel: `Retried ${executionId} -> ${retried.id}`,
    }));
    return retried;
  },

  cancelExecution: (executionId) =>
    set((state) => ({
      executions: state.executions.map((e) =>
        e.id === executionId &&
        (e.status === 'Running' || e.status === 'Waiting' || e.status === 'Awaiting approval')
          ? {
              ...e,
              status: 'Cancelled',
              simulationOutcomeNote: 'Simulation cancelled cleanly by operator.',
              endTime: new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              }),
            }
          : e,
      ),
      simulationRunning: false,
      lastUpdatedLabel: `Cancelled ${executionId}`,
    })),

  getNodeStatusMap: (executionId) => {
    const exec = get().executions.find((e) => e.id === executionId);
    if (!exec) return {};
    const map: Record<string, NodeExecutionStatus> = {};
    exec.nodeExecutions.forEach((ne) => {
      map[ne.nodeId] = ne.status;
    });
    return map;
  },

  tickSimulationHeartbeat: () =>
    set((state) => ({
      lastUpdatedLabel: `Simulation pulse · ${new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })}`,
      simulationRunning: state.executions.some(
        (e) => e.status === 'Running' || e.status === 'Awaiting approval',
      ),
    })),

  resetExecutionStore: () =>
    set({
      executions: cloneExecutions(),
      activeExecutionId: 'EXE-WF-901',
      simulationRunning: false,
      lastUpdatedLabel: 'Seeded execution history',
    }),
}));
