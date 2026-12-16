import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  INTEGRATION_CATEGORIES,
  INTEGRATION_ITEMS,
  type IntegrationCategory,
  type IntegrationItem,
} from '@/data/integrations';
import { useDocumentTitle } from '@/hooks';
import { cn } from '@/lib/utils';
import { PageHero } from '@/components/common/PageHero';
import { Reveal } from '@/components/common/Reveal';
import { TiltCard } from '@/components/common/TiltCard';
import { FinalCTA } from '@/components/FinalCTA';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';

export default function IntegrationsPage(): JSX.Element {
  useDocumentTitle('Integrations');

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [category, setCategory] = useState<IntegrationCategory>('All');
  const [selectedItem, setSelectedItem] = useState<IntegrationItem | null>(null);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return INTEGRATION_ITEMS.filter((item) => {
      const catMatch = category === 'All' || item.category === category;
      const queryMatch =
        q === '' ||
        item.name.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return catMatch && queryMatch;
    });
  }, [searchQuery, category]);

  return (
    <>
      <PageHero
        eyebrow="Integrations Directory"
        badge="Simulated & Planned"
        titlePrefix="Connect voice workflows to your logistics"
        titleHighlight="stack"
        description="Explore planned and simulated integration patterns across TMS, GPS telematics, ERP, CRM, communication channels, REST APIs, webhooks and MCP servers."
        primaryAction={{ label: 'Book a Demo', to: '/demo' }}
      />

      <section className="section-shell bg-grad-light text-navy">
        <div className="mx-auto max-w-[1100px] px-5">
          <div className="mb-6 flex flex-col gap-4">
            <div className="relative max-w-md">
              <label htmlFor="integration-search" className="sr-only">
                Search integrations
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-muted"
                aria-hidden="true"
              />
              <input
                id="integration-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search integrations (e.g. TMS, GPS, Webhooks)..."
                className="min-h-[44px] w-full rounded-xl border border-navy/20 bg-surface py-2.5 pl-10 pr-4 text-sm text-navy placeholder:text-navy-muted"
              />
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Integration categories">
              {INTEGRATION_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={category === cat}
                  onClick={() => setCategory(cat)}
                  className={cn(
                    'min-h-[40px] rounded-full border px-3.5 text-xs font-semibold transition-colors',
                    category === cat
                      ? 'border-navy bg-navy text-surface'
                      : 'border-navy/20 bg-surface text-navy hover:bg-frost',
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="fv-card text-sm text-navy-muted">
              No integrations match &ldquo;{searchQuery}&rdquo; in {category}.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredItems.map((item, idx) => (
                <Reveal key={item.id} delay={idx * 0.04}>
                  <TiltCard className="flex h-full flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
                          {item.category}
                        </span>
                        <Badge>{item.status}</Badge>
                      </div>
                      <h2 className="mt-2 font-display text-xl font-semibold text-navy">
                        {item.name}
                      </h2>
                      <p className="mt-2 text-sm text-navy-muted">{item.summary}</p>
                    </div>

                    <div className="mt-5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedItem(item)}
                      >
                        View Integration Details
                      </Button>
                    </div>
                  </TiltCard>
                </Reveal>
              ))}
            </div>
          )}

          <p className="mt-6 text-xs text-navy-muted">
            Note: Connectors shown above represent simulated workflows or planned API/webhook
            patterns; no official third-party vendor partnerships are claimed.
          </p>
        </div>
      </section>

      <Dialog
        open={selectedItem !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedItem(null);
        }}
      >
        <DialogContent aria-describedby="integration-detail-desc">
          <div className="flex items-center gap-2">
            <Badge>{selectedItem?.status ?? 'Planned'}</Badge>
            <span className="text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
              {selectedItem?.category ?? ''}
            </span>
          </div>
          <DialogTitle className="mt-3">{selectedItem?.name ?? ''}</DialogTitle>
          <DialogDescription id="integration-detail-desc">
            {selectedItem?.summary ?? ''}
          </DialogDescription>

          {selectedItem ? (
            <div className="mt-4 space-y-3 text-xs">
              <div className="rounded-xl border border-navy/10 bg-frost p-3">
                <strong className="block text-navy">Sync mode</strong>
                <span className="text-navy-muted">{selectedItem.syncDirection}</span>
              </div>
              <div className="rounded-xl border border-navy/10 bg-frost p-3 font-mono text-navy">
                {selectedItem.sampleTrigger}
              </div>
              <ul className="list-disc space-y-1 pl-5 text-navy-muted">
                {selectedItem.capabilities.map((cap) => (
                  <li key={cap}>{cap}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-6 flex justify-end">
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Close
              </Button>
            </DialogClose>
          </div>
        </DialogContent>
      </Dialog>

      <FinalCTA />
    </>
  );
}
