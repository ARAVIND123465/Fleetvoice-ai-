import type { MCPServer, MCPToolExecution } from '@/types/mcp.types';
import { redactSensitiveFieldsJson } from './mockIntegration.service';

export function executeSimulatedMcpTool(params: {
  server: MCPServer;
  toolName: string;
  argumentsJson: string;
}): MCPToolExecution {
  const { server, toolName, argumentsJson } = params;
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const tool = server.tools.find((t) => t.name === toolName);

  if (!tool) {
    return {
      id: `MCPE-${Date.now().toString().slice(-4)}`,
      workspaceId: server.workspaceId,
      serverId: server.id,
      toolName,
      argumentsJson,
      status: 'Failed (Sim)',
      durationMs: 32,
      outputJson: '{"error":"UNKNOWN_MCP_TOOL"}',
      errorMessage: `Tool "${toolName}" does not exist on mock server ${server.name}.`,
      executedAt: now,
    };
  }

  // Enforce human review & explicit enablement before any MCP tool runs
  if (!tool.enabled || !tool.reviewedByHuman) {
    return {
      id: `MCPE-${Date.now().toString().slice(-4)}`,
      workspaceId: server.workspaceId,
      serverId: server.id,
      toolName,
      argumentsJson: redactSensitiveFieldsJson(argumentsJson),
      status: 'Blocked Permission',
      durationMs: 18,
      outputJson: JSON.stringify(
        {
          blocked: true,
          reason: 'Least-privilege enforcement: Tool is disabled or awaiting administrator review.',
          source: 'simulation',
        },
        null,
        2,
      ),
      errorMessage: `Permission Blocked: Enable and review MCP tool "${tool.name}" before execution.`,
      executedAt: now,
    };
  }

  let parsedArgs: Record<string, unknown> = {};
  try {
    const raw: unknown = JSON.parse(argumentsJson || '{}');
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new Error('Arguments must be a JSON object.');
    }
    parsedArgs = raw as Record<string, unknown>;
  } catch (err) {
    return {
      id: `MCPE-${Date.now().toString().slice(-4)}`,
      workspaceId: server.workspaceId,
      serverId: server.id,
      toolName,
      argumentsJson,
      status: 'Failed (Sim)',
      durationMs: 24,
      outputJson: '{"error":"INVALID_ARGUMENTS_JSON"}',
      errorMessage: err instanceof Error ? err.message : 'Malformed JSON arguments.',
      executedAt: now,
    };
  }

  // Validate required arguments defined in tool schema
  try {
    const schema = JSON.parse(tool.inputSchemaJson) as { required?: string[] };
    for (const reqKey of schema.required ?? []) {
      const val = parsedArgs[reqKey];
      if (val === undefined || val === null || String(val).trim() === '') {
        return {
          id: `MCPE-${Date.now().toString().slice(-4)}`,
          workspaceId: server.workspaceId,
          serverId: server.id,
          toolName,
          argumentsJson: redactSensitiveFieldsJson(argumentsJson),
          status: 'Failed (Sim)',
          durationMs: 28,
          outputJson: JSON.stringify(
            { error: 'MISSING_REQUIRED_ARGUMENT', field: reqKey },
            null,
            2,
          ),
          errorMessage: `Argument validation failed: required field "${reqKey}" is missing.`,
          executedAt: now,
        };
      }
    }
  } catch {
    // Ignore malformed fixture schema
  }

  // Sensitive actions cannot execute silently — require human approval
  if (tool.requiresApproval) {
    const aprId = `APR-MCP-${Date.now().toString().slice(-3)}`;
    return {
      id: `MCPE-${Date.now().toString().slice(-4)}`,
      workspaceId: server.workspaceId,
      serverId: server.id,
      toolName,
      argumentsJson: redactSensitiveFieldsJson(argumentsJson),
      status: 'Awaiting approval',
      durationMs: 96,
      linkedApprovalId: aprId,
      outputJson: JSON.stringify(
        {
          status: 'Awaiting human approval',
          approvalId: aprId,
          tool: tool.name,
          riskClassification: tool.riskClassification,
          source: 'simulation',
        },
        null,
        2,
      ),
      executedAt: now,
    };
  }

  // Safe fixture response (with Section 23 exact payload support for get_shipment_details)
  if (tool.name === 'get_shipment_details') {
    const requestedId = String(parsedArgs['shipment_id'] ?? 'SHP-4812');
    return {
      id: `MCPE-${Date.now().toString().slice(-4)}`,
      workspaceId: server.workspaceId,
      serverId: server.id,
      toolName,
      argumentsJson: redactSensitiveFieldsJson(argumentsJson),
      status: 'Completed (Sim)',
      durationMs: 112,
      outputJson: JSON.stringify(
        {
          shipment_id: requestedId,
          status: 'delayed',
          vehicle_id: 'VEH-1024',
          incident_id: 'INC-1024',
          source: 'simulation',
        },
        null,
        2,
      ),
      executedAt: now,
    };
  }

  return {
    id: `MCPE-${Date.now().toString().slice(-4)}`,
    workspaceId: server.workspaceId,
    serverId: server.id,
    toolName,
    argumentsJson: redactSensitiveFieldsJson(argumentsJson),
    status: 'Completed (Sim)',
    durationMs: 108,
    outputJson: tool.sampleOutputJson,
    executedAt: now,
  };
}
