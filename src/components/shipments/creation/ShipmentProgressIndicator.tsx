import type { RegistryShipmentStatus } from '@/types/shipment.types';

const STAGES: ReadonlyArray<RegistryShipmentStatus> = [
  'Scheduled',
  'Assigned',
  'Loading',
  'In transit',
  'At destination',
  'Delivered',
];

interface ShipmentProgressIndicatorProps {
  status: RegistryShipmentStatus;
}

export function ShipmentProgressIndicator({ status }: ShipmentProgressIndicatorProps): JSX.Element {
  const effectiveIdx =
    status === 'Delayed' ? 3 : status === 'Unloading' ? 4 : STAGES.indexOf(status);

  return (
    <div className="fv-card p-4">
      <div className="mb-2 flex items-center justify-between text-xs font-semibold text-navy">
        <span>Simulated Lifecycle Stage</span>
        <span>{status}</span>
      </div>
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-6">
        {STAGES.map((stage, idx) => {
          const done =
            effectiveIdx >= idx && status !== 'Cancelled' && status !== 'Delivery failed';
          const current = effectiveIdx === idx;
          return (
            <li
              key={stage}
              className={`rounded-xl px-2.5 py-2 text-center text-[11px] font-bold ${
                current && status === 'Delayed'
                  ? 'border border-coral-deep/30 bg-coral-soft text-coral-ink'
                  : done
                    ? 'bg-navy text-frost'
                    : 'border border-navy/10 bg-frost text-navy-muted'
              }`}
            >
              {stage}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
