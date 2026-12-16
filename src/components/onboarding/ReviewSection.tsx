import type { ReactNode } from 'react';
import { Pencil } from 'lucide-react';
import { Link } from 'react-router-dom';

interface ReviewSectionProps {
  title: string;
  editTo: string;
  children: ReactNode;
}

export function ReviewSection({ title, editTo, children }: ReviewSectionProps): JSX.Element {
  return (
    <section className="rounded-2xl border border-navy/15 bg-surface p-5">
      <div className="flex items-center justify-between gap-3 border-b border-navy/10 pb-3">
        <h2 className="font-display text-lg font-semibold text-navy">{title}</h2>
        <Link
          to={editTo}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-navy/15 bg-frost px-3 py-1 text-xs font-semibold text-navy transition-colors hover:bg-powder-soft"
        >
          <Pencil className="h-3 w-3" aria-hidden="true" />
          <span>Edit</span>
        </Link>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}
