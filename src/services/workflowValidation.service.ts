import { BUSINESS_TOOLS_REGISTRY } from '@/data/businessTools.mock';
import type { BusinessToolId } from '@/types/agentTool.types';
import type {
  Workflow,
  WorkflowValidationError,
  WorkflowValidationResult,
} from '@/types/workflow.types';
import type { WorkflowEdge, WorkflowNode } from '@/types/workflowNode.types';

const SENSITIVE_TOOLS_REQUIRING_APPROVAL = new Set<BusinessToolId>([
  'assign_replacement_vehicle',
  'prepare_recovery_plan',
  'record_recovery_result',
  'prepare_customer_notification',
  'prepare_customer_eta_update',
  'request_shipment_recovery_approval',
  'create_freight_booking_request',
  'prepare_location_incident',
]);

function detectCycleNodes(
  nodes: ReadonlyArray<WorkflowNode>,
  edges: ReadonlyArray<WorkflowEdge>,
): Set<string> {
  const adj = new Map<string, string[]>();
  nodes.forEach((n) => adj.set(n.id, []));
  edges.forEach((e) => {
    const list = adj.get(e.source);
    if (list) list.push(e.target);
  });

  const color = new Map<string, 0 | 1 | 2>();
  nodes.forEach((n) => color.set(n.id, 0));
  const cyclic = new Set<string>();

  const dfs = (u: string): void => {
    color.set(u, 1);
    for (const v of adj.get(u) ?? []) {
      const c = color.get(v) ?? 0;
      if (c === 1) {
        cyclic.add(u);
        cyclic.add(v);
      } else if (c === 0) {
        dfs(v);
      }
    }
    color.set(u, 2);
  };

  nodes.forEach((n) => {
    if ((color.get(n.id) ?? 0) === 0) dfs(n.id);
  });

  return cyclic;
}

export function validateWorkflowGraph(params: {
  workflow?: Pick<Workflow, 'id' | 'configuration'>;
  nodes: ReadonlyArray<WorkflowNode>;
  edges: ReadonlyArray<WorkflowEdge>;
}): WorkflowValidationResult {
  const { workflow, nodes, edges } = params;
  const errors: WorkflowValidationError[] = [];
  const warnings: WorkflowValidationError[] = [];
  const nodeIds = new Set<string>();

  // 1. Unique node IDs & parameter validation
  nodes.forEach((node) => {
    if (nodeIds.has(node.id)) {
      errors.push({
        id: `err-dup-${node.id}`,
        severity: 'error',
        code: 'DUPLICATE_NODE_ID',
        nodeId: node.id,
        message: `Duplicate node ID "${node.id}".`,
      });
    }
    nodeIds.add(node.id);

    const { nodeKind, config, label } = node.data;
    if (!label.trim()) {
      errors.push({
        id: `err-lbl-${node.id}`,
        severity: 'error',
        code: 'MISSING_NODE_LABEL',
        nodeId: node.id,
        message: `Node ${node.id} must have a descriptive label.`,
      });
    }

    if (nodeKind === 'trigger' && !config.triggerType) {
      errors.push({
        id: `err-trig-${node.id}`,
        severity: 'error',
        code: 'MISSING_TRIGGER_TYPE',
        nodeId: node.id,
        message: `Trigger node "${label}" must configure an entry trigger event.`,
      });
    }

    if (nodeKind === 'voiceAgent' && !config.voiceAgentId) {
      errors.push({
        id: `err-va-${node.id}`,
        severity: 'error',
        code: 'MISSING_VOICE_AGENT',
        nodeId: node.id,
        message: `Voice Agent node "${label}" must select a published mock Voice Agent.`,
      });
    }

    if (nodeKind === 'businessTool') {
      if (!config.toolId) {
        errors.push({
          id: `err-tool-${node.id}`,
          severity: 'error',
          code: 'MISSING_TOOL_ID',
          nodeId: node.id,
          message: `Business Tool node "${label}" must select a registered tool.`,
        });
      } else {
        const regTool = BUSINESS_TOOLS_REGISTRY.find((t) => t.id === config.toolId);
        if (!regTool) {
          errors.push({
            id: `err-tool-unk-${node.id}`,
            severity: 'error',
            code: 'UNKNOWN_TOOL_ID',
            nodeId: node.id,
            message: `Tool "${config.toolId}" is not registered in BUSINESS_TOOLS_REGISTRY.`,
          });
        }
      }
    }

    if (nodeKind === 'condition' && (!config.conditions || config.conditions.length === 0)) {
      errors.push({
        id: `err-cond-${node.id}`,
        severity: 'error',
        code: 'MISSING_CONDITION_RULES',
        nodeId: node.id,
        message: `Condition node "${label}" requires at least one structured rule.`,
      });
    }

    if (
      nodeKind === 'approval' &&
      (!config.approvalTitle?.trim() || !config.approverRole?.trim())
    ) {
      errors.push({
        id: `err-apr-${node.id}`,
        severity: 'error',
        code: 'MISSING_APPROVAL_CONFIG',
        nodeId: node.id,
        message: `Approval node "${label}" requires an approval title and authorized approver role.`,
      });
    }

    if (
      config.flowMode === 'Sub-workflow preview' &&
      workflow &&
      config.subWorkflowId === workflow.id
    ) {
      errors.push({
        id: `err-sub-${node.id}`,
        severity: 'error',
        code: 'SUBWORKFLOW_CYCLE',
        nodeId: node.id,
        message: `Sub-workflow node "${label}" cannot reference the same workflow (${workflow.id}).`,
      });
    }
  });

  // 2. Entry triggers & Terminal completion paths
  const triggers = nodes.filter((n) => n.type === 'trigger');
  if (triggers.length === 0) {
    errors.push({
      id: 'err-no-trigger',
      severity: 'error',
      code: 'MISSING_ENTRY_TRIGGER',
      message: 'Workflow must include at least one entry Trigger node.',
    });
  }

  const ends = nodes.filter((n) => n.type === 'end');
  if (ends.length === 0) {
    errors.push({
      id: 'err-no-end',
      severity: 'error',
      code: 'MISSING_COMPLETION_PATH',
      message: 'Workflow must terminate in at least one End / Stop Workflow node.',
    });
  }

  // 3. Edge integrity & reachability
  const seenEdgeIds = new Set<string>();
  const validEdges: WorkflowEdge[] = [];
  edges.forEach((edge) => {
    if (seenEdgeIds.has(edge.id)) {
      errors.push({
        id: `err-edge-dup-${edge.id}`,
        severity: 'error',
        code: 'DUPLICATE_EDGE_ID',
        edgeId: edge.id,
        message: `Duplicate edge ID "${edge.id}".`,
      });
    }
    seenEdgeIds.add(edge.id);

    if (!nodeIds.has(edge.source) || !nodeIds.has(edge.target)) {
      errors.push({
        id: `err-edge-ref-${edge.id}`,
        severity: 'error',
        code: 'INVALID_EDGE_CONNECTION',
        edgeId: edge.id,
        message: `Edge "${edge.id}" references a missing source or target node.`,
      });
    } else if (edge.source === edge.target) {
      errors.push({
        id: `err-edge-self-${edge.id}`,
        severity: 'error',
        code: 'SELF_LOOP_EDGE',
        nodeId: edge.source,
        edgeId: edge.id,
        message: `Self-loop edge connected on node "${edge.source}" is not permitted.`,
      });
    } else {
      validEdges.push(edge);
    }
  });

  // 4. Graph Cycle Detection
  const cycleNodes = detectCycleNodes(nodes, validEdges);
  cycleNodes.forEach((nId) => {
    errors.push({
      id: `err-cycle-${nId}`,
      severity: 'error',
      code: 'CYCLE_DETECTED',
      nodeId: nId,
      message: `Cyclic connection detected involving node "${nId}". Loops are blocked; use bounded Retry nodes instead.`,
    });
  });

  // 5. Reachability from Triggers
  const reachable = new Set<string>();
  const queue = triggers.map((t) => t.id);
  while (queue.length > 0) {
    const cur = queue.shift();
    if (!cur || reachable.has(cur)) continue;
    reachable.add(cur);
    validEdges.filter((e) => e.source === cur).forEach((e) => queue.push(e.target));
  }

  nodes.forEach((node) => {
    if (!reachable.has(node.id) && node.type !== 'trigger') {
      warnings.push({
        id: `warn-unreach-${node.id}`,
        severity: 'warning',
        code: 'UNREACHABLE_NODE',
        nodeId: node.id,
        message: `Node "${node.data.label}" is disconnected from entry trigger paths.`,
      });
    }
  });

  // 6. Mandatory Approval Safeguard
  const requireMandatoryApprovals =
    workflow?.configuration.requireApprovalForSensitiveActions ?? true;
  if (requireMandatoryApprovals) {
    const sensitiveNodes = nodes.filter(
      (n) =>
        n.type === 'businessTool' &&
        n.data.config.toolId &&
        SENSITIVE_TOOLS_REQUIRING_APPROVAL.has(n.data.config.toolId),
    );
    const hasApprovalNode = nodes.some((n) => n.type === 'approval' && reachable.has(n.id));
    if (sensitiveNodes.length > 0 && !hasApprovalNode) {
      sensitiveNodes.forEach((sn) => {
        errors.push({
          id: `err-mand-apr-${sn.id}`,
          severity: 'error',
          code: 'MISSING_MANDATORY_APPROVAL',
          nodeId: sn.id,
          message: `High-impact node "${sn.data.label}" (${sn.data.config.toolId}) requires a reachable Human Approval Gate before completion.`,
        });
      });
    }
  }

  // 7. Condition branching completeness
  nodes
    .filter((n) => n.type === 'condition')
    .forEach((cn) => {
      const outgoing = validEdges.filter((e) => e.source === cn.id);
      if (outgoing.length === 0) {
        errors.push({
          id: `err-cond-branch-${cn.id}`,
          severity: 'error',
          code: 'EMPTY_CONDITION_BRANCHES',
          nodeId: cn.id,
          message: `Condition node "${cn.data.label}" has no connected outgoing branch paths.`,
        });
      }
    });

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    checkedAt: new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
  };
}
