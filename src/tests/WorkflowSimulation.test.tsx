import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n';
import App from '@/App';
import { INITIAL_WORKFLOWS } from '@/data/workflowTemplates.mock';
import { useWorkflowSimulation } from '@/hooks/useWorkflowSimulation';
import { exportExecutionsToCsv } from '@/services/mockWorkflow.service';
import { startDeterministicWorkflowSimulation } from '@/services/workflowSimulation.service';
import { useAuthStore } from '@/stores/auth.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useWorkflowExecutionStore } from '@/stores/workflowExecution.store';
import { useWorkflowsStore } from '@/stores/workflows.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

function SimulationHookHarness(): JSX.Element {
  useWorkflowSimulation();
  return <div>hook-active</div>;
}

describe('Task 15 — Deterministic Workflow Simulation, Bounded Retries, History & Timer Cleanup', () => {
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

  it('executes Breakdown Recovery step-by-step and stops cleanly at Human Approval Gate without skipping sign-off', () => {
    const breakdownWf = INITIAL_WORKFLOWS.find((w) => w.id === 'WF-201')!;
    const run = startDeterministicWorkflowSimulation({
      workflow: breakdownWf,
      triggerPayloadJson: breakdownWf.trigger.samplePayloadJson,
      isolatedTestRun: true,
    });

    expect(run.status).toBe('Awaiting approval');
    expect(run.approvalStatus).toBe('Pending');
    expect(run.pendingApprovalNodeId).toBe('n-brk-8');
    expect(run.isolatedTestRun).toBe(true);
    expect(
      run.nodeExecutions.some((ne) => ne.nodeId === 'n-brk-8' && ne.status === 'Awaiting approval'),
    ).toBe(true);
    expect(run.logs.length).toBeGreaterThan(0);
  });

  it('enforces bounded retry attempts on simulated node failure without infinite loops', () => {
    const breakdownWf = INITIAL_WORKFLOWS.find((w) => w.id === 'WF-201')!;
    const failedRun = startDeterministicWorkflowSimulation({
      workflow: breakdownWf,
      triggerPayloadJson: breakdownWf.trigger.samplePayloadJson,
      isolatedTestRun: true,
      forceFailNodeId: 'n-brk-4',
    });

    expect(failedRun.status).toBe('Failed');
    expect(failedRun.failedNodeCount).toBe(1);
    const failedNode = failedRun.nodeExecutions.find((ne) => ne.nodeId === 'n-brk-4');
    expect(failedNode).toBeDefined();
    expect(failedNode!.attempt).toBeLessThanOrEqual(6);
    expect(failedNode!.status).toBe('Failed');
  });

  it('prevents spreadsheet CSV formula injection across execution export records', () => {
    const crafted = {
      ...useWorkflowExecutionStore.getState().executions[0],
      id: '=HYPERLINK("http://evil.example","Click")',
      workflowName: '+cmd|"/c calc"',
      triggerType: 'Manual Trigger' as const,
    };

    const csv = exportExecutionsToCsv([crafted]);
    expect(csv).toContain("'=HYPERLINK");
    expect(csv).toContain("'+cmd");
  });

  it('filters simulated execution history by status in the UI', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/workflows/executions']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Workflow Execution History/i }),
    ).toBeInTheDocument();

    const statusSelect = screen.getByLabelText(/Filter executions by status/i);
    await user.selectOptions(statusSelect, 'Awaiting approval');
    expect(screen.getByText('EXE-WF-901')).toBeInTheDocument();
  });

  it('clears the simulation polling interval cleanly on unmount', () => {
    const setIntervalSpy = vi.spyOn(window, 'setInterval');
    const clearIntervalSpy = vi.spyOn(window, 'clearInterval');

    try {
      useWorkflowExecutionStore.setState({ simulationRunning: true });
      const { unmount } = render(<SimulationHookHarness />);
      expect(setIntervalSpy).toHaveBeenCalledTimes(1);
      unmount();
      expect(clearIntervalSpy).toHaveBeenCalled();
    } finally {
      setIntervalSpy.mockRestore();
      clearIntervalSpy.mockRestore();
    }
  });
});
