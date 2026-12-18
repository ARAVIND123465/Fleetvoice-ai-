import type { APIResponse } from '@/types/apiConnector.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function APIResponseViewer({ response }: { response: APIResponse | null }): JSX.Element {
  if (!response) {
    return (
      <div className="flex h-full min-h-[260px] items-center justify-center rounded-2xl border border-frost/15 bg-navy-mid/50 p-4 text-xs text-powder">
        Select an HTTP preset and run simulated execution to inspect JSON response payloads.
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-2xl border border-frost/15 bg-navy-mid/70 p-4 text-xs text-frost">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-frost/15 pb-2">
        <div className="flex items-center gap-2">
          <StatusBadge
            tone={response.statusCode >= 200 && response.statusCode < 300 ? 'success' : 'coral'}
          >
            HTTP {response.statusCode} · {response.statusLabel}
          </StatusBadge>
          <span className="font-mono text-[11px] text-powder">
            {response.simulatedLatencyMs}ms (Simulated)
          </span>
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-coral">
          Simulated Response Only
        </span>
      </div>

      {response.validationError ? (
        <p className="font-semibold text-coral">{response.validationError}</p>
      ) : null}

      <pre className="max-h-72 overflow-auto rounded-xl border border-frost/10 bg-navy p-3 font-mono text-[11px] leading-relaxed text-frost">
        {response.bodyJson}
      </pre>
    </div>
  );
}
