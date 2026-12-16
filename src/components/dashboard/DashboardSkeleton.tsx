export function DashboardSkeleton(): JSX.Element {
  return (
    <div
      role="status"
      aria-label="Loading Control Tower dashboard"
      className="animate-pulse space-y-6"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div key={idx} className="h-32 rounded-card border border-navy/10 bg-surface p-5">
            <div className="h-3 w-24 rounded bg-frost" />
            <div className="mt-4 h-7 w-16 rounded bg-powder-soft" />
            <div className="mt-3 h-3 w-36 rounded bg-frost" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="h-80 rounded-card border border-navy/10 bg-surface p-5" />
        <div className="h-80 rounded-card border border-navy/10 bg-surface p-5" />
      </div>
    </div>
  );
}
