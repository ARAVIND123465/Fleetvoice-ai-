import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Check, Clock, Fuel, MessageSquare, PhoneCall, Truck } from 'lucide-react';
import { WORKFLOW_CARDS, type WorkflowCardData } from '@/data/workflow';
import { useInView, useReducedMotion } from '@/hooks';
import { cn } from '@/lib/utils';
import { Reveal } from '@/components/common/Reveal';
import { TiltCard } from '@/components/common/TiltCard';
import { buttonVariants } from '@/components/ui/buttonVariants';

function StepIcon({ name }: { name: WorkflowCardData['stepIcons'][number] }): JSX.Element {
  const cls = 'h-4 w-4';
  switch (name) {
    case 'clock':
      return <Clock className={cls} aria-hidden="true" />;
    case 'phone':
      return <PhoneCall className={cls} aria-hidden="true" />;
    case 'message':
      return <MessageSquare className={cls} aria-hidden="true" />;
    case 'fuel':
      return <Fuel className={cls} aria-hidden="true" />;
    case 'check':
      return <Check className={cls} aria-hidden="true" />;
    case 'calendar':
      return <Calendar className={cls} aria-hidden="true" />;
    case 'truck':
      return <Truck className={cls} aria-hidden="true" />;
  }
}

function WorkflowStepper({
  icons,
  active,
}: {
  icons: WorkflowCardData['stepIcons'];
  active: boolean;
}): JSX.Element {
  const reducedMotion = useReducedMotion();
  const [step, setStep] = useState<number>(() => (reducedMotion ? icons.length - 1 : 0));

  useEffect(() => {
    if (reducedMotion) {
      setStep(icons.length - 1);
      return;
    }
    if (!active) return;

    const timer = window.setTimeout(
      () => {
        setStep((prev) => (prev + 1) % (icons.length + 1));
      },
      step === 0 ? 1400 : 1100,
    );

    return () => window.clearTimeout(timer);
  }, [active, step, icons.length, reducedMotion]);

  return (
    <div className="my-4 flex items-center" aria-hidden="true">
      {icons.map((icon, idx) => {
        const done = idx < step;
        const current = idx === step;
        return (
          <div key={`${icon}-${idx}`} className="contents">
            <div
              className={cn(
                'grid h-9 w-9 flex-none place-items-center rounded-full border-[1.5px] transition-all duration-300',
                done && 'border-navy bg-navy text-frost',
                current &&
                  'border-coral bg-coral text-navy shadow-[0_0_0_6px_rgba(255,122,89,0.28)]',
                !done && !current && 'border-navy/15 bg-surface text-navy',
              )}
            >
              <StepIcon name={icon} />
            </div>
            {idx < icons.length - 1 ? (
              <div className="relative h-0.5 flex-1 overflow-hidden bg-navy/15">
                <span
                  className={cn(
                    'absolute inset-0 origin-left bg-navy transition-transform duration-500',
                    done ? 'scale-x-100' : 'scale-x-0',
                  )}
                />
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function Workflow(): JSX.Element {
  const [sectionRef, isInView] = useInView<HTMLElement>({ threshold: 0.2 });

  return (
    <section
      id="flow"
      ref={sectionRef}
      className="dark-surface section-shell bg-grad-flow animate-grad-shift text-frost"
    >
      <div className="mx-auto max-w-[1100px] px-5">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.13em] text-powder-soft">
          Workflow Automation
        </p>
        <Reveal>
          <h2 className="heading-grad-light font-display text-[clamp(30px,4.8vw,54px)] font-semibold leading-[1.06] tracking-[-0.03em]">
            From conversation to <span className="gradient-text-on-dark">resolution</span>
          </h2>
        </Reveal>
        <Reveal delay={0.08}>
          <div className="mb-9 mt-3 flex flex-wrap items-end justify-between gap-4">
            <p className="max-w-[580px] text-[17px] text-powder-soft">
              FleetVoice AI phones drivers, warehouses and customers in sequence, executes
              authorized workflows and routes exceptions for human approval.
            </p>
            <Link to="/solutions" className={cn(buttonVariants({ variant: 'light' }), 'shrink-0')}>
              View Solutions
            </Link>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {WORKFLOW_CARDS.map((card, idx) => (
            <Reveal key={card.id} delay={idx * 0.1}>
              <TiltCard className="h-full text-navy">
                <h3 className="font-display text-xl font-semibold tracking-tight text-navy">
                  {card.title}
                </h3>
                <WorkflowStepper icons={card.stepIcons} active={isInView} />
                <p className="text-[15px] text-navy-muted">{card.description}</p>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
