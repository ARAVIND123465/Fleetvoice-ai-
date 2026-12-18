import { describe, expect, it } from 'vitest';
import { INITIAL_WORKFLOWS } from '@/data/workflowTemplates.mock';
import {
  buildExecutionContextMap,
  evaluateStructuredCondition,
  resolveSafeVariables,
  sanitizeExecutionJson,
} from '@/services/variableResolver.service';
import { validateWorkflowGraph } from '@/services/workflowValidation.service';
import type { WorkflowEdge, WorkflowNode } from '@/types/workflowNode.types';

describe('Task 15 — Workflow Validation, Safeguards, Condition Logic & Variable Resolution', () => {
  it('validates the default Breakdown Recovery workflow cleanly', () => {
    const breakdownWf = INITIAL_WORKFLOWS.find((w) => w.id === 'WF-201')!;
    const result = validateWorkflowGraph({
      workflow: breakdownWf,
      nodes: breakdownWf.nodes,
      edges: breakdownWf.edges,
    });

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('detects cyclic edges and self-loops while blocking publication', () => {
    const breakdownWf = INITIAL_WORKFLOWS.find((w) => w.id === 'WF-201')!;
    const backEdge: WorkflowEdge = {
      id: 'edge-cycle-test',
      source: 'n-brk-4',
      target: 'n-brk-2',
    };
    const selfLoop: WorkflowEdge = {
      id: 'edge-self-test',
      source: 'n-brk-2',
      target: 'n-brk-2',
    };

    const result = validateWorkflowGraph({
      workflow: breakdownWf,
      nodes: breakdownWf.nodes,
      edges: [...breakdownWf.edges, backEdge, selfLoop],
    });

    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.code === 'CYCLE_DETECTED')).toBe(true);
    expect(result.errors.some((e) => e.code === 'SELF_LOOP_EDGE')).toBe(true);
  });

  it('blocks sub-workflow self-reference recursion cycles', () => {
    const wf = INITIAL_WORKFLOWS[0];
    const recursiveNode: WorkflowNode = {
      id: 'n-sub-rec',
      type: 'delay',
      position: { x: 100, y: 100 },
      data: {
        label: 'Recursive Subflow',
        subtitle: 'Sub-workflow preview',
        category: 'Flow Control',
        nodeKind: 'delay',
        config: {
          flowMode: 'Sub-workflow preview',
          subWorkflowId: wf.id,
        },
        outputPreviewJson: '{}',
      },
    };

    const result = validateWorkflowGraph({
      workflow: wf,
      nodes: [...wf.nodes, recursiveNode],
      edges: wf.edges,
    });

    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.code === 'SUBWORKFLOW_CYCLE')).toBe(true);
  });

  it('enforces mandatory Human Approval Gate when high-impact tools are configured', () => {
    const wf = INITIAL_WORKFLOWS.find((w) => w.id === 'WF-201')!;
    const nodesWithoutApproval = wf.nodes.filter((n) => n.type !== 'approval');
    const edgesWithoutApproval = wf.edges.filter(
      (e) => e.source !== 'n-brk-8' && e.target !== 'n-brk-8',
    );

    const result = validateWorkflowGraph({
      workflow: wf,
      nodes: nodesWithoutApproval,
      edges: edgesWithoutApproval,
    });

    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.code === 'MISSING_MANDATORY_APPROVAL')).toBe(true);
  });

  it('resolves safe context variables, redacts sensitive fields, and evaluates structured operators', () => {
    const rawPayload = JSON.stringify({
      shipmentId: 'SHP-7701',
      vehicleReg: 'TN-09-TR-8812',
      delayMinutes: 120,
      replacementAvailable: false,
      driverPhone: '+91-90000-00000',
      authPin: '1234',
    });

    const sanitized = sanitizeExecutionJson(rawPayload);
    expect(sanitized).toContain('***REDACTED***');
    expect(sanitized).not.toContain('1234');
    expect(sanitized).not.toContain('+91-90000-00000');

    const ctx = buildExecutionContextMap(rawPayload, { 'shipment.delayMinutes': 120 });
    expect(
      resolveSafeVariables('Truck {{vehicle.registrationNumber}} on {{shipment.id}}', ctx),
    ).toBe('Truck TN-09-TR-8812 on SHP-7701');

    expect(
      evaluateStructuredCondition(
        {
          id: 'c1',
          fieldPath: 'shipment.id',
          operator: 'Equals',
          expectedValue: 'shp-7701',
          branchLabel: 'Matched',
        },
        ctx,
      ),
    ).toBe(true);
    expect(
      evaluateStructuredCondition(
        {
          id: 'c2',
          fieldPath: 'shipment.id',
          operator: 'Not equals',
          expectedValue: 'SHP-0000',
          branchLabel: 'Matched',
        },
        ctx,
      ),
    ).toBe(true);
    expect(
      evaluateStructuredCondition(
        {
          id: 'c3',
          fieldPath: 'shipment.delayMinutes',
          operator: 'Greater than',
          expectedValue: '60',
          branchLabel: 'Matched',
        },
        ctx,
      ),
    ).toBe(true);
    expect(
      evaluateStructuredCondition(
        {
          id: 'c4',
          fieldPath: 'shipment.delayMinutes',
          operator: 'Less than',
          expectedValue: '60',
          branchLabel: 'Matched',
        },
        ctx,
      ),
    ).toBe(false);
    expect(
      evaluateStructuredCondition(
        {
          id: 'c5',
          fieldPath: 'vehicle.registrationNumber',
          operator: 'Contains',
          expectedValue: 'TN-09',
          branchLabel: 'Matched',
        },
        ctx,
      ),
    ).toBe(true);
    expect(
      evaluateStructuredCondition(
        {
          id: 'c6',
          fieldPath: 'missing.field',
          operator: 'Is empty',
          expectedValue: '',
          branchLabel: 'Matched',
        },
        ctx,
      ),
    ).toBe(true);
    expect(
      evaluateStructuredCondition(
        {
          id: 'c7',
          fieldPath: 'shipment.id',
          operator: 'Is not empty',
          expectedValue: '',
          branchLabel: 'Matched',
        },
        ctx,
      ),
    ).toBe(true);
    expect(
      evaluateStructuredCondition(
        {
          id: 'c8',
          fieldPath: 'driver.verified',
          operator: 'Boolean true',
          expectedValue: '',
          branchLabel: 'Matched',
        },
        ctx,
      ),
    ).toBe(true);
    expect(
      evaluateStructuredCondition(
        {
          id: 'c9',
          fieldPath: 'vehicle.replacementAvailable',
          operator: 'Boolean false',
          expectedValue: '',
          branchLabel: 'Matched',
        },
        ctx,
      ),
    ).toBe(true);
  });
});
