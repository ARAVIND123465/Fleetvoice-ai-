import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SelectionCardProps {
  selected: boolean;
  onSelect: () => void;
  title: string;
  description?: string;
  badge?: ReactNode;
  type?: 'radio' | 'checkbox';
}

export function SelectionCard({
  selected,
  onSelect,
  title,
  description,
  badge,
  type = 'radio',
}: SelectionCardProps): JSX.Element {
  return (
    <button
      type="button"
      role={type}
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        'flex w-full items-start justify-between gap-3 rounded-2xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5',
        selected
          ? 'border-navy bg-navy text-frost shadow-md'
          : 'border-navy/15 bg-surface text-navy hover:border-navy/30 hover:bg-frost',
      )}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-base font-semibold">{title}</span>
          {badge}
        </div>
        {description ? (
          <p
            className={cn(
              'mt-1 text-xs leading-relaxed',
              selected ? 'text-powder-soft' : 'text-navy-muted',
            )}
          >
            {description}
          </p>
        ) : null}
      </div>

      <span
        aria-hidden="true"
        className={cn(
          'mt-0.5 grid h-5 w-5 shrink-0 place-items-center border-[1.5px]',
          type === 'radio' ? 'rounded-full' : 'rounded-md',
          selected
            ? 'border-coral bg-coral text-navy'
            : 'border-navy/25 bg-surface text-transparent',
        )}
      >
        <Check className="h-3 w-3" />
      </span>
    </button>
  );
}
