import { useState } from 'react';
import { Lock, Play, Terminal } from 'lucide-react';
import { useMCPDiscovery } from '@/hooks/useMCPDiscovery';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function MCPToolTestingPlayground({
  initialServerId,
}: {
  initialServerId?: string;
}): JSX.Element {
  const { workspaceServers, workspaceExecutions, runMcpToolTest } = useMCPDiscovery();

  const starterServer =
    workspaceServers.find((s) => s.id === initialServerId) ?? workspaceServers[0];
  const [selectedServerId, setSelectedServerId] = useState(starterServer?.id ?? '');

  const currentServer =
    workspaceServers.find((s) => s.id === selectedServerId) ?? workspaceServers[0];
  const [selectedToolName, setSelectedToolName] = useState(
    currentServer?.tools[0]?.name ?? 'get_shipment_details',
  );
  const currentTool =
    currentServer?.tools.find((t) => t.name === selectedToolName) ?? currentServer?.tools[0];

  const [argsJson, setArgsJson] = useState(
    currentTool?.sampleInputJson ?? '{\n  "shipment_id": "SHP-4812"\n}',
  );

  const latestExec = workspaceExecutions[0] ?? null;

  const handleServerChange = (nextServerId: string) => {
    setSelectedServerId(nextServerId);
    const nextSrv = workspaceServers.find((s) => s.id === nextServerId);
    const nextFirstTool = nextSrv?.tools[0];
    if (nextFirstTool) {
      setSelectedToolName(nextFirstTool.name);
      setArgsJson(nextFirstTool.sampleInputJson);
    }
  };

  const handleToolChange = (toolName: string) => {
    setSelectedToolName(toolName);
    const found = currentServer?.tools.find((t) => t.name === toolName);
    if (found) setArgsJson(found.sampleInputJson);
  };

  const handleRun = () => {
    if (!currentServer || !currentTool) return;
    runMcpToolTest({
      serverId: currentServer.id,
      toolName: currentTool.name,
      argumentsJson: argsJson,
    });
  };

  return (
    <div className="dark-surface rounded-card border border-navy bg-navy p-5 text-xs text-frost">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-frost/15 pb-3">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-coral" aria-hidden="true" />
          <strong className="font-display text-lg font-semibold text-frost">
            Simulated MCP Tool Testing Playground
          </strong>
        </div>
        <StatusBadge tone="coral">Simulated Tool Execution Only</StatusBadge>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-6">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="text-powder">Mock MCP Server</span>
              <select
                aria-label="Select mock MCP server"
                value={currentServer?.id ?? ''}
                onChange={(e) => handleServerChange(e.target.value)}
                className="w-full rounded-xl border border-frost/20 bg-navy-mid px-3 py-2 text-frost"
              >
                {workspaceServers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-powder">Discovered MCP Tool</span>
              <select
                aria-label="Select MCP tool"
                value={currentTool?.name ?? ''}
                onChange={(e) => handleToolChange(e.target.value)}
                className="w-full rounded-xl border border-frost/20 bg-navy-mid px-3 py-2 font-mono text-frost"
              >
                {(currentServer?.tools ?? []).map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name} ({t.enabled ? 'Enabled' : 'Disabled'})
                  </option>
                ))}
              </select>
            </label>
          </div>

          {currentTool ? (
            <div className="space-y-1.5 rounded-xl border border-frost/15 bg-surface/5 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-bold text-powder">
                  Permissions: {currentTool.permissionRequirements.join(', ')}
                </span>
                {currentTool.requiresApproval ? (
                  <span className="inline-flex items-center gap-1 rounded bg-coral/20 px-2 py-0.5 text-[10px] font-bold text-coral">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    Mandatory Approval Gate
                  </span>
                ) : null}
              </div>
              <p className="text-frost/80">{currentTool.description}</p>
            </div>
          ) : null}

          <label className="block space-y-1">
            <span className="text-powder">Demonstration JSON Arguments</span>
            <textarea
              rows={5}
              aria-label="MCP tool JSON arguments"
              value={argsJson}
              onChange={(e) => setArgsJson(e.target.value)}
              className="w-full rounded-xl border border-frost/20 bg-navy-mid p-3 font-mono text-[11px] text-frost"
            />
          </label>

          <button
            type="button"
            onClick={handleRun}
            className="inline-flex items-center gap-1.5 rounded-xl bg-coral px-4 py-2 font-bold text-navy hover:opacity-95"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            Execute Simulated MCP Tool
          </button>
        </div>

        <div className="space-y-3 rounded-2xl border border-frost/15 bg-navy-mid/60 p-4 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-frost/15 pb-2">
            <strong className="font-display text-base font-semibold text-frost">
              Simulated Execution Output
            </strong>
            {latestExec ? (
              <StatusBadge
                tone={
                  latestExec.status === 'Completed (Sim)'
                    ? 'success'
                    : latestExec.status === 'Awaiting approval'
                      ? 'powder'
                      : 'coral'
                }
              >
                {latestExec.status} ({latestExec.durationMs}ms)
              </StatusBadge>
            ) : null}
          </div>

          {latestExec ? (
            <>
              {latestExec.errorMessage ? (
                <p
                  role="alert"
                  className="rounded-xl border border-coral bg-coral/15 p-2.5 font-semibold text-coral"
                >
                  {latestExec.errorMessage}
                </p>
              ) : null}

              <pre className="max-h-64 overflow-auto rounded-xl border border-frost/10 bg-navy p-3 font-mono text-[11px] text-frost">
                {latestExec.outputJson}
              </pre>
            </>
          ) : (
            <p className="text-powder">
              Run a simulated MCP tool call to inspect structured results.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
