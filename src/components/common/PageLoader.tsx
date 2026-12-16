export function PageLoader(): JSX.Element {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading page"
      className="mx-auto max-w-[1100px] px-5 py-20"
    >
      <div className="fv-card space-y-4">
        <div className="h-4 w-32 animate-pulse rounded bg-powder-soft" />
        <div className="h-10 w-2/3 animate-pulse rounded bg-frost" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-frost" />
      </div>
    </div>
  );
}
