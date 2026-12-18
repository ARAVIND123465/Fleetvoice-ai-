import { zodResolver } from '@hookform/resolvers/zod';
import { Play, Terminal } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useAPISimulation } from '@/hooks/useAPISimulation';
import {
  apiRequestPlaygroundSchema,
  HTTP_METHODS,
  MOCK_RESPONSE_PRESETS,
  type ApiRequestPlaygroundValues,
} from '@/schemas/apiConnector.schema';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { APIResponseViewer } from './APIResponseViewer';

export default function APITestingPlayground(): JSX.Element {
  const { workspaceConnectors, apiHistory, lastApiResponse, executePlayground } =
    useAPISimulation();

  const starterConnector = workspaceConnectors[0];
  const starterEndpoint = starterConnector?.endpoints[0];

  const {
    register,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<ApiRequestPlaygroundValues>({
    resolver: zodResolver(apiRequestPlaygroundSchema),
    defaultValues: {
      connectorId: starterConnector?.id ?? 'API-101',
      method: starterEndpoint?.method ?? 'GET',
      endpointPath: starterEndpoint?.path ?? '/shipments/SHP-4812',
      headersJson:
        '{\n  "Accept": "application/json",\n  "Authorization": "Bearer [BACKEND_VAULT_REF]"\n}',
      queryParamsText: 'include_stops=true',
      bodyJson: starterEndpoint?.sampleRequestBodyJson ?? '{}',
      scenarioPreset: '200 Successful',
    },
  });

  return (
    <div className="dark-surface rounded-card border border-navy bg-navy p-5 text-frost shadow-lg">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-frost/15 pb-3">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-coral" aria-hidden="true" />
          <strong className="font-display text-lg font-semibold text-frost">
            Simulated REST API Testing Playground
          </strong>
        </div>
        <StatusBadge tone="coral">Local Mock Responses Only · Zero Network Calls</StatusBadge>
      </div>

      <div className="grid grid-cols-1 gap-5 text-xs lg:grid-cols-12">
        <form onSubmit={handleSubmit(executePlayground)} className="space-y-3 lg:col-span-6">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="text-powder">Custom API Connector</span>
              <select
                aria-label="Select custom API connector"
                {...register('connectorId')}
                onChange={(e) => {
                  const found = workspaceConnectors.find((c) => c.id === e.target.value);
                  setValue('connectorId', e.target.value);
                  if (found?.endpoints[0]) {
                    setValue('method', found.endpoints[0].method);
                    setValue('endpointPath', found.endpoints[0].path);
                  }
                }}
                className="w-full rounded-xl border border-frost/20 bg-navy-mid px-3 py-2 text-frost"
              >
                {workspaceConnectors.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-powder">Mock Response Scenario</span>
              <select
                aria-label="Select simulated HTTP response scenario"
                {...register('scenarioPreset')}
                className="w-full rounded-xl border border-frost/20 bg-navy-mid px-3 py-2 text-frost"
              >
                {MOCK_RESPONSE_PRESETS.map((preset) => (
                  <option key={preset} value={preset}>
                    {preset}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex gap-2">
            <select
              aria-label="HTTP method"
              {...register('method')}
              className="w-28 rounded-xl border border-frost/20 bg-navy-mid px-2.5 py-2 font-mono font-bold text-coral"
            >
              {HTTP_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <input
              type="text"
              aria-label="Simulated endpoint path"
              {...register('endpointPath')}
              className="flex-1 rounded-xl border border-frost/20 bg-navy-mid px-3 py-2 font-mono text-frost"
            />
          </div>
          {errors.endpointPath ? (
            <span className="block text-[11px] text-coral">{errors.endpointPath.message}</span>
          ) : null}

          <label className="block space-y-1">
            <span className="text-powder">Mock Request Headers JSON (Secrets auto-redacted)</span>
            <textarea
              rows={3}
              aria-label="Mock headers JSON"
              {...register('headersJson')}
              className="w-full rounded-xl border border-frost/20 bg-navy-mid p-2.5 font-mono text-[11px] text-frost"
            />
            {errors.headersJson ? (
              <span className="block text-[11px] text-coral">{errors.headersJson.message}</span>
            ) : null}
          </label>

          <label className="block space-y-1">
            <span className="text-powder">Request Body JSON</span>
            <textarea
              rows={4}
              aria-label="Request body JSON"
              {...register('bodyJson')}
              className="w-full rounded-xl border border-frost/20 bg-navy-mid p-2.5 font-mono text-[11px] text-frost"
            />
            {errors.bodyJson ? (
              <span className="block text-[11px] text-coral">{errors.bodyJson.message}</span>
            ) : null}
          </label>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-coral px-4 py-2 font-bold text-navy hover:opacity-95"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            Send Simulated Request
          </button>
        </form>

        <div className="space-y-4 lg:col-span-6">
          <APIResponseViewer response={lastApiResponse} />

          {apiHistory.length > 0 ? (
            <div className="rounded-2xl border border-frost/15 bg-surface/5 p-3">
              <strong className="block text-[11px] uppercase tracking-wider text-powder">
                Request History ({apiHistory.length})
              </strong>
              <ul className="mt-2 max-h-28 space-y-1 overflow-y-auto font-mono text-[11px]">
                {apiHistory.map((item) => (
                  <li key={item.requestId} className="flex justify-between text-frost/85">
                    <span>
                      {item.requestId} · {item.statusLabel}
                    </span>
                    <span className="text-powder">{item.simulatedLatencyMs}ms</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
