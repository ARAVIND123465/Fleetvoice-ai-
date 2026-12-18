import { zodResolver } from '@hookform/resolvers/zod';
import { Code2, Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import {
  customApiConnectorSchema,
  HTTP_METHODS,
  type CustomApiConnectorValues,
} from '@/schemas/apiConnector.schema';
import { AUTH_METHODS } from '@/schemas/integration.schema';

interface APIConnectorBuilderProps {
  onCreateConnector: (values: CustomApiConnectorValues) => void;
}

export function APIConnectorBuilder({ onCreateConnector }: APIConnectorBuilderProps): JSX.Element {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CustomApiConnectorValues>({
    resolver: zodResolver(customApiConnectorSchema),
    defaultValues: {
      name: '',
      baseUrlPlaceholder: 'https://sandbox-partner.fleetvoice-demo.example/v1',
      authMethod: 'Bearer Token',
      endpointPath: '/shipments/update',
      method: 'POST',
      timeoutMs: 4000,
      maxRetries: 2,
      sampleRequestBodyJson: '{\n  "shipment_id": "SHP-4812",\n  "status": "Delayed"\n}',
    },
  });

  return (
    <form onSubmit={handleSubmit(onCreateConnector)} className="fv-card space-y-4 p-6 text-xs">
      <div className="flex items-center gap-2 border-b border-navy/10 pb-3">
        <Code2 className="h-4 w-4 text-coral-deep" aria-hidden="true" />
        <div>
          <strong className="font-display text-lg font-semibold text-navy">
            Custom REST API Connector Builder
          </strong>
          <p className="text-[11px] text-navy-muted">
            Define request/response contracts with predefined mock outputs. Never calls arbitrary
            external URLs.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="space-y-1 font-semibold text-navy">
          <span>Connector Name</span>
          <input
            type="text"
            placeholder="e.g., Partner Carrier Sandbox API"
            {...register('name')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
          {errors.name ? (
            <span className="block text-[11px] text-coral-deep">{errors.name.message}</span>
          ) : null}
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Base URL Placeholder (Not executed live)</span>
          <input
            type="url"
            {...register('baseUrlPlaceholder')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-mono text-navy"
          />
          {errors.baseUrlPlaceholder ? (
            <span className="block text-[11px] text-coral-deep">
              {errors.baseUrlPlaceholder.message}
            </span>
          ) : null}
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>HTTP Method</span>
          <select
            {...register('method')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-mono font-bold text-navy"
          >
            {HTTP_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Endpoint Path</span>
          <input
            type="text"
            {...register('endpointPath')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-mono text-navy"
          />
          {errors.endpointPath ? (
            <span className="block text-[11px] text-coral-deep">{errors.endpointPath.message}</span>
          ) : null}
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Authentication Preference</span>
          <select
            {...register('authMethod')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            {AUTH_METHODS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 font-semibold text-navy">
            <span>Timeout (ms)</span>
            <input
              type="number"
              {...register('timeoutMs')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            />
          </label>
          <label className="space-y-1 font-semibold text-navy">
            <span>Retries (0–5)</span>
            <input
              type="number"
              {...register('maxRetries')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            />
          </label>
        </div>

        <label className="space-y-1 font-semibold text-navy md:col-span-2">
          <span>Example Request Body JSON</span>
          <textarea
            rows={4}
            {...register('sampleRequestBodyJson')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 p-3 font-mono text-[11px] text-navy"
          />
          {errors.sampleRequestBodyJson ? (
            <span className="block text-[11px] text-coral-deep">
              {errors.sampleRequestBodyJson.message}
            </span>
          ) : null}
        </label>
      </div>

      <div className="flex justify-end">
        <button type="submit" className="btn-primary inline-flex items-center gap-1.5 text-xs">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Save Custom API Definition
        </button>
      </div>
    </form>
  );
}
