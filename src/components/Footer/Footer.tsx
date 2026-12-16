import { Link } from 'react-router-dom';
import { FOOTER_COLUMNS } from '@/data/footer';
import type { PlaceholderPageInfo } from '@/components/common/PlaceholderDialog';

interface FooterProps {
  onOpenPlaceholder: (item: PlaceholderPageInfo) => void;
}

export function Footer({ onOpenPlaceholder }: FooterProps): JSX.Element {
  return (
    <footer className="mt-10 border-t border-navy/15 bg-surface/50 px-5 py-12 text-navy">
      <div className="mx-auto max-w-[1100px]">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[1.4fr_repeat(5,minmax(0,1fr))]">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-navy"
            >
              <span
                aria-hidden="true"
                className="grid h-8 w-8 place-items-center rounded-[9px] bg-navy text-sm font-extrabold text-frost"
              >
                F
              </span>
              <span>FleetVoice AI</span>
            </Link>
            <p className="mt-3 text-xs font-bold uppercase tracking-[0.1em] text-coral-deep">
              Voice AI for Logistics Operations
            </p>
            <p className="mt-2 max-w-[260px] text-sm text-navy-muted">
              Intelligence in every mile. Multilingual voice agents for driver communication,
              shipment delays and breakdowns.
            </p>
          </div>

          {FOOTER_COLUMNS.map((column) => (
            <div key={column.heading}>
              <h3 className="font-sans text-xs font-bold uppercase tracking-[0.1em] text-navy">
                {column.heading}
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-navy-muted">
                {column.links.map((link) => (
                  <li key={link.label}>
                    {link.to ? (
                      <Link
                        to={link.to}
                        className="inline-block py-0.5 transition-colors hover:text-navy"
                      >
                        {link.label}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (link.placeholder) onOpenPlaceholder(link.placeholder);
                        }}
                        className="py-0.5 text-left transition-colors hover:text-navy"
                      >
                        {link.label}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-navy/10 pt-6 text-xs text-navy-muted">
          <span>© FleetVoice AI · Intelligence in every mile.</span>
          <span>Front-end preview with simulated and illustrative sample data only.</span>
        </div>
      </div>
    </footer>
  );
}
