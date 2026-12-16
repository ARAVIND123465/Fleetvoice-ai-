import { Check } from 'lucide-react';
import type { IntegrationItem } from '@/data/integrations';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface IntegrationSelectionCardProps {
  item: IntegrationItem;
  selected: boolean;
  onToggleSelect: () => void;
  onInspect: () => void;
}

export function IntegrationSelectionCard({
  item,
  selected,
  onToggleSelect,
  onInspect,
}: IntegrationSelectionCardProps): JSX.Element {
  return (
    <div
      className={cn(
        'flex h-full flex-col justify-between rounded-2xl border p-4 transition-all',
        selected ? 'border-navy bg-powder-soft/45' : 'border-navy/15 bg-surface',
      )}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
            {item.category}
          </span>
          <Badge>{item.status}</Badge>
        </div>
        <h3 className="mt-2 font-display text-lg font-semibold text-navy">{item.name}</h3>
        <p className="mt-1.5 text-xs leading-relaxed text-navy-muted">{item.summary}</p>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 pt-3">
        <button
          type="button"
          role="checkbox"
          aria-checked={selected}
          onClick={onToggleSelect}
          className={cn(
            'inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
            selected
              ? 'border-navy bg-navy text-frost'
              : 'border-navy/20 bg-surface text-navy hover:bg-frost',
          )}
        >
          <Check
            className={cn('h-3.5 w-3.5', selected ? 'opacity-100' : 'opacity-30')}
            aria-hidden="true"
          />
          <span>{selected ? 'Selected for setup' : 'Select for later'}</span>
        </button>

        <Button type="button" variant="ghost" size="sm" onClick={onInspect}>
          Details
        </Button>
      </div>
    </div>
  );
}
