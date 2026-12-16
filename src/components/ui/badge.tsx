import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>): JSX.Element {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border border-coral-deep/20 bg-coral-soft px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.06em] text-coral-ink',
        className,
      )}
      {...props}
    />
  );
}
