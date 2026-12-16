import { useState } from 'react';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { EXCEPTION_SCENARIOS, type ExceptionScenarioId } from '@/data/productPages';
import { useDocumentTitle } from '@/hooks';
import { cn } from '@/lib/utils';
import { PageHero } from '@/components/common/PageHero';
import { Reveal } from '@/components/common/Reveal';
import { FinalCTA } from '@/components/FinalCTA';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function ExceptionManagementPage(): JSX.Element {
  useDocumentTitle('Exception Management');
  const [scenarioId, setScenarioId] = useState<ExceptionScenarioId>('breakdown');
  const [approvedIds, setApprovedIds] = useState<Record<string, boolean>>({});

  const scenario =
    EXCEPTION_SCENARIOS.find((item) => item.id === scenarioId) ?? EXCEPTION_SCENARIOS[0];
  const isApproved = Boolean(approvedIds[scenario.id]);

  return (
    <>
      <PageHero
        eyebrow="Exception Management"
        badge="Simulated lifecycle"
        titlePrefix="Resolve road exceptions with structured"
        titleHighlight="recovery"
        description="Follow how FleetVoice AI moves from event detection through multilingual voice verification, incident creation, recovery planning and human approval."
        primaryAction={{ label: 'Explore Live Demo', to: '/demo' }}
      />

      <section className="section-shell bg-grad-call animate-grad-shift text-navy">
        <div className="mx-auto max-w-[1100px] px-5">
          <Reveal>
            <h2 className="heading-grad font-display text-[clamp(28px,4.5vw,48px)] font-semibold leading-[1.06] tracking-[-0.03em]">
              Choose an operational <span className="gradient-text">exception</span>
            </h2>
          </Reveal>
          <p className="mb-6 mt-3 max-w-[580px] text-[17px] text-navy-onBlue">
            Inspect the six-stage incident lifecycle across common road, warehouse and delivery
            scenarios.
          </p>

          <div role="group" aria-label="Exception scenarios" className="mb-6 flex flex-wrap gap-2">
            {EXCEPTION_SCENARIOS.map((item) => {
              const active = item.id === scenario.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setScenarioId(item.id)}
                  className={cn(
                    'min-h-[44px] rounded-full border px-4 py-2 text-sm font-semibold transition-all',
                    active
                      ? 'border-navy bg-navy text-surface'
                      : 'border-navy/20 bg-surface text-navy hover:-translate-y-0.5',
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="fv-card">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-navy/10 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>Simulated</Badge>
                  <span className="text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
                    {scenario.vehicleId} · {scenario.shipmentId}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-2xl font-semibold text-navy">
                  {scenario.label}
                </h3>
                <p className="mt-1 text-sm text-navy-muted">{scenario.summary}</p>
              </div>

              {scenario.requiresApproval ? (
                <div className="flex items-center gap-2">
                  {isApproved ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3.5 py-2 text-xs font-bold text-success">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Recovery Approved (Simulated)
                    </span>
                  ) : (
                    <Button
                      type="button"
                      variant="primary"
                      onClick={() => setApprovedIds((prev) => ({ ...prev, [scenario.id]: true }))}
                    >
                      <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                      Approve Recovery Plan
                    </Button>
                  )}
                </div>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-powder-soft px-3.5 py-2 text-xs font-bold text-navy">
                  Auto-authorized by policy
                </span>
              )}
            </div>

            <ol className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {scenario.events.map((ev, idx) => (
                <li key={ev.stage} className="rounded-2xl border border-navy/10 bg-frost p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-[0.08em] text-coral-deep">
                      0{idx + 1} · {ev.stage}
                    </span>
                    <span className="text-[11px] font-semibold text-navy-muted">{ev.owner}</span>
                  </div>
                  <p className="mt-2 text-sm text-navy">{ev.detail}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <FinalCTA />
    </>
  );
}
