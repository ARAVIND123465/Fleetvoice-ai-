import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { PRODUCT_ARCHITECTURE_LAYERS, PRODUCT_MODULES } from '@/data/productPages';
import { useDocumentTitle } from '@/hooks';
import { cn } from '@/lib/utils';
import { PageHero } from '@/components/common/PageHero';
import { Reveal } from '@/components/common/Reveal';
import { TiltCard } from '@/components/common/TiltCard';
import { FinalCTA } from '@/components/FinalCTA';
import { Workflow } from '@/components/Workflow';
import { Badge } from '@/components/ui/badge';

export default function ProductOverviewPage(): JSX.Element {
  useDocumentTitle('Product Overview');
  const [selectedLayerId, setSelectedLayerId] = useState<string>(PRODUCT_ARCHITECTURE_LAYERS[0].id);

  const selectedLayer =
    PRODUCT_ARCHITECTURE_LAYERS.find((layer) => layer.id === selectedLayerId) ??
    PRODUCT_ARCHITECTURE_LAYERS[0];

  return (
    <>
      <PageHero
        eyebrow="Product Overview"
        badge="Voice AI for Logistics Operations"
        titlePrefix="Connect voice conversations to"
        titleHighlight="operational"
        titleSuffix="execution"
        description="FleetVoice AI turns phone calls with drivers, warehouses and customers into verified logistics updates, exception incidents and approved recovery actions."
        primaryAction={{ label: 'Explore Live Demo', to: '/demo' }}
        secondaryAction={{ label: 'Explore Integrations', to: '/integrations' }}
      />

      {/* Interactive Product & Architecture Visualization */}
      <section className="section-shell bg-grad-call animate-grad-shift text-navy">
        <div className="mx-auto max-w-[1100px] px-5">
          <div className="mb-3 flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-bold uppercase tracking-[0.13em] text-navy-onBlue">
              Voice AI Architecture
            </span>
            <Badge>Simulated</Badge>
          </div>
          <Reveal>
            <h2 className="heading-grad font-display text-[clamp(28px,4.5vw,48px)] font-semibold leading-[1.06] tracking-[-0.03em]">
              Inspect every stage from signal to <span className="gradient-text">system</span>
            </h2>
          </Reveal>
          <p className="mb-8 mt-3 max-w-[600px] text-[17px] text-navy-onBlue">
            Select a layer below to inspect how FleetVoice AI verifies drivers, enforces business
            rules and updates fleet records.
          </p>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.15fr_1fr]">
            <div className="flex flex-col gap-2.5" role="list" aria-label="Architecture layers">
              {PRODUCT_ARCHITECTURE_LAYERS.map((layer) => {
                const active = layer.id === selectedLayer.id;
                return (
                  <button
                    key={layer.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedLayerId(layer.id)}
                    className={cn(
                      'flex items-start gap-3.5 rounded-2xl border p-4 text-left transition-all',
                      active
                        ? 'border-navy bg-navy text-frost shadow-lg'
                        : 'border-navy/15 bg-surface text-navy hover:bg-frost',
                    )}
                  >
                    <span
                      className={cn(
                        'grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-extrabold',
                        active ? 'bg-coral text-navy' : 'bg-powder-soft text-navy',
                      )}
                    >
                      {layer.step}
                    </span>
                    <span>
                      <strong className="block font-display text-lg font-semibold">
                        {layer.title}
                      </strong>
                      <span
                        className={cn(
                          'mt-0.5 block text-sm',
                          active ? 'text-powder-soft' : 'text-navy-muted',
                        )}
                      >
                        {layer.summary}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="fv-card flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-navy/10 pb-3">
                  <span className="text-xs font-bold uppercase tracking-[0.12em] text-navy-muted">
                    Layer {selectedLayer.step} Preview
                  </span>
                  <Badge>Simulated</Badge>
                </div>
                <h3 className="mt-4 font-display text-2xl font-semibold text-navy">
                  {selectedLayer.title}
                </h3>
                <p className="mt-2 text-[15px] text-navy-muted">{selectedLayer.summary}</p>
                <div className="mt-5 rounded-xl border border-navy/15 bg-frost p-4 font-mono text-xs text-navy">
                  {selectedLayer.payloadExample}
                </div>
              </div>

              <div className="mt-6 flex items-center gap-2 rounded-xl border border-success/25 bg-success-soft p-3 text-xs font-semibold text-navy">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                <span>Authorized policies control which updates run automatically.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Product Modules Overview */}
      <section className="section-shell bg-grad-light text-navy">
        <div className="mx-auto max-w-[1100px] px-5">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.13em] text-navy-muted">
            Platform Modules
          </p>
          <Reveal>
            <h2 className="heading-grad font-display text-[clamp(28px,4.5vw,48px)] font-semibold leading-[1.06] tracking-[-0.03em]">
              Core capabilities across the <span className="gradient-text">fleet</span>
            </h2>
          </Reveal>
          <p className="mb-8 mt-3 max-w-[580px] text-[17px] text-navy-muted">
            Each module solves a specific logistics communication workflow and shares structured
            call records across dispatch.
          </p>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {PRODUCT_MODULES.map((mod, idx) => (
              <Reveal key={mod.id} delay={idx * 0.06}>
                <TiltCard className="flex h-full flex-col justify-between">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-navy">{mod.title}</h3>
                    <p className="mt-2 text-[15px] text-navy-muted">{mod.description}</p>
                  </div>
                  <Link
                    to={mod.to}
                    className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-navy underline decoration-navy/30 underline-offset-4 hover:decoration-coral-deep"
                  >
                    <span>Explore module</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Operational Workflows */}
      <Workflow />

      {/* Human Approval & Escalation */}
      <section className="relative z-10 py-16">
        <div className="mx-auto max-w-[1100px] px-5">
          <div className="fv-card grid grid-cols-1 items-center gap-8 md:grid-cols-[1.2fr_1fr]">
            <div>
              <div className="mb-2 flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-coral-deep" aria-hidden="true" />
                <span className="text-xs font-bold uppercase tracking-[0.12em] text-navy-muted">
                  Human Approval &amp; Escalation
                </span>
              </div>
              <h2 className="heading-grad font-display text-3xl font-semibold tracking-tight md:text-4xl">
                Dispatchers stay in <span className="gradient-text">control</span> of exceptions
              </h2>
              <p className="mt-3 text-[15px] text-navy-muted">
                Routine check-ins and minor delay notifications run within pre-authorized limits.
                Breakdowns, replacement vehicles and cost-bearing decisions pause for dispatcher
                approval with full call context attached.
              </p>
            </div>
            <div className="rounded-2xl border border-navy/15 bg-frost p-5">
              <Badge>Simulated approval gate</Badge>
              <strong className="mt-3 block font-display text-lg font-semibold text-navy">
                KA-01 · Replacement Truck Dispatch
              </strong>
              <p className="mt-1 text-sm text-navy-muted">
                Driver verified on SHP-4812. Salem depot standby unit ready. Awaiting dispatcher
                confirmation before release.
              </p>
              <Link to="/product/exception-management" className="btn-primary mt-4">
                View Incident Details
              </Link>
            </div>
          </div>
        </div>
      </section>

      <FinalCTA />
    </>
  );
}
