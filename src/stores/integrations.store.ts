import { create } from 'zustand';
import { INITIAL_API_CONNECTORS } from '@/data/apiResponses.mock';
import {
  INITIAL_CONNECTIONS,
  INITIAL_INTEGRATION_LOGS,
  INITIAL_SYNC_JOBS,
} from '@/data/connections.mock';
import { INTEGRATION_CATALOG } from '@/data/integrations.mock';
import type { CustomApiConnectorValues } from '@/schemas/apiConnector.schema';
import type { DataMappingRowValues, IntegrationSetupValues } from '@/schemas/integration.schema';
import { executeSimulatedApiRequest } from '@/services/mockAPI.service';
import {
  redactSensitiveFieldsJson,
  simulateConnectionHealthCheck,
} from '@/services/mockIntegration.service';
import type { APIConnector, APIRequest, APIResponse } from '@/types/apiConnector.types';
import type {
  DataMapping,
  IntegrationConnection,
  IntegrationLog,
  SynchronizationConfiguration,
  SynchronizationJob,
} from '@/types/integration.types';

function cloneConnections(): IntegrationConnection[] {
  return INITIAL_CONNECTIONS.map((c) => ({
    ...c,
    allowedRoles: [...c.allowedRoles],
    connectedAgentIds: [...c.connectedAgentIds],
    connectedWorkflowIds: [...c.connectedWorkflowIds],
    connectedKnowledgeBaseIds: [...c.connectedKnowledgeBaseIds],
    allowedToolIds: [...c.allowedToolIds],
    authConfig: {
      ...c.authConfig,
      oauthScopes: [...c.authConfig.oauthScopes],
    },
    dataMappings: c.dataMappings.map((m) => ({ ...m })),
    syncConfig: { ...c.syncConfig },
    health: {
      ...c.health,
      warnings: [...c.health.warnings],
    },
  }));
}

export interface IntegrationsStoreState {
  connections: IntegrationConnection[];
  syncJobs: SynchronizationJob[];
  logs: IntegrationLog[];
  apiConnectors: APIConnector[];
  apiHistory: APIResponse[];
  lastApiResponse: APIResponse | null;

  createConnectionFromWizard: (
    workspaceId: string,
    values: IntegrationSetupValues,
    ownerName: string,
  ) => IntegrationConnection;

  updateConnectionSettings: (
    connectionId: string,
    patch: Partial<
      Pick<
        IntegrationConnection,
        | 'connectionName'
        | 'environment'
        | 'readOnlyMode'
        | 'requireApprovalForWrites'
        | 'timeoutMs'
        | 'maxRetries'
        | 'allowedRoles'
        | 'connectedAgentIds'
        | 'connectedWorkflowIds'
        | 'connectedKnowledgeBaseIds'
        | 'allowedToolIds'
      >
    >,
  ) => void;

  pauseConnection: (connectionId: string) => void;
  resumeConnection: (connectionId: string) => void;
  testConnectionHealth: (connectionId: string) => IntegrationConnection | null;

  disconnectConnection: (connectionId: string) => { ok: boolean; warning?: string };

  addDataMapping: (connectionId: string, row: DataMappingRowValues) => void;
  removeDataMapping: (connectionId: string, mappingId: string) => void;

  updateSyncConfig: (connectionId: string, syncConfig: SynchronizationConfiguration) => void;
  runSyncPreview: (connectionId: string) => SynchronizationJob | null;

  createCustomApiConnector: (
    workspaceId: string,
    values: CustomApiConnectorValues,
    actorName: string,
  ) => APIConnector;

  runApiPlaygroundRequest: (
    connector: APIConnector | undefined,
    request: APIRequest,
  ) => APIResponse;

  appendLog: (log: IntegrationLog) => void;
  resetIntegrationsStore: () => void;
}

export const useIntegrationsStore = create<IntegrationsStoreState>((set, get) => ({
  connections: cloneConnections(),
  syncJobs: INITIAL_SYNC_JOBS.map((j) => ({ ...j })),
  logs: INITIAL_INTEGRATION_LOGS.map((l) => ({ ...l })),
  apiConnectors: INITIAL_API_CONNECTORS.map((a) => ({
    ...a,
    endpoints: a.endpoints.map((ep) => ({
      ...ep,
      headers: ep.headers.map((h) => ({ ...h })),
      queryParams: ep.queryParams.map((q) => ({ ...q })),
      pathParams: ep.pathParams.map((p) => ({ ...p })),
    })),
  })),
  apiHistory: [],
  lastApiResponse: null,

  createConnectionFromWizard: (workspaceId, values, ownerName) => {
    const catalogItem = INTEGRATION_CATALOG.find((i) => i.id === values.integrationId);
    const id = `CONN-${Math.floor(400 + Math.random() * 590)}`;
    const today = 'Just now (Simulated)';

    const created: IntegrationConnection = {
      id,
      workspaceId,
      integrationId: values.integrationId,
      integrationName: catalogItem?.name ?? values.integrationId,
      connectionName: values.connectionName.trim(),
      category: values.category,
      environment: values.environment,
      status: 'Simulated connected',
      owner: ownerName,
      allowedRoles: ['Organization Owner', 'Organization Admin', 'Operations Manager'],
      connectedAgentIds: [],
      connectedWorkflowIds: [],
      connectedKnowledgeBaseIds: [],
      allowedToolIds: values.readOnlyMode ? ['get_shipment_details'] : [...values.selectedScopes],
      readOnlyMode: values.readOnlyMode,
      requireApprovalForWrites: values.requireApprovalForWrites,
      timeoutMs: values.timeoutMs,
      maxRetries: values.maxRetries,
      authConfig: {
        method: values.authMethod,
        headerOrParamName:
          values.authMethod === 'Bearer Token'
            ? 'Authorization'
            : values.authMethod === 'API Key'
              ? 'X-API-Key-Ref'
              : 'Managed Header',
        placeholderMask: '[MANAGED_BY_BACKEND_VAULT]',
        storageNotice: 'Planned Backend Vault Encryption (Never stored in browser)',
        rotationIntervalDays: 90,
        authorizationStatus:
          values.authMethod === 'None' ? 'No Auth Required' : 'Simulated Authorized',
        oauthScopes: [...values.selectedScopes],
      },
      dataMappings: [],
      syncConfig: {
        mode: values.syncMode,
        targetEntity: values.targetEntity,
        direction: 'Inbound Preview',
        intervalMinutes: 30,
        conflictResolution: 'Manual review before overwrite',
        duplicateHandling: 'Skip duplicates',
        lastSimulatedSync: today,
        nextSyncPreview: 'On manual preview run',
      },
      health: {
        state: 'Healthy',
        lastHealthCheck: today,
        simulatedLatencyMs: 118,
        successRatePct: 100,
        failureRatePct: 0,
        recentErrorCount: 0,
        warnings: [],
      },
      lastModified: today,
    };

    set((state) => ({
      connections: [created, ...state.connections],
      logs: [
        {
          id: `LOG-INT-${Date.now().toString().slice(-4)}`,
          workspaceId,
          integrationId: created.integrationId,
          connectionId: created.id,
          connectionName: created.connectionName,
          operationType: 'Health Check',
          relatedEntity: created.id,
          timestamp: today,
          durationMs: 118,
          responseStatus: 200,
          retryCount: 0,
          status: 'Succeeded',
          sanitizedRequestJson: '{"setupWizard":"validated"}',
          sanitizedResponseJson: '{"status":"Simulated connected"}',
        },
        ...state.logs,
      ],
    }));

    return created;
  },

  updateConnectionSettings: (connectionId, patch) => {
    set((state) => ({
      connections: state.connections.map((c) =>
        c.id === connectionId ? { ...c, ...patch, lastModified: 'Just now (Simulated)' } : c,
      ),
    }));
  },

  pauseConnection: (connectionId) => {
    set((state) => ({
      connections: state.connections.map((c) =>
        c.id === connectionId
          ? {
              ...c,
              status: 'Paused',
              health: { ...c.health, state: 'Paused', simulatedLatencyMs: 0 },
              lastModified: 'Just now (Simulated)',
            }
          : c,
      ),
    }));
  },

  resumeConnection: (connectionId) => {
    set((state) => ({
      connections: state.connections.map((c) =>
        c.id === connectionId
          ? {
              ...c,
              status: 'Simulated connected',
              health: {
                ...c.health,
                state: 'Healthy',
                lastHealthCheck: 'Resumed (Simulated)',
                simulatedLatencyMs: 112,
              },
              lastModified: 'Just now (Simulated)',
            }
          : c,
      ),
    }));
  },

  testConnectionHealth: (connectionId) => {
    const target = get().connections.find((c) => c.id === connectionId);
    if (!target) return null;
    const nextHealth = simulateConnectionHealthCheck(target);
    const updated: IntegrationConnection = {
      ...target,
      health: nextHealth,
      lastModified: 'Just now (Simulated)',
    };

    set((state) => ({
      connections: state.connections.map((c) => (c.id === connectionId ? updated : c)),
      logs: [
        {
          id: `LOG-INT-${Date.now().toString().slice(-4)}`,
          workspaceId: target.workspaceId,
          integrationId: target.integrationId,
          connectionId: target.id,
          connectionName: target.connectionName,
          operationType: 'Health Check',
          relatedEntity: target.id,
          timestamp: 'Just now (Simulated)',
          durationMs: nextHealth.simulatedLatencyMs,
          responseStatus: nextHealth.state === 'Healthy' ? 200 : 503,
          retryCount: 0,
          status: nextHealth.state === 'Healthy' ? 'Succeeded' : 'Degraded',
          sanitizedRequestJson: '{"healthPing":true}',
          sanitizedResponseJson: JSON.stringify(nextHealth),
        },
        ...state.logs,
      ],
    }));

    return updated;
  },

  disconnectConnection: (connectionId) => {
    const target = get().connections.find((c) => c.id === connectionId);
    if (!target) return { ok: false, warning: 'Connection not found.' };

    const depCount = target.connectedAgentIds.length + target.connectedWorkflowIds.length;
    set((state) => ({
      connections: state.connections.map((c) =>
        c.id === connectionId
          ? {
              ...c,
              status: 'Simulated disconnected',
              health: {
                ...c.health,
                state: 'Unavailable',
                simulatedLatencyMs: 0,
                warnings: ['Disconnected in simulation workbench.'],
              },
              lastModified: 'Just now (Simulated)',
            }
          : c,
      ),
    }));

    return {
      ok: true,
      warning:
        depCount > 0
          ? `Disconnected ${target.connectionName}; update ${target.connectedAgentIds.length} Voice Agent(s) and ${target.connectedWorkflowIds.length} Workflow(s) before reactivation.`
          : undefined,
    };
  },

  addDataMapping: (connectionId, row) => {
    const newRow: DataMapping = {
      id: `map-${Date.now().toString().slice(-4)}`,
      connectionId,
      ...row,
    };
    set((state) => ({
      connections: state.connections.map((c) =>
        c.id === connectionId
          ? {
              ...c,
              dataMappings: [...c.dataMappings, newRow],
              lastModified: 'Just now (Simulated)',
            }
          : c,
      ),
    }));
  },

  removeDataMapping: (connectionId, mappingId) => {
    set((state) => ({
      connections: state.connections.map((c) =>
        c.id === connectionId
          ? {
              ...c,
              dataMappings: c.dataMappings.filter((m) => m.id !== mappingId),
              lastModified: 'Just now (Simulated)',
            }
          : c,
      ),
    }));
  },

  updateSyncConfig: (connectionId, syncConfig) => {
    set((state) => ({
      connections: state.connections.map((c) =>
        c.id === connectionId
          ? { ...c, syncConfig: { ...syncConfig }, lastModified: 'Just now (Simulated)' }
          : c,
      ),
    }));
  },

  runSyncPreview: (connectionId) => {
    const conn = get().connections.find((c) => c.id === connectionId);
    if (!conn) return null;

    const job: SynchronizationJob = {
      id: `SYNC-${Date.now().toString().slice(-4)}`,
      workspaceId: conn.workspaceId,
      connectionId: conn.id,
      targetEntity: conn.syncConfig.targetEntity,
      previewChangesCount: Math.max(2, conn.dataMappings.length),
      conflictsDetectedCount:
        conn.syncConfig.conflictResolution === 'Manual review before overwrite' ? 1 : 0,
      appliedWithoutApproval: false,
      status: 'Preview Ready',
      executedAt: 'Just now (Simulated)',
      summary: `Preview staged for ${conn.syncConfig.targetEntity} without overwriting verified workspace records.`,
    };

    set((state) => ({
      syncJobs: [job, ...state.syncJobs],
      connections: state.connections.map((c) =>
        c.id === connectionId
          ? {
              ...c,
              syncConfig: { ...c.syncConfig, lastSimulatedSync: 'Just now (Preview)' },
            }
          : c,
      ),
    }));
    return job;
  },

  createCustomApiConnector: (workspaceId, values, actorName) => {
    const created: APIConnector = {
      id: `API-${Math.floor(400 + Math.random() * 590)}`,
      workspaceId,
      name: values.name.trim(),
      baseUrlPlaceholder: values.baseUrlPlaceholder.trim(),
      authMethod: values.authMethod,
      timeoutMs: values.timeoutMs,
      maxRetries: values.maxRetries,
      createdBy: actorName,
      lastUpdated: 'Just now (Simulated)',
      endpoints: [
        {
          id: `ep-${Date.now().toString().slice(-4)}`,
          name: `${values.method} ${values.endpointPath}`,
          method: values.method,
          path: values.endpointPath.trim(),
          description: 'Custom REST endpoint definition (Frontend simulation only).',
          headers: [{ key: 'Content-Type', value: 'application/json' }],
          queryParams: [],
          pathParams: [],
          sampleRequestBodyJson: values.sampleRequestBodyJson || '{}',
          expectedResponseSchemaJson: '{"ok":true,"simulated":true}',
          defaultPreset: '200 Successful',
        },
      ],
    };

    set((state) => ({
      apiConnectors: [created, ...state.apiConnectors],
    }));
    return created;
  },

  runApiPlaygroundRequest: (connector, request) => {
    const response = executeSimulatedApiRequest(request);
    const log: IntegrationLog = {
      id: `LOG-API-${Date.now().toString().slice(-4)}`,
      workspaceId: request.workspaceId,
      integrationId: connector?.id ?? 'int-rest-builder',
      connectionId: request.connectorId,
      connectionName: connector?.name ?? 'Custom REST Connector',
      operationType: 'REST Call',
      relatedEntity: `${request.method} ${request.endpointPath}`,
      timestamp: request.requestedAt,
      durationMs: response.simulatedLatencyMs,
      responseStatus: response.statusCode,
      retryCount: 0,
      status: response.statusCode >= 200 && response.statusCode < 300 ? 'Succeeded' : 'Failed',
      sanitizedRequestJson: redactSensitiveFieldsJson(request.bodyJson || '{}'),
      sanitizedResponseJson: response.bodyJson,
      errorDetail: response.validationError,
    };

    set((state) => ({
      lastApiResponse: response,
      apiHistory: [response, ...state.apiHistory].slice(0, 30),
      logs: [log, ...state.logs],
    }));
    return response;
  },

  appendLog: (log) => set((state) => ({ logs: [log, ...state.logs] })),

  resetIntegrationsStore: () =>
    set({
      connections: cloneConnections(),
      syncJobs: INITIAL_SYNC_JOBS.map((j) => ({ ...j })),
      logs: INITIAL_INTEGRATION_LOGS.map((l) => ({ ...l })),
      apiConnectors: INITIAL_API_CONNECTORS.map((a) => ({
        ...a,
        endpoints: a.endpoints.map((ep) => ({
          ...ep,
          headers: ep.headers.map((h) => ({ ...h })),
          queryParams: ep.queryParams.map((q) => ({ ...q })),
          pathParams: ep.pathParams.map((p) => ({ ...p })),
        })),
      })),
      apiHistory: [],
      lastApiResponse: null,
    }),
}));
