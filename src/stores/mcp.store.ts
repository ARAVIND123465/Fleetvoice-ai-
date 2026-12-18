import { create } from 'zustand';
import { INITIAL_MCP_EXECUTIONS, INITIAL_MCP_SERVERS } from '@/data/mcpServers.mock';
import type { McpServerValues } from '@/schemas/mcp.schema';
import { executeSimulatedMcpTool } from '@/services/mockMCP.service';
import type { MCPServer, MCPTool, MCPToolExecution } from '@/types/mcp.types';

function cloneServers(): MCPServer[] {
  return INITIAL_MCP_SERVERS.map((s) => ({
    ...s,
    capabilitiesEnabled: { ...s.capabilitiesEnabled },
    connectedAgentIds: [...s.connectedAgentIds],
    connectedWorkflowIds: [...s.connectedWorkflowIds],
    tools: s.tools.map((t) => ({ ...t, permissionRequirements: [...t.permissionRequirements] })),
    resources: s.resources.map((r) => ({ ...r })),
    prompts: s.prompts.map((p) => ({
      ...p,
      requiredArgs: [...p.requiredArgs],
      optionalArgs: [...p.optionalArgs],
    })),
  }));
}

export interface McpStoreState {
  servers: MCPServer[];
  executions: MCPToolExecution[];

  createMcpServer: (workspaceId: string, values: McpServerValues) => MCPServer;
  updateMcpServerStatus: (serverId: string, status: MCPServer['status']) => void;
  removeMcpServer: (serverId: string) => void;

  discoverSimulatedTools: (serverId: string) => MCPTool[];
  toggleToolPermission: (serverId: string, toolId: string) => void;
  testMcpServerConnection: (serverId: string) => { ok: boolean; latencyMs: number };

  runMcpToolTest: (params: {
    serverId: string;
    toolName: string;
    argumentsJson: string;
  }) => MCPToolExecution | null;

  resetMcpStore: () => void;
}

export const useMcpStore = create<McpStoreState>((set, get) => ({
  servers: cloneServers(),
  executions: INITIAL_MCP_EXECUTIONS.map((e) => ({ ...e })),

  createMcpServer: (workspaceId, values) => {
    const id = `MCP-${Math.floor(400 + Math.random() * 590)}`;
    const defaultUnreviewedTool: MCPTool = {
      id: `mcpt-new-${Date.now().toString().slice(-3)}`,
      serverId: id,
      name: 'get_shipment_details',
      description: 'Discovered read-only lookup capability (Disabled until reviewed).',
      inputSchemaJson:
        '{ "type": "object", "required": ["shipment_id"], "properties": { "shipment_id": { "type": "string" } } }',
      expectedOutputSchemaJson: '{ "shipment_id": "string", "status": "string" }',
      sampleInputJson: '{\n  "shipment_id": "SHP-4812"\n}',
      sampleOutputJson:
        '{\n  "shipment_id": "SHP-4812",\n  "status": "delayed",\n  "source": "simulation"\n}',
      permissionRequirements: ['read:operations'],
      riskClassification: 'Low (Read-Only)',
      requiresApproval: false,
      enabled: false,
      reviewedByHuman: false,
    };

    const created: MCPServer = {
      id,
      workspaceId,
      name: values.name.trim(),
      description: values.description.trim(),
      endpointPlaceholder: values.endpointPlaceholder.trim(),
      transport: values.transport,
      authPreference: values.authPreference,
      connectionTimeoutMs: values.connectionTimeoutMs,
      requestTimeoutMs: values.requestTimeoutMs,
      maxRetries: values.maxRetries,
      status: 'Planned preview',
      capabilitiesEnabled: {
        tools: values.enableTools,
        resources: values.enableResources,
        prompts: values.enablePrompts,
      },
      connectedAgentIds: [],
      connectedWorkflowIds: [],
      tools: values.enableTools ? [defaultUnreviewedTool] : [],
      resources: [],
      prompts: [],
      lastDiscoveredAt: 'Just now (Simulated Discovery)',
    };

    set((state) => ({ servers: [created, ...state.servers] }));
    return created;
  },

  updateMcpServerStatus: (serverId, status) => {
    set((state) => ({
      servers: state.servers.map((s) => (s.id === serverId ? { ...s, status } : s)),
    }));
  },

  removeMcpServer: (serverId) => {
    set((state) => ({
      servers: state.servers.filter((s) => s.id !== serverId),
    }));
  },

  discoverSimulatedTools: (serverId) => {
    const srv = get().servers.find((s) => s.id === serverId);
    if (!srv) return [];

    // Newly discovered tools MUST default to disabled & unreviewed (least privilege)
    const discoveredTool: MCPTool = {
      id: `mcpt-disc-${Date.now().toString().slice(-4)}`,
      serverId,
      name: `discovered_dock_reassignment_${srv.tools.length + 1}`,
      description:
        'Newly discovered capability awaiting administrator security review before enablement.',
      inputSchemaJson: '{ "type": "object", "required": ["depot_id"] }',
      expectedOutputSchemaJson: '{ "approvalRequired": true }',
      sampleInputJson: '{\n  "depot_id": "HOSUR-GATE-B"\n}',
      sampleOutputJson: '{"approvalRequired":true,"source":"simulation"}',
      permissionRequirements: ['request:approval'],
      riskClassification: 'High (Approval Mandatory)',
      requiresApproval: true,
      enabled: false,
      reviewedByHuman: false,
    };

    set((state) => ({
      servers: state.servers.map((s) =>
        s.id === serverId
          ? {
              ...s,
              tools: [...s.tools, discoveredTool],
              lastDiscoveredAt: 'Just now (Simulated Discovery)',
            }
          : s,
      ),
    }));

    return [discoveredTool];
  },

  toggleToolPermission: (serverId, toolId) => {
    set((state) => ({
      servers: state.servers.map((s) =>
        s.id === serverId
          ? {
              ...s,
              tools: s.tools.map((t) =>
                t.id === toolId ? { ...t, enabled: !t.enabled, reviewedByHuman: true } : t,
              ),
            }
          : s,
      ),
    }));
  },

  testMcpServerConnection: (serverId) => {
    set((state) => ({
      servers: state.servers.map((s) =>
        s.id === serverId ? { ...s, status: 'Simulated connected' } : s,
      ),
    }));
    return { ok: true, latencyMs: 114 };
  },

  runMcpToolTest: ({ serverId, toolName, argumentsJson }) => {
    const server = get().servers.find((s) => s.id === serverId);
    if (!server) return null;

    const execution = executeSimulatedMcpTool({ server, toolName, argumentsJson });
    set((state) => ({
      executions: [execution, ...state.executions].slice(0, 30),
    }));
    return execution;
  },

  resetMcpStore: () =>
    set({
      servers: cloneServers(),
      executions: INITIAL_MCP_EXECUTIONS.map((e) => ({ ...e })),
    }),
}));
