import { Link } from 'react-router-dom';
import { PRICING_COMPARISON_ROWS, PRICING_FAQ_ITEMS } from '@/data/pricingPage';
import { useDocumentTitle } from '@/hooks';
import { PageHero } from '@/components/common/PageHero';
import { Reveal } from '@/components/common/Reveal';
import { FinalCTA } from '@/components/FinalCTA';
import { Pricing } from '@/components/Pricing';
import { SavingsEstimator } from '@/components/SavingsEstimator';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

export default function PricingPage(): JSX.Element {
  useDocumentTitle('Pricing');

  return (
    <>
      <PageHero
        eyebrow="Pricing"
        titlePrefix="Custom deployment plans for every"
        titleHighlight="fleet"
        description="Starter, Professional and Enterprise deployments scoped to your monthly call volume, languages and system integrations."
        primaryAction={{ label: 'Contact Sales', to: '/demo' }}
        secondaryAction={{ label: 'Explore Live Demo', to: '/demo' }}
      />

      {/* Three Custom Pricing Tiers */}
      <Pricing />

      {/* Feature Comparison Table */}
      <section className="relative z-10 py-14">
        <div className="mx-auto max-w-[1100px] px-5">
          <Reveal>
            <h2 className="heading-grad font-display text-[clamp(28px,4.5vw,48px)] font-semibold leading-[1.06] tracking-[-0.03em]">
              Compare plan <span className="gradient-text">capabilities</span>
            </h2>
          </Reveal>
          <p className="mb-8 mt-3 max-w-[600px] text-[17px] text-navy-muted">
            Usage-based billing is scoped around outbound and inbound call volume, supported
            languages, organization workspace controls and enterprise integrations.
          </p>

          <div className="fv-card overflow-x-auto p-4 md:p-6">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-navy/15 text-xs uppercase tracking-[0.08em] text-navy-muted">
                  <th className="py-3 pr-4 font-bold">Capability</th>
                  <th className="py-3 pr-4 font-bold text-navy">Starter (Custom)</th>
                  <th className="py-3 pr-4 font-bold text-navy">Professional (Custom)</th>
                  <th className="py-3 font-bold text-navy">Enterprise (Custom)</th>
                </tr>
              </thead>
              <tbody>
                {PRICING_COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature} className="border-b border-navy/10 last:border-b-0">
                    <th scope="row" className="py-3.5 pr-4 font-semibold text-navy">
                      {row.feature}
                    </th>
                    <td className="py-3.5 pr-4 text-navy-muted">{row.starter}</td>
                    <td className="py-3.5 pr-4 text-navy">{row.professional}</td>
                    <td className="py-3.5 text-navy-muted">{row.enterprise}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-navy/15 bg-surface p-6">
            <div>
              <h3 className="font-display text-xl font-semibold text-navy">
                Usage-based scoping without guesswork
              </h3>
              <p className="mt-1 text-sm text-navy-muted">
                Share your daily call volume and integration targets to receive a custom proposal.
              </p>
            </div>
            <Link to="/demo" className="btn-primary">
              Contact Sales
            </Link>
          </div>
        </div>
      </section>

      <SavingsEstimator />

      {/* Pricing FAQ */}
      <section className="relative z-10 py-14">
        <div className="mx-auto max-w-[760px] px-5">
          <h2 className="heading-grad mb-6 font-display text-3xl font-semibold tracking-tight md:text-4xl">
            Pricing <span className="gradient-text">questions</span>
          </h2>
          <Accordion type="single" collapsible className="w-full">
            {PRICING_FAQ_ITEMS.map((item) => (
              <AccordionItem key={item.id} value={item.id}>
                <AccordionTrigger>{item.question}</AccordionTrigger>
                <AccordionContent>{item.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      <FinalCTA />
    </>
  );
}
