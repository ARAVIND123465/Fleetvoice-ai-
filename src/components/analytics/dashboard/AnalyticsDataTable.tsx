import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/shared/EmptyState';

export interface AnalyticsTableRow {
  id: string;
  cells: string[];
  linkTo?: string;
}

export function AnalyticsDataTable({
  title,
  headers,
  rows,
}: {
  title: string;
  headers: ReadonlyArray<string>;
  rows: ReadonlyArray<AnalyticsTableRow>;
}): JSX.Element {
  return (
    <section className="fv-card space-y-3 p-5 text-xs">
      <strong className="block font-display text-base font-semibold text-navy">{title}</strong>
      {rows.length === 0 ? (
        <EmptyState
          title="No matching operational rows"
          description="Select a broader timeframe or inspect another workspace."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
                {headers.map((h) => (
                  <th key={h} className="px-3 py-2.5 font-semibold">
                    {h}
                  </th>
                ))}
                <th className="px-3 py-2.5 text-right font-semibold">Drill-down</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-frost/50">
                  {r.cells.map((cell, i) => (
                    <td
                      key={`${r.id}-c${i}`}
                      className={`px-3 py-2.5 ${i === 0 ? 'font-mono font-semibold text-navy' : 'text-navy'}`}
                    >
                      {cell}
                    </td>
                  ))}
                  <td className="px-3 py-2.5 text-right">
                    {r.linkTo ? (
                      <Link
                        to={r.linkTo}
                        className="inline-flex items-center gap-1 font-semibold text-coral-deep hover:underline"
                      >
                        Inspect
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    ) : (
                      <span className="text-navy-muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
