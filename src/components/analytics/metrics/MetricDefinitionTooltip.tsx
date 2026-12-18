import { useState } from 'react';
import { Info } from 'lucide-react';

interface MetricDefinitionTooltipProps {
  label: string;
  definition: string;
  denominatorDetail: string;
  excludedCount: number;
}

export function MetricDefinitionTooltip({
  label,
  definition,
  denominatorDetail,
  excludedCount,
}: MetricDefinitionTooltipProps): JSX.Element {
  const [open, setOpen] = useState(false);

  return (
    <span className="relative inline-flex items-center">
      <button
        type="button"
        aria-label={`Metric definition for ${label}`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-navy-muted hover:bg-powder-soft hover:text-navy"
      >
        <Info className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {open ? (
        <span
          role="tooltip"
          className="absolute left-0 top-6 z-30 w-64 space-y-1 rounded-xl border border-navy/15 bg-navy p-3 text-[11px] font-normal text-frost shadow-lg"
        >
          <strong className="block text-xs text-coral">{label}</strong>
          <span className="block leading-snug text-frost/90">{definition}</span>
          <span className="block font-mono text-[10px] text-powder">
            Scope: {denominatorDetail}
          </span>
          {excludedCount > 0 ? (
            <span className="block text-[10px] font-semibold text-coral">
              {excludedCount} incomplete/invalid record(s) excluded cleanly.
            </span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
