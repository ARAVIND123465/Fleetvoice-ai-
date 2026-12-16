import type { ReactNode } from 'react';
import { StatusBadge, type StatusTone } from './StatusBadge';

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  badgeLabel?: string;
  badgeTone?: StatusTone;
  actions?: ReactNode;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  badgeLabel,
  badgeTone = 'coral',
  actions,
}: PageHeaderProps): JSX.Element {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-navy/10 pb-5">
      <div>
        {eyebrow || badgeLabel ? (
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            {eyebrow ? (
              <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-navy-muted">
                {eyebrow}
              </span>
            ) : null}
            {badgeLabel ? <StatusBadge tone={badgeTone}>{badgeLabel}</StatusBadge> : null}
          </div>
        ) : null}
        <h1 className="font-display text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 max-w-[660px] text-sm text-navy-muted">{description}</p>
        ) : null}
      </div>

      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
