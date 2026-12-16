import { PRICING_TIERS } from '@/data/pricing';
import { cn } from '@/lib/utils';
import { Reveal } from '@/components/common/Reveal';
import { TiltCard } from '@/components/common/TiltCard';
import { buttonVariants } from '@/components/ui/buttonVariants';

export function Pricing(): JSX.Element {
  return (
    <section id="pricing" className="section-shell bg-grad-light text-navy">
      <div className="mx-auto max-w-[1100px] px-5">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.13em] text-navy-muted">
          Pricing
        </p>
        <Reveal>
          <h2 className="heading-grad font-display text-[clamp(30px,4.8vw,54px)] font-semibold leading-[1.06] tracking-[-0.03em]">
            Flexible plans for every <span className="gradient-text">fleet</span>
          </h2>
        </Reveal>
        <Reveal delay={0.08}>
          <p className="mb-9 mt-3 max-w-[580px] text-[17px] text-navy-muted">
            Scoped to your fleet call volume, supported languages and logistics integrations.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {PRICING_TIERS.map((tier, idx) => (
            <Reveal key={tier.id} delay={idx * 0.1}>
              <TiltCard
                className={cn(
                  'flex h-full flex-col justify-between',
                  tier.featured && 'dark-surface border-transparent bg-navy bg-none text-frost',
                )}
              >
                <div>
                  <h3
                    className={cn(
                      'font-display text-xl font-semibold tracking-tight',
                      tier.featured ? 'text-frost' : 'text-navy',
                    )}
                  >
                    {tier.name}
                  </h3>
                  <p
                    className={cn(
                      'mt-1.5 text-sm',
                      tier.featured ? 'text-powder-soft' : 'text-navy-muted',
                    )}
                  >
                    {tier.description}
                  </p>
                  <div
                    className={cn(
                      'mt-3 font-display text-4xl font-semibold',
                      tier.featured ? 'text-frost' : 'text-navy',
                    )}
                  >
                    {tier.priceLabel}
                  </div>
                  <ul
                    className={cn(
                      'my-5 list-disc space-y-1.5 pl-5 text-[15px]',
                      tier.featured ? 'text-powder-soft' : 'text-navy-muted',
                    )}
                  >
                    {tier.features.map((feat) => (
                      <li key={feat}>{feat}</li>
                    ))}
                  </ul>
                </div>

                <a
                  href="#demo"
                  className={cn(
                    buttonVariants({
                      variant: tier.featured ? 'light' : 'outline',
                    }),
                    'w-fit',
                  )}
                >
                  {tier.ctaLabel}
                </a>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
