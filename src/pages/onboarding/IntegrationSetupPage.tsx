import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  INTEGRATION_CATEGORIES,
  INTEGRATION_ITEMS,
  type IntegrationCategory,
  type IntegrationItem,
} from '@/data/integrations';
import { useDocumentTitle } from '@/hooks';
import { OnboardingLayout } from '@/layouts/OnboardingLayout';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { cn } from '@/lib/utils';
import { IntegrationSelectionCard } from '@/components/onboarding/IntegrationSelectionCard';
import { OnboardingFooter } from '@/components/onboarding/OnboardingFooter';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';

export default function IntegrationSetupPage(): JSX.Element {
  useDocumentTitle('Onboarding · Integrations');
  const navigate = useNavigate();

  const selectedIntegrations = useOnboardingStore((s) => s.selectedIntegrations);
  const toggleIntegration = useOnboardingStore((s) => s.toggleIntegration);
  const markIntegrationsStepComplete = useOnboardingStore((s) => s.markIntegrationsStepComplete);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [category, setCategory] = useState<IntegrationCategory>('All');
  const [detailItem, setDetailItem] = useState<IntegrationItem | null>(null);

  const filtered = useMemo(() => {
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

  const handleNext = (): void => {
    markIntegrationsStepComplete();
    navigate('/onboarding/review');
  };

  return (
    <OnboardingLayout
      stepId="integrations"
      title="Select integration preferences"
      description="Mark planned or simulated logistics connectors to prepare for workspace setup. No API keys or credentials are requested."
    >
      <div className="space-y-5">
        <div className="relative max-w-md">
          <label htmlFor="onboarding-integration-search" className="sr-only">
            Search integrations
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-muted"
            aria-hidden="true"
          />
          <input
            id="onboarding-integration-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search TMS, GPS, ERP, Webhooks..."
            className="min-h-[44px] w-full rounded-xl border border-navy/20 bg-surface py-2.5 pl-10 pr-4 text-sm text-navy"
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
                'min-h-[38px] rounded-full border px-3.5 text-xs font-semibold transition-colors',
                category === cat
                  ? 'border-navy bg-navy text-surface'
                  : 'border-navy/20 bg-surface text-navy hover:bg-frost',
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-navy/15 bg-frost p-6 text-sm text-navy-muted">
            No integrations match &ldquo;{searchQuery}&rdquo; in {category}.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {filtered.map((item) => (
              <IntegrationSelectionCard
                key={item.id}
                item={item}
                selected={selectedIntegrations.includes(item.id)}
                onToggleSelect={() => toggleIntegration(item.id)}
                onInspect={() => setDetailItem(item)}
              />
            ))}
          </div>
        )}

        <p className="text-xs text-navy-muted">
          Selected ({selectedIntegrations.length}): Marked for later setup inside the workspace
          Integrations Marketplace &amp; MCP Studio (`/app/integrations`). No official partnerships
          are claimed and no external connections are established.
        </p>
      </div>

      <Dialog
        open={detailItem !== null}
        onOpenChange={(open) => {
          if (!open) setDetailItem(null);
        }}
      >
        <DialogContent aria-describedby="onboarding-int-desc">
          <div className="flex items-center gap-2">
            <Badge>{detailItem?.status ?? 'Planned'}</Badge>
            <span className="text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
              {detailItem?.category ?? ''}
            </span>
          </div>
          <DialogTitle className="mt-3">{detailItem?.name ?? ''}</DialogTitle>
          <DialogDescription id="onboarding-int-desc">
            {detailItem?.summary ?? ''}
          </DialogDescription>
          {detailItem ? (
            <div className="mt-4 space-y-2.5 text-xs">
              <div className="rounded-xl border border-navy/10 bg-frost p-3">
                <strong className="block text-navy">Sync direction</strong>
                <span className="text-navy-muted">{detailItem.syncDirection}</span>
              </div>
              <div className="rounded-xl border border-navy/10 bg-frost p-3 font-mono text-navy">
                {detailItem.sampleTrigger}
              </div>
            </div>
          ) : null}
          <div className="mt-5 flex justify-end">
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Close
              </Button>
            </DialogClose>
          </div>
        </DialogContent>
      </Dialog>

      <OnboardingFooter
        onBack={() => navigate('/onboarding/team')}
        onSkip={handleNext}
        skipLabel="Skip for now"
        onSaveAndExit={() => navigate('/')}
        hideContinue
      />
      <div className="mt-3 flex justify-end">
        <Button type="button" variant="primary" onClick={handleNext}>
          Continue to Review
        </Button>
      </div>
    </OnboardingLayout>
  );
}
