export function MapLegend(): JSX.Element {
  return (
    <div
      aria-label="Fleet tracking map legend"
      className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-navy/10 bg-frost/80 px-3.5 py-2.5 text-[11px] text-navy"
    >
      <span className="font-bold uppercase tracking-[0.06em] text-navy-muted">Legend:</span>
      <span className="inline-flex items-center gap-1.5 font-medium">
        <span className="inline-block h-2.5 w-2.5 rounded-full bg-success" aria-hidden="true" />
        Moving (→)
      </span>
      <span className="inline-flex items-center gap-1.5 font-medium">
        <span className="inline-block h-2.5 w-2.5 rounded-full bg-navy" aria-hidden="true" />
        At warehouse (⌂)
      </span>
      <span className="inline-flex items-center gap-1.5 font-medium">
        <span className="inline-block h-2.5 w-2.5 rounded-full bg-navy-mid" aria-hidden="true" />
        Stopped (■)
      </span>
      <span className="inline-flex items-center gap-1.5 font-medium">
        <span className="inline-block h-2.5 w-2.5 rounded-full bg-navy-muted" aria-hidden="true" />
        Idle / Offline (⏸ / ×)
      </span>
      <span className="inline-flex items-center gap-1.5 font-semibold text-coral-ink">
        <span className="inline-block h-2.5 w-2.5 rounded-full bg-coral" aria-hidden="true" />
        Breakdown / Delayed / Deviation (! / ▲)
      </span>
      <span className="inline-flex items-center gap-1.5 text-navy-muted">
        <span
          className="inline-block h-0.5 w-4 border-t-2 border-dashed border-coral-deep"
          aria-hidden="true"
        />
        Simulated Deviation
      </span>
      <span className="inline-flex items-center gap-1.5 text-navy-muted">
        <span
          className="inline-block h-3 w-3 rounded-full border border-dashed border-powder-deep bg-powder-soft"
          aria-hidden="true"
        />
        Geofence Perimeter
      </span>
    </div>
  );
}
