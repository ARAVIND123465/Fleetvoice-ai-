import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps): JSX.Element {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-navy/20 bg-surface/80 px-6 py-12 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-powder-soft text-navy">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </span>
      <h2 className="mt-4 font-display text-xl font-semibold text-navy">{title}</h2>
      <p className="mt-1.5 max-w-[420px] text-sm text-navy-muted">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
