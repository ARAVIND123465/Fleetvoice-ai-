import { useIntegrationsStore } from '@/stores/integrations.store';
import { useKnowledgeBaseStore } from '@/stores/knowledgeBase.store';
import { useMcpStore } from '@/stores/mcp.store';
import type { KnowledgeCategory } from '@/types/knowledgeBase.types';
import type { Workflow } from '@/types/workflow.types';
import type {
  ExecutionLog,
  NodeExecution,
  WorkflowExecution,
} from '@/types/workflowExecution.types';
import type { WorkflowCondition, WorkflowEdge, WorkflowNode } from '@/types/workflowNode.types';
import { executeSimulatedApiRequest } from './mockAPI.service';
import { executeSimulatedMcpTool } from './mockMCP.service';
import { executeSimulatedRetrieval } from './mockRetrieval.service';
import {
  buildExecutionContextMap,
  evaluateStructuredCondition,
  resolveSafeVariables,
  sanitizeExecutionJson,
} from './variableResolver.service';

export function startDeterministicWorkflowSimulation(params: {
  workflow: Workflow;
  triggerPayloadJson: string;
  isolatedTestRun: boolean;
  forceFailNodeId?: string;
}): WorkflowExecution {
  const { workflow, triggerPayloadJson, isolatedTestRun, forceFailNodeId } = params;
  const ctx = buildExecutionContextMap(triggerPayloadJson);
  const startTime = new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const maxSteps = Math.max(2, Math.min(50, workflow.configuration.maxExecutionSteps));
  const nodeExecutions: NodeExecution[] = [];
  const logs: ExecutionLog[] = [];

  const triggerNode = workflow.nodes.find((n) => n.type === 'trigger') ?? workflow.nodes[0];

  if (!triggerNode) {
    return {
      id: `EXE-WF-${Date.now().toString().slice(-4)}`,
      workspaceId: workflow.workspaceId,
      workflowId: workflow.id,
      workflowName: workflow.name,
      workflowVersion: workflow.currentVersionNumber,
      triggerType: workflow.trigger.type,
      triggerPayloadJson: sanitizeExecutionJson(triggerPayloadJson),
      status: 'Failed',
      startTime,
      endTime: startTime,
      durationMs: 10,
      executedNodeCount: 0,
      failedNodeCount: 1,
      approvalStatus: 'Not required',
      pendingApprovalNodeId: null,
      linkedApprovalId: null,
      linkedIncidentId: null,
      linkedShipmentId: String(ctx['shipment.id'] ?? ''),
      nodeExecutions: [],
      logs: [
        {
          id: 'log-empty-1',
          timestamp: startTime,
          nodeId: 'root',
          nodeLabel: 'Entry Trigger',
          level: 'error',
          message: 'No entry trigger node exists in workflow graph.',
        },
      ],
      isolatedTestRun,
      simulationOutcomeNote: 'Simulation aborted: missing entry trigger.',
    };
  }

  let currentNode: WorkflowNode | undefined = triggerNode;
  const visited = new Set<string>();
  let steps = 0;
  let pausedAtApprovalNode: WorkflowNode | null = null;
  let failed = false;
  let totalDuration = 0;
  let linkedApprovalId: string | null = null;

  while (currentNode && steps < maxSteps) {
    if (visited.has(currentNode.id)) {
      logs.push({
        id: `log-cycle-${steps}`,
        timestamp: startTime,
        nodeId: currentNode.id,
        nodeLabel: currentNode.data.label,
        level: 'error',
        message: 'Bounded execution guard stopped cycle traversal.',
      });
      failed = true;
      break;
    }

    visited.add(currentNode.id);
    steps += 1;

    const shouldFail =
      forceFailNodeId === currentNode.id ||
      Boolean(currentNode.data.config.simulateToolFailure) ||
      Boolean(currentNode.data.config.simulateKbFailure);
    const maxRetries = Math.min(5, Math.max(0, currentNode.data.config.maxRetries ?? 1));
    const attemptsUsed = shouldFail ? maxRetries + 1 : 1;
    const nodeDuration = 85 + steps * 45;
    totalDuration += nodeDuration;

    if (shouldFail) {
      nodeExecutions.push({
        id: `nex-${currentNode.id}-${steps}`,
        nodeId: currentNode.id,
        nodeLabel: currentNode.data.label,
        nodeKind: currentNode.type,
        status: 'Failed',
        attempt: attemptsUsed,
        startedAt: startTime,
        durationMs: nodeDuration,
        inputJson: sanitizeExecutionJson(triggerPayloadJson),
        outputJson: '{"error":"SIMULATED_NODE_FAILURE","retriedExhausted":true}',
        errorMessage: `Simulated failure after ${attemptsUsed} bounded attempt(s) on ${currentNode.data.label}.`,
      });
      logs.push({
        id: `log-fail-${steps}`,
        timestamp: startTime,
        nodeId: currentNode.id,
        nodeLabel: currentNode.data.label,
        level: 'error',
        message: `Node failed after ${attemptsUsed} bounded attempt(s). Workflow halted cleanly.`,
      });
      failed = true;
      break;
    }

    if (currentNode.type === 'approval') {
      linkedApprovalId = isolatedTestRun ? `APR-SIM-${Date.now().toString().slice(-3)}` : 'APR-301';

      nodeExecutions.push({
        id: `nex-${currentNode.id}-${steps}`,
        nodeId: currentNode.id,
        nodeLabel: currentNode.data.label,
        nodeKind: currentNode.type,
        status: 'Awaiting approval',
        attempt: 1,
        startedAt: startTime,
        durationMs: nodeDuration,
        inputJson: sanitizeExecutionJson(
          JSON.stringify({
            title: currentNode.data.config.approvalTitle,
            approverRole: currentNode.data.config.approverRole,
            estimatedCostInr: currentNode.data.config.estimatedCostInr ?? 0,
          }),
        ),
        outputJson: JSON.stringify({ approvalId: linkedApprovalId, status: 'Pending' }),
        approvalId: linkedApprovalId,
      });
      logs.push({
        id: `log-apr-${steps}`,
        timestamp: startTime,
        nodeId: currentNode.id,
        nodeLabel: currentNode.data.label,
        level: 'warning',
        message: `Paused in Awaiting approval (${linkedApprovalId}). Requires human decision to continue.`,
      });
      pausedAtApprovalNode = currentNode;
      break;
    }

    let resolvedOut = currentNode.data.outputPreviewJson;
    let nextEdge: WorkflowEdge | undefined;
    const outgoing = workflow.edges.filter((e) => e.source === currentNode?.id);

    if (currentNode.type === 'condition') {
      const rule: WorkflowCondition | undefined = currentNode.data.config.conditions?.[0];
      const condMatch: boolean = rule ? evaluateStructuredCondition(rule, ctx) : true;
      resolvedOut = JSON.stringify({
        matchedBranch: condMatch ? 'True' : 'False',
        evaluated: condMatch,
      });
      nextEdge =
        outgoing.find(
          (e) =>
            (condMatch && (e.sourceHandle === 'true' || e.label?.toLowerCase() === 'true')) ||
            (!condMatch && (e.sourceHandle === 'false' || e.label?.toLowerCase() === 'false')),
        ) ?? outgoing[0];
    } else if (
      currentNode.type === 'aiIntelligence' &&
      currentNode.data.config.aiOperation === 'Knowledge Base Lookup'
    ) {
      const kbState = useKnowledgeBaseStore.getState();
      const rawExpr =
        currentNode.data.config.kbQueryExpression ??
        '{{incident.severity}} breakdown procedure {{vehicle.registrationNumber}}';
      const resolvedQueryText = resolveSafeVariables(rawExpr, ctx);
      const kbResult = executeSimulatedRetrieval({
        query: {
          id: `RET-WF-${steps}`,
          workspaceId: workflow.workspaceId,
          question: resolvedQueryText,
          knowledgeBaseId: currentNode.data.config.kbId ?? 'All',
          agentId: 'None',
          language: currentNode.data.config.kbLanguageFilter ?? 'All',
          categoryFilter:
            (currentNode.data.config.kbCategoryFilter as 'All' | KnowledgeCategory | undefined) ??
            'All',
          topK: currentNode.data.config.kbTopK ?? 3,
          minScore: 0.25,
          searchStrategy: 'Keyword search',
          publishedOnly: true,
          requireCitations: currentNode.data.config.kbRequireCitations ?? true,
          requestedAt: startTime,
        },
        knowledgeBases: kbState.knowledgeBases,
        documents: kbState.documents,
        chunks: kbState.chunks,
      });

      resolvedOut = JSON.stringify({
        query: resolvedQueryText,
        retrievedDocumentReferences: kbResult.citations.map(
          (c) => `${c.documentTitle} (${c.documentVersion})`,
        ),
        retrievedChunks: kbResult.citations.map((c) => c.chunkId),
        sourceExcerpts: kbResult.citations.map((c) => c.excerpt),
        simulatedRelevanceScores: kbResult.citations.map((c) => c.mockScore),
        retrievalStatus: kbResult.status,
      });

      nextEdge =
        kbResult.status === 'Insufficient Knowledge'
          ? (outgoing.find(
              (e) =>
                e.sourceHandle === 'false' ||
                (e.label?.toLowerCase().includes('no') ?? false) ||
                (e.label?.toLowerCase().includes('fallback') ?? false),
            ) ?? outgoing[0])
          : outgoing[0];
    } else if (currentNode.type === 'notification') {
      const preview = resolveSafeVariables(
        currentNode.data.config.messageTemplate ?? 'Notification drafted.',
        ctx,
      );
      resolvedOut = JSON.stringify({
        channel: currentNode.data.config.channel,
        sentExternally: false,
        preview,
      });
      nextEdge = outgoing[0];
    } else if (
      currentNode.type === 'businessTool' &&
      currentNode.data.config.mcpServerId &&
      currentNode.data.config.mcpToolName
    ) {
      const mcpSrv = useMcpStore
        .getState()
        .servers.find((s) => s.id === currentNode?.data.config.mcpServerId);
      if (mcpSrv) {
        const mcpExec = executeSimulatedMcpTool({
          server: mcpSrv,
          toolName: currentNode.data.config.mcpToolName,
          argumentsJson: JSON.stringify({
            shipment_id: String(ctx['shipment.id'] ?? 'SHP-4812'),
            vehicle_id: String(ctx['vehicle.registrationNumber'] ?? 'KA-01-FB-2041'),
          }),
        });
        resolvedOut = mcpExec.outputJson;
        if (mcpExec.status === 'Blocked Permission' || mcpExec.status === 'Failed (Sim)') {
          failed = true;
        }
      }
      nextEdge = outgoing[0];
    } else if (
      currentNode.type === 'businessTool' &&
      currentNode.data.config.integrationConnectionId
    ) {
      const conn = useIntegrationsStore
        .getState()
        .connections.find((c) => c.id === currentNode?.data.config.integrationConnectionId);
      const apiRes = executeSimulatedApiRequest({
        id: `REQ-WF-${steps}`,
        workspaceId: workflow.workspaceId,
        connectorId: conn?.id ?? 'CONN-101',
        method: currentNode.data.config.apiMethod ?? 'GET',
        endpointPath: currentNode.data.config.apiEndpointPath ?? '/shipments/SHP-4812',
        headersJson: '{"Accept":"application/json"}',
        queryParamsText: '',
        bodyJson: '{}',
        scenarioPreset: '200 Successful',
        requestedAt: startTime,
      });
      resolvedOut = apiRes.bodyJson;
      nextEdge = outgoing[0];
    } else {
      nextEdge = outgoing[0];
    }

    nodeExecutions.push({
      id: `nex-${currentNode.id}-${steps}`,
      nodeId: currentNode.id,
      nodeLabel: currentNode.data.label,
      nodeKind: currentNode.type,
      status: 'Completed',
      attempt: 1,
      startedAt: startTime,
      durationMs: nodeDuration,
      inputJson: sanitizeExecutionJson(triggerPayloadJson),
      outputJson: sanitizeExecutionJson(resolvedOut),
      toolExecutionId: currentNode.type === 'businessTool' ? `TEX-SIM-${steps}` : undefined,
    });

    logs.push({
      id: `log-ok-${steps}`,
      timestamp: startTime,
      nodeId: currentNode.id,
      nodeLabel: currentNode.data.label,
      level: 'info',
      message: `Completed simulated execution for ${currentNode.data.label}.`,
    });

    if (currentNode.type === 'end' || !nextEdge) {
      break;
    }

    currentNode = workflow.nodes.find((n) => n.id === nextEdge.target);
  }

  const endTime = pausedAtApprovalNode ? null : startTime;
  return {
    id: `EXE-WF-${Date.now().toString().slice(-4)}`,
    workspaceId: workflow.workspaceId,
    workflowId: workflow.id,
    workflowName: workflow.name,
    workflowVersion: workflow.currentVersionNumber,
    triggerType: workflow.trigger.type,
    triggerPayloadJson: sanitizeExecutionJson(triggerPayloadJson),
    status: failed ? 'Failed' : pausedAtApprovalNode ? 'Awaiting approval' : 'Completed',
    startTime,
    endTime,
    durationMs: totalDuration,
    executedNodeCount: nodeExecutions.length,
    failedNodeCount: nodeExecutions.filter((n) => n.status === 'Failed').length,
    approvalStatus: pausedAtApprovalNode ? 'Pending' : 'Not required',
    pendingApprovalNodeId: pausedAtApprovalNode?.id ?? null,
    linkedApprovalId,
    linkedIncidentId: isolatedTestRun ? null : 'INC-904',
    linkedShipmentId: String(ctx['shipment.id'] ?? ''),
    nodeExecutions,
    logs,
    isolatedTestRun,
    simulationOutcomeNote: failed
      ? 'Simulation halted on node failure.'
      : pausedAtApprovalNode
        ? `Awaiting human decision at "${pausedAtApprovalNode.data.label}" (${linkedApprovalId}).`
        : 'Simulated workflow completed all branches safely.',
  };
}

export function advancePausedWorkflowExecution(params: {
  execution: WorkflowExecution;
  workflow: Workflow;
  decision: 'Approved' | 'Rejected' | 'Expired';
  actorName: string;
}): WorkflowExecution {
  const { execution, workflow, decision, actorName } = params;
  if (execution.status !== 'Awaiting approval' || !execution.pendingApprovalNodeId) {
    return execution;
  }

  const timeLabel = new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const updatedNodeExecs: NodeExecution[] = execution.nodeExecutions.map((ne) =>
    ne.nodeId === execution.pendingApprovalNodeId
      ? {
          ...ne,
          status: decision === 'Approved' ? 'Completed' : 'Failed',
          outputJson: JSON.stringify({
            approvalId: execution.linkedApprovalId,
            decision,
            actorName,
          }),
          errorMessage:
            decision === 'Approved' ? undefined : `Human gate marked ${decision} by ${actorName}.`,
        }
      : ne,
  );

  const logs: ExecutionLog[] = [
    ...execution.logs,
    {
      id: `log-dec-${Date.now()}`,
      timestamp: timeLabel,
      nodeId: execution.pendingApprovalNodeId,
      nodeLabel: 'Human Approval Gate',
      level: decision === 'Approved' ? 'info' : 'warning',
      message: `Human decision recorded: ${decision} by ${actorName}. Following ${decision.toLowerCase()} branch.`,
    },
  ];

  const outgoing = workflow.edges.filter((e) => e.source === execution.pendingApprovalNodeId);
  const branchEdge =
    decision === 'Approved'
      ? (outgoing.find(
          (e) => e.sourceHandle === 'approved' || e.label?.toLowerCase() === 'approved',
        ) ?? outgoing[0])
      : outgoing.find(
          (e) =>
            e.sourceHandle === 'rejected' || (e.label?.toLowerCase().includes('reject') ?? false),
        );

  let nextNode = branchEdge ? workflow.nodes.find((n) => n.id === branchEdge.target) : undefined;
  let steps = 0;
  const ctx = buildExecutionContextMap(execution.triggerPayloadJson);

  while (nextNode && steps < 15) {
    steps += 1;
    const outPreview =
      nextNode.type === 'notification'
        ? JSON.stringify({
            channel: nextNode.data.config.channel,
            sentExternally: false,
            preview: resolveSafeVariables(nextNode.data.config.messageTemplate ?? '', ctx),
          })
        : nextNode.data.outputPreviewJson;

    updatedNodeExecs.push({
      id: `nex-cont-${nextNode.id}-${steps}`,
      nodeId: nextNode.id,
      nodeLabel: nextNode.data.label,
      nodeKind: nextNode.type,
      status: 'Completed',
      attempt: 1,
      startedAt: timeLabel,
      durationMs: 110,
      inputJson: JSON.stringify({ decision, fromApprovalId: execution.linkedApprovalId }),
      outputJson: sanitizeExecutionJson(outPreview),
    });

    logs.push({
      id: `log-cont-${steps}`,
      timestamp: timeLabel,
      nodeId: nextNode.id,
      nodeLabel: nextNode.data.label,
      level: 'info',
      message: `Executed downstream node "${nextNode.data.label}" cleanly (Simulated).`,
    });

    if (nextNode.type === 'end') break;
    const edge = workflow.edges.find((e) => e.source === nextNode?.id);
    nextNode = edge ? workflow.nodes.find((n) => n.id === edge.target) : undefined;
  }

  return {
    ...execution,
    status: decision === 'Expired' ? 'Failed' : 'Completed',
    endTime: timeLabel,
    durationMs: execution.durationMs + steps * 110,
    executedNodeCount: updatedNodeExecs.length,
    failedNodeCount: updatedNodeExecs.filter((n) => n.status === 'Failed').length,
    approvalStatus: decision,
    pendingApprovalNodeId: null,
    nodeExecutions: updatedNodeExecs,
    logs,
    simulationOutcomeNote:
      decision === 'Approved'
        ? `Approved by ${actorName} and finished downstream simulated actions.`
        : `${decision} by ${actorName}: automated recovery blocked and escalation path executed.`,
  };
}
