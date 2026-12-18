import { useMemo } from 'react';
import { useMcpStore } from '@/stores/mcp.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

export function useMCPDiscovery(serverId?: string) {
  const workspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const servers = useMcpStore((s) => s.servers);
  const executions = useMcpStore((s) => s.executions);
  const discoverSimulatedTools = useMcpStore((s) => s.discoverSimulatedTools);
  const toggleToolPermission = useMcpStore((s) => s.toggleToolPermission);
  const testMcpServerConnection = useMcpStore((s) => s.testMcpServerConnection);
  const runMcpToolTest = useMcpStore((s) => s.runMcpToolTest);

  const workspaceServers = useMemo(
    () => servers.filter((s) => s.workspaceId === workspaceId),
    [servers, workspaceId],
  );

  const server = useMemo(
    () => (serverId ? (workspaceServers.find((s) => s.id === serverId) ?? null) : null),
    [workspaceServers, serverId],
  );

  const workspaceExecutions = useMemo(
    () => executions.filter((e) => e.workspaceId === workspaceId),
    [executions, workspaceId],
  );

  return {
    workspaceId,
    workspaceServers,
    server,
    workspaceExecutions,
    discoverSimulatedTools,
    toggleToolPermission,
    testMcpServerConnection,
    runMcpToolTest,
  };
}
