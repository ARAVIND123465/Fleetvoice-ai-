import { useMemo } from 'react';
import { useIntegrationsStore } from '@/stores/integrations.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

export function useIntegrationConnection(connectionId?: string) {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const connections = useIntegrationsStore((s) => s.connections);
  const pauseConnection = useIntegrationsStore((s) => s.pauseConnection);
  const resumeConnection = useIntegrationsStore((s) => s.resumeConnection);
  const testConnectionHealth = useIntegrationsStore((s) => s.testConnectionHealth);
  const disconnectConnection = useIntegrationsStore((s) => s.disconnectConnection);

  const workspaceConnections = useMemo(
    () => connections.filter((c) => c.workspaceId === activeWorkspace.id),
    [connections, activeWorkspace.id],
  );

  const connection = useMemo(
    () => (connectionId ? (workspaceConnections.find((c) => c.id === connectionId) ?? null) : null),
    [workspaceConnections, connectionId],
  );

  return {
    workspaceId: activeWorkspace.id,
    workspaceConnections,
    connection,
    pauseConnection,
    resumeConnection,
    testConnectionHealth,
    disconnectConnection,
  };
}
