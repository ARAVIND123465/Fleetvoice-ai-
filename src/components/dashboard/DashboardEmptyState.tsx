import { RotateCcw, SearchX } from 'lucide-react';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { cn } from '@/lib/utils';

interface DashboardEmptyStateProps {
  title: string;
  description: string;
  onResetFilters?: () => void;
}

export function DashboardEmptyState({
  title,
  description,
  onResetFilters,
}: DashboardEmptyStateProps): JSX.Element {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-navy/20 bg-frost/60 px-6 py-10 text-center">
      <span className="grid h-11 w-11 place-items-center rounded-xl bg-powder-soft text-navy">
        <SearchX className="h-5 w-5" aria-hidden="true" />
      </span>
      <h3 className="mt-3 font-display text-lg font-semibold text-navy">{title}</h3>
      <p className="mt-1 max-w-[400px] text-xs leading-relaxed text-navy-muted">{description}</p>
      {onResetFilters ? (
        <button
          type="button"
          onClick={onResetFilters}
          className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'mt-4 gap-1.5')}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Filters
        </button>
      ) : null}
    </div>
  );
}
