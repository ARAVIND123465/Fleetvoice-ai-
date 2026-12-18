import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { INITIAL_WORKFLOWS } from '@/data/workflowTemplates.mock';
import { deriveWorkflowAnalytics } from '@/services/mockWorkflow.service';
import { startDeterministicWorkflowSimulation } from '@/services/workflowSimulation.service';
import { useAuthStore } from '@/stores/auth.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useWorkflowExecutionStore } from '@/stores/workflowExecution.store';
import { useWorkflowsStore } from '@/stores/workflows.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

describe('Task 15 — Immutable Versioning, Human Approval Branches, Cancellation & Analytics', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useWorkflowsStore.getState().resetWorkflowsStore();
    useWorkflowExecutionStore.getState().resetExecutionStore();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
    useAuthStore.getState().signInSimulated({
      fullName: 'Aravindhan R.',
      workEmail: 'aravindhan@fleetvoice-demo.example',
      role: 'Organization Owner',
    });
    useOnboardingStore.getState().completeOnboarding();
  });

  it('keeps published snapshots immutable and restores prior snapshots into new editable drafts with confirmation', async () => {
    const user = userEvent.setup();
    const store = useWorkflowsStore.getState();
    const beforePubCount = store.workflows.find((w) => w.id === 'WF-201')!.versions.length;
    const v1SnapshotNodesCount = store.workflows.find((w) => w.id === 'WF-201')!.versions[0].nodes
      .length;

    const pub = store.publishWorkflow('WF-201', 'Aravindhan R.', 'Publish v3 snapshot');
    expect(pub.ok).toBe(true);

    const wfAfterPub = useWorkflowsStore.getState().workflows.find((w) => w.id === 'WF-201')!;
    expect(wfAfterPub.versions.length).toBe(beforePubCount + 1);
    const latestPublished = wfAfterPub.versions[wfAfterPub.versions.length - 1];
    expect(latestPublished.immutable).toBe(true);

    // Mutate current working draft and verify immutable snapshot remains unchanged
    useWorkflowsStore.getState().saveWorkflowDraftGraph('WF-201', [], []);
    expect(
      useWorkflowsStore.getState().workflows.find((w) => w.id === 'WF-201')!.versions[
        beforePubCount
      ].nodes.length,
    ).toBeGreaterThan(0);

    // Verify Version History UI restore confirmation creates editable Draft
    render(
      <MemoryRouter initialEntries={['/app/workflows/WF-201/versions']}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByText(/Compare Immutable Versions/i)).toBeInTheDocument();
    const restoreBtns = screen.getAllByRole('button', { name: /Restore as New Draft/i });
    await user.click(restoreBtns[restoreBtns.length - 1]);

    const confirmBtn = await screen.findByRole('button', { name: /Confirm Restore/i });
    await user.click(confirmBtn);

    const updatedWf = useWorkflowsStore.getState().workflows.find((w) => w.id === 'WF-201')!;
    expect(updatedWf.status).toBe('Draft');
    expect(updatedWf.nodes.length).toBe(v1SnapshotNodesCount);
  });

  it('continues paused executions cleanly across Approved, Rejected, Expired, and Cancelled branches', () => {
    const wf = INITIAL_WORKFLOWS.find((w) => w.id === 'WF-201')!;
    const execStore = useWorkflowExecutionStore.getState();

    // 1. Approved continuation
    const runApprove = execStore.startWorkflowTestRun({
      workflow: wf,
      triggerPayloadJson: wf.trigger.samplePayloadJson,
      isolatedTestRun: true,
    });
    expect(runApprove.status).toBe('Awaiting approval');

    const approvedOut = execStore.resolvePausedApprovalExecution({
      executionId: runApprove.id,
      workflow: wf,
      decision: 'Approved',
      actorName: 'Aravindhan R.',
    });
    expect(approvedOut?.status).toBe('Completed');
    expect(approvedOut?.approvalStatus).toBe('Approved');

    // 2. Rejected continuation
    const runReject = execStore.startWorkflowTestRun({
      workflow: wf,
      triggerPayloadJson: wf.trigger.samplePayloadJson,
      isolatedTestRun: true,
    });
    const rejectedOut = execStore.resolvePausedApprovalExecution({
      executionId: runReject.id,
      workflow: wf,
      decision: 'Rejected',
      actorName: 'Deepak K.',
    });
    expect(rejectedOut?.status).toBe('Completed');
    expect(rejectedOut?.approvalStatus).toBe('Rejected');

    // 3. Timeout / Expired continuation
    const runExpire = execStore.startWorkflowTestRun({
      workflow: wf,
      triggerPayloadJson: wf.trigger.samplePayloadJson,
      isolatedTestRun: true,
    });
    const expiredOut = execStore.resolvePausedApprovalExecution({
      executionId: runExpire.id,
      workflow: wf,
      decision: 'Expired',
      actorName: 'System Timeout',
    });
    expect(expiredOut?.status).toBe('Failed');
    expect(expiredOut?.approvalStatus).toBe('Expired');

    // 4. Execution cancellation
    const runCancel = execStore.startWorkflowTestRun({
      workflow: wf,
      triggerPayloadJson: wf.trigger.samplePayloadJson,
      isolatedTestRun: true,
    });
    execStore.cancelExecution(runCancel.id);
    const cancelled = useWorkflowExecutionStore
      .getState()
      .executions.find((e) => e.id === runCancel.id);
    expect(cancelled?.status).toBe('Cancelled');
  });

  it('derives workflow analytics deterministically and renders lazy analytics charts view', async () => {
    const wf = INITIAL_WORKFLOWS.find((w) => w.id === 'WF-201')!;
    const sampleRun = startDeterministicWorkflowSimulation({
      workflow: wf,
      triggerPayloadJson: wf.trigger.samplePayloadJson,
      isolatedTestRun: false,
    });

    const summary = deriveWorkflowAnalytics({
      workflows: INITIAL_WORKFLOWS,
      executions: [sampleRun],
      workflowFilter: 'All',
      categoryFilter: 'All',
    });

    expect(summary.totalExecutions).toBe(1);
    expect(summary.approvalFrequencyPct).toBe(100);

    render(
      <MemoryRouter initialEntries={['/app/workflows/analytics']}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: /Workflow Analytics/i })).toBeInTheDocument();
  });
});
