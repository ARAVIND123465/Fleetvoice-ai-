import { MARQUEE_ITEMS } from '@/data/hero';
import { useReducedMotion } from '@/hooks';
import { cn } from '@/lib/utils';

export function Marquee(): JSX.Element {
  const reducedMotion = useReducedMotion();
  const items = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];

  return (
    <section aria-label="Logistics operations coverage" className="mt-14">
      <div className="mx-auto mb-5 max-w-[1100px] px-5 text-center">
        <h2 className="heading-grad font-display text-2xl font-semibold tracking-tight md:text-3xl">
          Built for every mile of <span className="gradient-text">logistics</span>
        </h2>
      </div>

      <div
        aria-hidden="true"
        className="flex overflow-hidden border-y border-navy/15 bg-surface/45 py-3.5"
      >
        <div
          className={cn(
            'flex w-max items-center gap-10 whitespace-nowrap text-xl font-bold tracking-tight text-navy-muted',
            !reducedMotion && 'animate-marquee',
          )}
        >
          {items.map((item, idx) => (
            <span key={`${item}-${idx}`} className="inline-flex items-center gap-10">
              <span>{item}</span>
              <span>·</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
