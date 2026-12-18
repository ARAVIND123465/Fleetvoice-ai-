import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, ChevronLeft, ChevronRight, Plug, Sparkles } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { INTEGRATION_CATALOG } from '@/data/integrations.mock';
import {
  AUTH_METHODS,
  INTEGRATION_CATEGORY_LIST,
  integrationSetupSchema,
  type IntegrationSetupValues,
} from '@/schemas/integration.schema';
import type { Integration } from '@/types/integration.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { AuthenticationPreview } from '../authentication/AuthenticationPreview';

const WIZARD_STEPS = [
  'Select Integration',
  'Connection Identity',
  'Authentication Preview',
  'Required Permissions',
  'Data Mapping Preview',
  'Sync Preferences',
  'Simulated Connection Test',
  'Review and Save',
] as const;

interface IntegrationSetupWizardProps {
  initialIntegration?: Integration;
  onCompleteWizard: (values: IntegrationSetupValues) => void;
}

export function IntegrationSetupWizard({
  initialIntegration,
  onCompleteWizard,
}: IntegrationSetupWizardProps): JSX.Element {
  const starter = initialIntegration ?? INTEGRATION_CATALOG[0];
  const [step, setStep] = useState(0);
  const [testResult, setTestResult] = useState<string | null>(null);

  const {
    register,
    watch,
    setValue,
    trigger,
    handleSubmit,
    formState: { errors },
  } = useForm<IntegrationSetupValues>({
    resolver: zodResolver(integrationSetupSchema),
    defaultValues: {
      integrationId: starter.id,
      connectionName: `${starter.name} Connection`,
      category: starter.category,
      environment: 'Staging (Sim)',
      description: starter.description,
      authMethod: starter.defaultAuthMethod,
      selectedScopes: starter.requiredScopes.map((s) => s.key),
      timeoutMs: 4000,
      maxRetries: 2,
      readOnlyMode: false,
      requireApprovalForWrites: true,
      syncMode: 'Manual',
      targetEntity: 'Shipments',
    },
  });

  const watched = watch();
  const pickedCatalog = INTEGRATION_CATALOG.find((i) => i.id === watched.integrationId) ?? starter;

  const toggleScope = (scopeKey: string) => {
    const exists = watched.selectedScopes.includes(scopeKey);
    const next = exists
      ? watched.selectedScopes.filter((s) => s !== scopeKey)
      : [...watched.selectedScopes, scopeKey];
    setValue('selectedScopes', next);
  };

  const handleNext = async () => {
    if (step === 1) {
      const ok = await trigger(['connectionName', 'description']);
      if (!ok) return;
    } else if (step === 3) {
      const ok = await trigger(['selectedScopes']);
      if (!ok) return;
    }
    setStep((s) => Math.min(WIZARD_STEPS.length - 1, s + 1));
  };

  return (
    <form onSubmit={handleSubmit(onCompleteWizard)} className="fv-card space-y-5 p-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase text-coral-deep">
            Step {step + 1} of {WIZARD_STEPS.length}
          </span>
          <h2 className="font-display text-lg font-semibold text-navy">{WIZARD_STEPS[step]}</h2>
        </div>
        <div className="flex flex-wrap gap-1">
          {WIZARD_STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => idx <= step && setStep(idx)}
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                idx === step
                  ? 'bg-navy text-frost'
                  : idx < step
                    ? 'bg-powder-soft text-navy'
                    : 'bg-frost text-navy-muted'
              }`}
            >
              {idx + 1}
            </button>
          ))}
        </div>
      </div>

      {step === 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="space-y-1 font-semibold text-navy">
            <span>Catalog Integration</span>
            <select
              {...register('integrationId')}
              onChange={(e) => {
                const found = INTEGRATION_CATALOG.find((i) => i.id === e.target.value);
                setValue('integrationId', e.target.value);
                if (found) {
                  setValue('category', found.category);
                  setValue('authMethod', found.defaultAuthMethod);
                  setValue('connectionName', `${found.name} Connection`);
                  setValue('description', found.description);
                }
              }}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            >
              {INTEGRATION_CATALOG.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.availability})
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 font-semibold text-navy">
            <span>Category</span>
            <select
              {...register('category')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            >
              {INTEGRATION_CATEGORY_LIST.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="space-y-1 font-semibold text-navy">
            <span>Connection Name</span>
            <input
              type="text"
              {...register('connectionName')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            />
            {errors.connectionName ? (
              <span className="text-[11px] text-coral-deep">{errors.connectionName.message}</span>
            ) : null}
          </label>
          <label className="space-y-1 font-semibold text-navy">
            <span>Environment Preference</span>
            <select
              {...register('environment')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            >
              <option value="Development (Sim)">Development (Sim)</option>
              <option value="Staging (Sim)">Staging (Sim)</option>
              <option value="Production Preview">Production Preview</option>
            </select>
          </label>
          <label className="space-y-1 font-semibold text-navy md:col-span-2">
            <span>Operational Purpose</span>
            <textarea
              rows={2}
              {...register('description')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            />
          </label>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-4">
          <label className="block space-y-1 font-semibold text-navy">
            <span>Authentication Method Preference</span>
            <select
              {...register('authMethod')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            >
              {AUTH_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <AuthenticationPreview method={watched.authMethod} scopes={watched.selectedScopes} />
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-3">
          <strong className="block text-navy">
            Least-Privilege Permission Scopes &amp; Approval Guardrails
          </strong>
          {pickedCatalog.requiredScopes.map((sc) => {
            const active = watched.selectedScopes.includes(sc.key);
            return (
              <label
                key={sc.id}
                className={`flex cursor-pointer items-start justify-between gap-2 rounded-xl border p-3 ${
                  active ? 'border-navy bg-powder-soft/50' : 'border-navy/15 bg-frost/60'
                }`}
              >
                <span className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => toggleScope(sc.key)}
                    className="mt-0.5 accent-coral"
                  />
                  <span>
                    <strong className="block text-navy">{sc.label}</strong>
                    <span className="text-[11px] text-navy-muted">{sc.description}</span>
                  </span>
                </span>
                <StatusBadge tone="powder">{sc.accessLevel}</StatusBadge>
              </label>
            );
          })}
          {errors.selectedScopes ? (
            <span className="block text-[11px] text-coral-deep">
              {errors.selectedScopes.message}
            </span>
          ) : null}
          <label className="flex items-center gap-2 font-semibold text-navy">
            <input
              type="checkbox"
              {...register('requireApprovalForWrites')}
              className="accent-coral"
            />
            Require Human Approval for High-Impact Write Actions
          </label>
        </div>
      ) : null}

      {step === 4 ? (
        <div className="space-y-2 rounded-xl border border-navy/10 bg-frost/70 p-4">
          <strong className="text-navy">Sample Domain Schema Preview</strong>
          <pre className="overflow-auto font-mono text-[11px] text-navy">
            {pickedCatalog.sampleSchemaJson}
          </pre>
        </div>
      ) : null}

      {step === 5 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="space-y-1 font-semibold text-navy">
            <span>Sync Mode</span>
            <select
              {...register('syncMode')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            >
              <option value="Manual">Manual</option>
              <option value="Scheduled">Scheduled (Preview)</option>
              <option value="Event-driven">Event-driven (Simulated)</option>
              <option value="On-demand">On-demand</option>
            </select>
          </label>
          <label className="space-y-1 font-semibold text-navy">
            <span>Target Business Entity</span>
            <select
              {...register('targetEntity')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            >
              {[
                'Shipments',
                'Vehicles',
                'Drivers',
                'Customers',
                'Warehouses',
                'Location records',
                'Incident records',
                'Knowledge documents',
              ].map((ent) => (
                <option key={ent} value={ent}>
                  {ent}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 font-semibold text-navy">
            <span>Timeout Budget (ms)</span>
            <input
              type="number"
              {...register('timeoutMs')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            />
          </label>
          <label className="space-y-1 font-semibold text-navy">
            <span>Bounded Retry Attempts (0–5)</span>
            <input
              type="number"
              {...register('maxRetries')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            />
          </label>
        </div>
      ) : null}

      {step === 6 ? (
        <div className="space-y-3 rounded-xl border border-navy/15 bg-frost/70 p-4">
          <strong className="inline-flex items-center gap-1.5 text-navy">
            <Plug className="h-4 w-4 text-coral-deep" aria-hidden="true" />
            Run Simulated Connection Handshake Test
          </strong>
          <p className="text-[11px] text-navy-muted">
            Validates configuration constraints locally without contacting external providers.
          </p>
          <button
            type="button"
            onClick={() =>
              setTestResult(
                `Simulated connection verified for "${watched.connectionName}" (${watched.authMethod}) in 118ms.`,
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-4 py-2 font-semibold text-frost hover:bg-navy-mid"
          >
            Run Simulated Test
          </button>
          {testResult ? (
            <p role="status" className="font-semibold text-success">
              {testResult}
            </p>
          ) : null}
        </div>
      ) : null}

      {step === 7 ? (
        <div className="space-y-2 rounded-xl border border-navy/15 bg-frost/75 p-4">
          <strong className="inline-flex items-center gap-1.5 text-navy">
            <Sparkles className="h-4 w-4 text-coral-deep" aria-hidden="true" />
            Review &amp; Save Simulated Connection
          </strong>
          <p className="text-navy">
            Connection: <strong>{watched.connectionName}</strong> · Env:{' '}
            <strong>{watched.environment}</strong> · Auth: <strong>{watched.authMethod}</strong> ·
            Sync: <strong>{watched.targetEntity}</strong>
          </p>
        </div>
      ) : null}

      <div className="flex items-center justify-between border-t border-navy/10 pt-3">
        <button
          type="button"
          disabled={step === 0}
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-navy/15 bg-surface px-3 font-semibold text-navy disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </button>

        {step < WIZARD_STEPS.length - 1 ? (
          <button
            type="button"
            onClick={handleNext}
            className="btn-primary inline-flex min-h-[36px] items-center gap-1 text-xs"
          >
            Continue
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="submit"
            className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Save Simulated Connection
          </button>
        )}
      </div>
    </form>
  );
}
