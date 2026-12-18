import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Cpu } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { AUTH_METHODS } from '@/schemas/integration.schema';
import { MCP_TRANSPORTS, mcpServerSchema, type McpServerValues } from '@/schemas/mcp.schema';

interface MCPServerSetupWizardProps {
  onCreateServer: (values: McpServerValues) => void;
}

export function MCPServerSetupWizard({ onCreateServer }: MCPServerSetupWizardProps): JSX.Element {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<McpServerValues>({
    resolver: zodResolver(mcpServerSchema),
    defaultValues: {
      name: '',
      description: '',
      endpointPlaceholder: 'https://mcp-partner.fleetvoice-demo.example/stream',
      transport: 'Streamable HTTP (Planned)',
      authPreference: 'Bearer Token',
      connectionTimeoutMs: 3000,
      requestTimeoutMs: 8000,
      maxRetries: 2,
      enableTools: true,
      enableResources: true,
      enablePrompts: false,
    },
  });

  return (
    <form onSubmit={handleSubmit(onCreateServer)} className="fv-card space-y-5 p-6 text-xs">
      <div className="flex items-center gap-2 border-b border-navy/10 pb-3">
        <Cpu className="h-4 w-4 text-coral-deep" aria-hidden="true" />
        <div>
          <strong className="font-display text-lg font-semibold text-navy">
            Register Planned MCP Server Configuration
          </strong>
          <p className="text-[11px] text-navy-muted">
            Frontend configuration preview only. No local stdio child processes, shell commands, or
            remote network streams are executed.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="space-y-1 font-semibold text-navy">
          <span>MCP Server Name</span>
          <input
            type="text"
            placeholder="e.g., Salem Depot Dispatch MCP Server"
            {...register('name')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
          {errors.name ? (
            <span className="block text-[11px] text-coral-deep">{errors.name.message}</span>
          ) : null}
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Transport Compatibility (Planned)</span>
          <select
            {...register('transport')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            {MCP_TRANSPORTS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy md:col-span-2">
          <span>Description &amp; Intended Logistics Capabilities</span>
          <textarea
            rows={2}
            placeholder="Describe which shipment, warehouse, or booking tools this MCP bridge will expose..."
            {...register('description')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
          {errors.description ? (
            <span className="block text-[11px] text-coral-deep">{errors.description.message}</span>
          ) : null}
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Server Endpoint / URI Placeholder</span>
          <input
            type="text"
            {...register('endpointPlaceholder')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-mono text-navy"
          />
          {errors.endpointPlaceholder ? (
            <span className="block text-[11px] text-coral-deep">
              {errors.endpointPlaceholder.message}
            </span>
          ) : null}
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Authentication Preference</span>
          <select
            {...register('authPreference')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            {AUTH_METHODS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Connection Timeout (ms)</span>
          <input
            type="number"
            {...register('connectionTimeoutMs')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Request Timeout (ms)</span>
          <input
            type="number"
            {...register('requestTimeoutMs')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-4 rounded-xl border border-navy/10 bg-frost/60 p-3 font-semibold text-navy">
        <label className="flex items-center gap-2">
          <input type="checkbox" {...register('enableTools')} className="accent-coral" />
          Tools Capability (Disabled by default per-tool until reviewed)
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" {...register('enableResources')} className="accent-coral" />
          Resources Capability
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" {...register('enablePrompts')} className="accent-coral" />
          Prompts Capability (Untrusted Templates)
        </label>
      </div>

      <div className="flex justify-end">
        <button type="submit" className="btn-primary inline-flex items-center gap-1.5 text-xs">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Save MCP Configuration Preview
        </button>
      </div>
    </form>
  );
}
