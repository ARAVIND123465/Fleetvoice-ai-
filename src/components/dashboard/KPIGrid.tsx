import type { KPIItemConfig } from '@/types/dashboard.types';
import { KPICard } from './KPICard';

interface KPIGridProps {
  kpis: ReadonlyArray<KPIItemConfig>;
}

export function KPIGrid({ kpis }: KPIGridProps): JSX.Element {
  return (
    <section aria-label="Control tower key metrics">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl font-semibold text-navy">
          Operational KPIs <span className="text-sm font-normal text-navy-muted">(Simulated)</span>
        </h2>
        <span className="text-xs text-navy-muted">
          Derived directly from filtered simulated workspace records
        </span>
      </div>
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {kpis.map((item) => (
          <KPICard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
