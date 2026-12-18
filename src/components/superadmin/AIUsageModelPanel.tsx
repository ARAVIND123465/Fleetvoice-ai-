import { Sparkles } from 'lucide-react';
import { hasPlatformPermission } from '@/services/platformAuth.service';
import { useSuperAdminStore } from '@/stores/superAdmin.store';
import type { AIModelConfig } from '@/types/superAdmin.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function AIUsageModelPanel(): JSX.Element {
  const aiModels = useSuperAdminStore((s) => s.aiModels);
  const role = useSuperAdminStore((s) => s.platformSession.role);
  const toggleModelStatus = useSuperAdminStore((s) => s.toggleModelStatus);

  const canManage = hasPlatformPermission(role, 'platform.models.manage');

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-2xl border border-powder-deep/35 bg-powder-soft/30 p-4 text-navy">
        <strong>Simulated Model Registry:</strong> Represents future STT, orchestration LLM, neural
        TTS, and embedding model profiles. No external AI provider API keys or inference calls are
        active.
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {aiModels.map((mod) => (
          <article key={mod.id} className="fv-card space-y-3 p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-coral-deep" aria-hidden="true" />
                <div>
                  <strong className="font-display text-sm font-semibold text-navy">
                    {mod.modelName}
                  </strong>
                  <span className="block text-[11px] text-navy-muted">{mod.provider}</span>
                </div>
              </div>
              <StatusBadge
                tone={
                  mod.status === 'Enabled'
                    ? 'success'
                    : mod.status === 'Deprecated'
                      ? 'coral'
                      : 'powder'
                }
              >
                {mod.status}
              </StatusBadge>
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-xl border border-navy/10 bg-frost/60 p-2.5 text-[11px]">
              <div>
                <span className="text-navy-muted">Capability</span>
                <strong className="block text-navy">{mod.capability}</strong>
              </div>
              <div>
                <span className="text-navy-muted">Sim Latency</span>
                <strong className="block font-mono text-navy">{mod.avgLatencyMs}ms</strong>
              </div>
              <div>
                <span className="text-navy-muted">Est. /1k tok</span>
                <strong className="block font-mono text-navy">${mod.estCostPer1kTokensUsd}</strong>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-navy-muted">
                Languages: {mod.supportedLanguages.join(', ')}
              </span>
              {canManage ? (
                <select
                  aria-label={`Model state for ${mod.modelName}`}
                  value={mod.status}
                  onChange={(e) =>
                    toggleModelStatus(mod.id, e.target.value as AIModelConfig['status'])
                  }
                  className="rounded-lg border border-navy/15 bg-frost/75 px-2.5 py-1 text-navy"
                >
                  <option value="Enabled">Enabled</option>
                  <option value="Standby">Standby</option>
                  <option value="Deprecated">Deprecated</option>
                </select>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
