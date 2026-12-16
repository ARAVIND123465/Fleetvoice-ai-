import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type StatusTone = 'coral' | 'powder' | 'navy' | 'success';

interface StatusBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: StatusTone;
}

export function StatusBadge({
  tone = 'powder',
  className,
  children,
  ...props
}: StatusBadgeProps): JSX.Element {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.06em]',
        tone === 'coral' && 'border-coral-deep/20 bg-coral-soft text-coral-ink',
        tone === 'powder' && 'border-navy/15 bg-powder-soft text-navy',
        tone === 'navy' && 'border-navy bg-navy text-frost',
        tone === 'success' && 'border-success/25 bg-success-soft text-success',
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
