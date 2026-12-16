import { Cpu, ShieldAlert } from 'lucide-react';
import { PLANNED_MODEL_PROVIDERS } from '@/data/voiceProfiles.mock';
import type { AIProviderId, ModelConfiguration } from '@/types/voiceAgent.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface ModelConfigurationPanelProps {
  model: ModelConfiguration;
  onChange: (patch: Partial<ModelConfiguration>) => void;
}

export function ModelConfigurationPanel({
  model,
  onChange,
}: ModelConfigurationPanelProps): JSX.Element {
  const activeProviderMeta =
    PLANNED_MODEL_PROVIDERS.find((p) => p.id === model.provider) ?? PLANNED_MODEL_PROVIDERS[0];

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-2xl border border-coral-deep/20 bg-coral-soft/50 p-4 text-xs">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-coral-ink" aria-hidden="true" />
        <div>
          <strong className="block text-navy">
            Planned Model Adapters (Frontend Simulation Only)
          </strong>
          <p className="mt-0.5 text-navy-muted">
            Provider entries below represent planned server-side adapters. No external AI provider
            is connected, and API keys are never requested or stored in browser state.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="model-provider"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Primary AI Provider
          </label>
          <select
            id="model-provider"
            value={model.provider}
            onChange={(e) => {
              const nextProvider = e.target.value as AIProviderId;
              const meta = PLANNED_MODEL_PROVIDERS.find((p) => p.id === nextProvider);
              onChange({
                provider: nextProvider,
                modelId: meta?.suggestedModels[0] ?? 'custom-logistics-v1',
              });
            }}
            className="mt-1.5 min-h-[40px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          >
            {PLANNED_MODEL_PROVIDERS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label} — {p.availabilityLabel}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="model-identifier"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Model Identifier
          </label>
          <div className="mt-1.5 flex items-center gap-2">
            <select
              id="model-identifier"
              value={model.modelId}
              onChange={(e) => onChange({ modelId: e.target.value })}
              className="min-h-[40px] flex-1 rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
            >
              {activeProviderMeta.suggestedModels.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
            <StatusBadge tone="powder">Simulated</StatusBadge>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="model-temp"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Temperature ({model.temperature.toFixed(1)})
          </label>
          <input
            id="model-temp"
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={model.temperature}
            onChange={(e) => onChange({ temperature: Number.parseFloat(e.target.value) })}
            className="mt-2 w-full accent-coral"
          />
        </div>

        <div>
          <label
            htmlFor="model-tokens"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Max Response Tokens
          </label>
          <input
            id="model-tokens"
            type="number"
            min={100}
            max={2048}
            value={model.maxTokens}
            onChange={(e) =>
              onChange({ maxTokens: Math.max(100, Number.parseInt(e.target.value, 10) || 400) })
            }
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          />
        </div>

        <div>
          <label
            htmlFor="model-timeout"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Response Timeout (sec)
          </label>
          <input
            id="model-timeout"
            type="number"
            min={3}
            max={30}
            value={model.responseTimeoutSec}
            onChange={(e) =>
              onChange({
                responseTimeoutSec: Math.max(3, Number.parseInt(e.target.value, 10) || 10),
              })
            }
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="model-context-pref"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Context Window Preference
          </label>
          <select
            id="model-context-pref"
            value={model.contextPreference}
            onChange={(e) =>
              onChange({
                contextPreference: e.target.value as ModelConfiguration['contextPreference'],
              })
            }
            className="mt-1.5 min-h-[40px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          >
            <option value="Compact Logistics State">Compact Logistics State</option>
            <option value="Full Shift & Transcript Window">
              Full Shift &amp; Transcript Window
            </option>
          </select>
        </div>

        <div>
          <label
            htmlFor="model-fallback"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Fallback Model Preference (Simulated)
          </label>
          <select
            id="model-fallback"
            value={model.fallbackProvider}
            onChange={(e) => {
              const fb = e.target.value as AIProviderId;
              const fbMeta = PLANNED_MODEL_PROVIDERS.find((p) => p.id === fb);
              onChange({
                fallbackProvider: fb,
                fallbackModelId: fbMeta?.suggestedModels[0] ?? 'gpt-4o-mini',
              });
            }}
            className="mt-1.5 min-h-[40px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          >
            {PLANNED_MODEL_PROVIDERS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label} ({p.suggestedModels[0]})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-navy/10 bg-frost/70 p-3 text-xs text-navy-muted">
        <Cpu className="h-4 w-4 shrink-0 text-navy" aria-hidden="true" />
        <span>
          Selected configuration target: <strong className="text-navy">{model.provider}</strong> (
          {model.modelId}) with fallback to {model.fallbackProvider} ({model.fallbackModelId}).
        </span>
      </div>
    </div>
  );
}
