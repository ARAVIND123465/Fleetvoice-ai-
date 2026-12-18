import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface KnowledgeKPICardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: ReactNode;
  accent?: boolean;
}

export function KnowledgeKPICard({
  label,
  value,
  hint,
  icon,
  accent = false,
}: KnowledgeKPICardProps): JSX.Element {
  return (
    <div className={cn('fv-card p-3.5 text-xs', accent && 'border-coral-deep/30 bg-coral-soft/25')}>
      <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wide text-navy-muted">
        {icon}
        {label}
      </span>
      <strong className="mt-1.5 block font-display text-2xl font-semibold text-navy">
        {value}
      </strong>
      {hint ? <span className="mt-0.5 block text-[11px] text-navy-muted">{hint}</span> : null}
    </div>
  );
}
