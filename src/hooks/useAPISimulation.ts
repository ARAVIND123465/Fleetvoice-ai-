import { useMemo } from 'react';
import type { ApiRequestPlaygroundValues } from '@/schemas/apiConnector.schema';
import { useIntegrationsStore } from '@/stores/integrations.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

export function useAPISimulation() {
  const workspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const apiConnectors = useIntegrationsStore((s) => s.apiConnectors);
  const apiHistory = useIntegrationsStore((s) => s.apiHistory);
  const lastApiResponse = useIntegrationsStore((s) => s.lastApiResponse);
  const createCustomApiConnector = useIntegrationsStore((s) => s.createCustomApiConnector);
  const runApiPlaygroundRequest = useIntegrationsStore((s) => s.runApiPlaygroundRequest);

  const workspaceConnectors = useMemo(
    () => apiConnectors.filter((c) => c.workspaceId === workspaceId),
    [apiConnectors, workspaceId],
  );

  const executePlayground = (values: ApiRequestPlaygroundValues) => {
    const connector = workspaceConnectors.find((c) => c.id === values.connectorId);
    return runApiPlaygroundRequest(connector, {
      id: `REQ-${Date.now().toString().slice(-4)}`,
      workspaceId,
      connectorId: values.connectorId,
      method: values.method,
      endpointPath: values.endpointPath,
      headersJson: values.headersJson,
      queryParamsText: values.queryParamsText,
      bodyJson: values.bodyJson,
      scenarioPreset: values.scenarioPreset,
      requestedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
  };

  return {
    workspaceId,
    workspaceConnectors,
    apiHistory,
    lastApiResponse,
    createCustomApiConnector,
    executePlayground,
  };
}
