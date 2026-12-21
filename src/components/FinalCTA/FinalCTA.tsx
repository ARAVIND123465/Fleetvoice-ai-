import { Mic } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePublicVoiceDemoTrigger } from '@/components/common/usePublicVoiceDemoTrigger';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { cn } from '@/lib/utils';

export function FinalCTA(): JSX.Element {
  const { openDemo } = usePublicVoiceDemoTrigger();
  return (
    <section
      id="demo"
      className="dark-surface bg-grad-final mx-2 my-4 animate-grad-shift rounded-section py-20 text-center text-frost md:mx-3 md:py-24"
    >
      <div className="mx-auto max-w-[1100px] px-5">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.13em] text-powder-soft">
          Intelligence in every mile
        </p>
        <h2 className="heading-grad-light font-display text-[clamp(30px,4.8vw,54px)] font-semibold leading-[1.06] tracking-[-0.03em]">
          Keep your fleet <span className="gradient-text-on-dark">moving</span>
        </h2>
        <p className="mx-auto mb-7 mt-4 max-w-[540px] text-[17px] text-powder-soft">
          FleetVoice AI helps transportation companies automate driver communication, coordinate
          shipment delays, manage vehicle breakdowns and update logistics systems through
          multilingual voice agents.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => openDemo()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-coral px-5 py-2.5 text-xs font-bold uppercase tracking-[0.08em] text-navy shadow-sm transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-frost"
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
            <span>Let&apos;s Talk</span>
          </button>
          <a
            href="mailto:hello@example.com?subject=FleetVoice%20AI%20Demo%20Request"
            className={cn(buttonVariants({ variant: 'light' }))}
          >
            Book a Demo
          </a>
          <Link
            to="/demo"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-frost/30 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-frost transition-colors hover:bg-surface/10"
          >
            Explore Live Demo
          </Link>
        </div>
      </div>
    </section>
  );
}
