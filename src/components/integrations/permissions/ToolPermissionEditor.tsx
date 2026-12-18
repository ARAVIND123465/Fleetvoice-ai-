import { ShieldCheck } from 'lucide-react';
import { BUSINESS_TOOLS_REGISTRY } from '@/data/businessTools.mock';
import type { IntegrationConnection } from '@/types/integration.types';

interface ToolPermissionEditorProps {
  connection: IntegrationConnection;
  availableAgents: ReadonlyArray<{ id: string; name: string }>;
  onUpdatePermissions: (
    patch: Partial<
      Pick<
        IntegrationConnection,
        'readOnlyMode' | 'requireApprovalForWrites' | 'connectedAgentIds' | 'allowedToolIds'
      >
    >,
  ) => void;
}

export function ToolPermissionEditor({
  connection,
  availableAgents,
  onUpdatePermissions,
}: ToolPermissionEditorProps): JSX.Element {
  const toggleAgent = (agentId: string) => {
    const exists = connection.connectedAgentIds.includes(agentId);
    onUpdatePermissions({
      connectedAgentIds: exists
        ? connection.connectedAgentIds.filter((a) => a !== agentId)
        : [...connection.connectedAgentIds, agentId],
    });
  };

  const toggleTool = (toolId: string) => {
    const exists = connection.allowedToolIds.includes(toolId);
    onUpdatePermissions({
      allowedToolIds: exists
        ? connection.allowedToolIds.filter((t) => t !== toolId)
        : [...connection.allowedToolIds, toolId],
    });
  };

  return (
    <section className="fv-card space-y-4 p-5 text-xs">
      <div className="flex items-center gap-2 border-b border-navy/10 pb-3">
        <ShieldCheck className="h-4 w-4 text-coral-deep" aria-hidden="true" />
        <strong className="font-display text-base font-semibold text-navy">
          Integration Security &amp; Least-Privilege Controls
        </strong>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex items-center gap-2 rounded-xl border border-navy/10 bg-frost/65 p-3 font-semibold text-navy">
          <input
            type="checkbox"
            checked={connection.readOnlyMode}
            onChange={(e) => onUpdatePermissions({ readOnlyMode: e.target.checked })}
            className="accent-coral"
          />
          Enforce Read-Only Access Mode
        </label>
        <label className="flex items-center gap-2 rounded-xl border border-navy/10 bg-frost/65 p-3 font-semibold text-navy">
          <input
            type="checkbox"
            checked={connection.requireApprovalForWrites}
            onChange={(e) => onUpdatePermissions({ requireApprovalForWrites: e.target.checked })}
            className="accent-coral"
          />
          Require Mandatory Approval for Write Actions
        </label>
      </div>

      <div className="space-y-2">
        <strong className="block text-navy">
          Authorized Voice Agents ({connection.connectedAgentIds.length})
        </strong>
        <div className="flex flex-wrap gap-2">
          {availableAgents.map((ag) => {
            const active = connection.connectedAgentIds.includes(ag.id);
            return (
              <button
                key={ag.id}
                type="button"
                onClick={() => toggleAgent(ag.id)}
                className={`rounded-xl border px-3 py-1.5 font-semibold ${
                  active
                    ? 'border-navy bg-navy text-frost'
                    : 'border-navy/15 bg-frost text-navy-muted'
                }`}
              >
                {ag.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <strong className="block text-navy">
          Allowed Business Tools ({connection.allowedToolIds.length})
        </strong>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {BUSINESS_TOOLS_REGISTRY.slice(0, 12).map((t) => {
            const enabled = connection.allowedToolIds.includes(t.id);
            return (
              <label
                key={t.id}
                className="flex cursor-pointer items-center gap-2 rounded-xl border border-navy/10 bg-frost/60 p-2 font-mono text-[11px] text-navy"
              >
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={() => toggleTool(t.id)}
                  className="accent-coral"
                />
                {t.id}
              </label>
            );
          })}
        </div>
      </div>
    </section>
  );
}
