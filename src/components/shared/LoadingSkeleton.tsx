export function LoadingSkeleton(): JSX.Element {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading module"
      className="mx-auto w-full max-w-[1240px] space-y-5"
    >
      <div className="space-y-2 border-b border-navy/10 pb-5">
        <div className="h-4 w-32 animate-pulse rounded bg-powder-soft" />
        <div className="h-8 w-1/2 animate-pulse rounded bg-surface" />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="h-32 animate-pulse rounded-card bg-surface" />
        <div className="h-32 animate-pulse rounded-card bg-surface" />
        <div className="h-32 animate-pulse rounded-card bg-surface" />
      </div>
      <div className="h-64 animate-pulse rounded-card bg-surface" />
    </div>
  );
}
