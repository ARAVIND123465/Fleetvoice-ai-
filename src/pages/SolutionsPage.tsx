import { Link } from 'react-router-dom';
import { INDUSTRY_SOLUTIONS } from '@/data/solutions';
import { useDocumentTitle } from '@/hooks';
import { PageHero } from '@/components/common/PageHero';
import { Reveal } from '@/components/common/Reveal';
import { TiltCard } from '@/components/common/TiltCard';
import { FinalCTA } from '@/components/FinalCTA';
import { Badge } from '@/components/ui/badge';

export default function SolutionsPage(): JSX.Element {
  useDocumentTitle('Industry Solutions');

  return (
    <>
      <PageHero
        eyebrow="Industry Solutions"
        badge="Voice AI for Logistics Operations"
        titlePrefix="Built for every team moving"
        titleHighlight="freight"
        description="See how fleet operators, transportation companies, freight carriers, warehouses, last-mile fleets and cold-chain teams resolve phone bottlenecks."
        primaryAction={{ label: 'Explore Live Demo', to: '/demo' }}
        secondaryAction={{ label: 'Book a Demo', to: '/demo' }}
      />

      <div className="mx-auto mb-6 max-w-[1100px] px-5">
        <div className="flex flex-wrap gap-2" aria-label="Industry quick navigation">
          {INDUSTRY_SOLUTIONS.map((sol) => (
            <a
              key={sol.id}
              href={`#${sol.anchorId}`}
              className="rounded-full border border-navy/15 bg-surface px-4 py-2 text-xs font-semibold text-navy transition-colors hover:bg-powder-soft"
            >
              {sol.title}
            </a>
          ))}
        </div>
      </div>

      <section className="section-shell bg-grad-light text-navy">
        <div className="mx-auto max-w-[1100px] space-y-8 px-5">
          {INDUSTRY_SOLUTIONS.map((solution, idx) => (
            <Reveal key={solution.id} delay={idx * 0.04}>
              <article id={solution.anchorId} className="scroll-mt-28">
                <TiltCard>
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr]">
                    <div>
                      <h2 className="heading-grad font-display text-2xl font-semibold tracking-tight md:text-3xl">
                        {solution.title}
                      </h2>

                      <div className="mt-4 space-y-3 text-[15px]">
                        <div>
                          <strong className="text-xs font-bold uppercase tracking-[0.08em] text-coral-deep">
                            Operational problem
                          </strong>
                          <p className="mt-1 text-navy-muted">{solution.problem}</p>
                        </div>
                        <div>
                          <strong className="text-xs font-bold uppercase tracking-[0.08em] text-navy">
                            How FleetVoice AI helps
                          </strong>
                          <p className="mt-1 text-navy">{solution.solution}</p>
                        </div>
                      </div>

                      <div className="mt-5 flex flex-wrap gap-2">
                        {solution.capabilities.map((cap) => (
                          <Link
                            key={cap.label}
                            to={cap.to}
                            className="inline-flex min-h-[36px] items-center rounded-full border border-navy/15 bg-frost px-3.5 py-1.5 text-xs font-semibold text-navy transition-colors hover:bg-powder-soft"
                          >
                            {cap.label} →
                          </Link>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col justify-between rounded-2xl border border-navy/10 bg-frost p-5">
                      <div>
                        <Badge>Simulated scenario</Badge>
                        <h3 className="mt-3 font-display text-lg font-semibold text-navy">
                          {solution.scenarioTitle}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-navy-muted">
                          {solution.scenarioDetail}
                        </p>
                      </div>
                      <Link
                        to="/demo"
                        className="mt-5 inline-flex text-xs font-bold uppercase tracking-[0.08em] text-navy underline decoration-navy/30 underline-offset-4 hover:decoration-coral-deep"
                      >
                        Explore Live Demo →
                      </Link>
                    </div>
                  </div>
                </TiltCard>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <FinalCTA />
    </>
  );
}
