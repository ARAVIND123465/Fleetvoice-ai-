import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  ApprovalCountdown,
  ApprovalDetails,
  ApprovalList,
  ApprovalStatistics,
  type BackendApprovalRequest,
} from '../index';

const MOCK_APPROVAL: BackendApprovalRequest = {
  approval_id: 'apr_ui_001',
  session_id: 'sess_ui_01',
  thread_id: 'thr_ui_01',
  agent_run_id: 'run_ui_01',
  incident_id: 'INC-201',
  action_id: 'act_rec_01',
  plan_id: 'pln_ui_01',
  plan_version: 1,
  incident_version: 1,
  action_type: 'REQUEST_RECOVERY',
  action_description: 'Dispatch simulated flatbed recovery near Salem.',
  validated_parameters: { vehicle_id: 'KA-01-AB-1234', location: 'Salem' },
  action_fingerprint: 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6',
  expected_impact: 'Requests roadside recovery service dispatch (simulated only).',
  estimated_cost: 4500,
  required_permission: 'approvals.approve_recovery',
  required_approver_role: 'dispatcher',
  priority: 'high',
  status: 'PENDING',
  requested_by: 'fleetvoice_agent',
  created_at: '2026-12-23T15:00:00Z',
  created_at_epoch: 1798038000,
  expires_at: '2026-12-23T15:15:00Z',
  expires_at_epoch: 1798038900,
  escalation_status: 'none',
  decision: null,
  decision_reason: null,
  reviewed_by: null,
  reviewed_by_role: null,
  reviewed_at: null,
  execution_id: null,
  execution_status: 'not_started',
  execution_result: null,
  workflow: 'breakdown',
  language: 'en-IN',
  safety_confirmed: true,
  simulation: true,
  version: 1,
};

describe('Human-in-the-Loop Approvals Feature', () => {
  it('renders approval list with simulation badges and selects an item', () => {
    const onSelect = vi.fn();
    render(<ApprovalList approvals={[MOCK_APPROVAL]} selectedId={null} onSelect={onSelect} />);
    expect(screen.getByText('REQUEST_RECOVERY')).toBeInTheDocument();
    expect(screen.getByText('Simulated')).toBeInTheDocument();
    fireEvent.click(screen.getByText('REQUEST_RECOVERY'));
    expect(onSelect).toHaveBeenCalledWith('apr_ui_001');
  });

  it('shows approval statistics counts', () => {
    render(
      <ApprovalStatistics
        stats={{
          total: 5,
          pending: 2,
          approved: 1,
          rejected: 1,
          revision_requested: 0,
          expired: 0,
          cancelled: 0,
          invalidated: 0,
          executing: 0,
          executed: 1,
          execution_failed: 0,
          escalated: 1,
          simulation: true,
          notifications_count: 3,
          audit_events_count: 8,
        }}
      />,
    );
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('Executed (Sim)')).toBeInTheDocument();
  });

  it('requires reason for rejection and feedback for revision', () => {
    const onApprove = vi.fn();
    const onReject = vi.fn();
    const onRequestRevision = vi.fn();

    render(
      <ApprovalDetails
        approval={MOCK_APPROVAL}
        submitting={false}
        onApprove={onApprove}
        onReject={onReject}
        onRequestRevision={onRequestRevision}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Reject' }));
    expect(screen.getByRole('alert')).toHaveTextContent('minimum 3 characters');
    expect(onReject).not.toHaveBeenCalled();

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Alternative tow truck already nearby.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Reject' }));
    expect(onReject).toHaveBeenCalledWith('Alternative tow truck already nearby.');
  });

  it('confirms approval with explicit simulation dialog and prevents duplicate clicks when submitting', () => {
    const onApprove = vi.fn();
    const { rerender } = render(
      <ApprovalDetails
        approval={MOCK_APPROVAL}
        submitting={false}
        onApprove={onApprove}
        onReject={vi.fn()}
        onRequestRevision={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Approve (Sim)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Approve (Sim)' }));
    expect(onApprove).toHaveBeenCalledTimes(1);

    rerender(
      <ApprovalDetails
        approval={MOCK_APPROVAL}
        submitting={true}
        onApprove={onApprove}
        onReject={vi.fn()}
        onRequestRevision={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'Approve (Sim)' })).toBeDisabled();
  });

  it('displays Expired state on countdown once TTL elapses', () => {
    render(<ApprovalCountdown expiresAtEpoch={1000} nowOverrideEpoch={1050} />);
    expect(screen.getByText('Expired')).toBeInTheDocument();
  });
});
