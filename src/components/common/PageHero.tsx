import { Link } from 'react-router-dom';
import { Reveal } from '@/components/common/Reveal';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { cn } from '@/lib/utils';

interface PageHeroAction {
  label: string;
  to: string;
}

interface PageHeroProps {
  eyebrow: string;
  badge?: string;
  titlePrefix: string;
  titleHighlight: string;
  titleSuffix?: string;
  description: string;
  primaryAction?: PageHeroAction;
  secondaryAction?: PageHeroAction;
}

export function PageHero({
  eyebrow,
  badge,
  titlePrefix,
  titleHighlight,
  titleSuffix,
  description,
  primaryAction,
  secondaryAction,
}: PageHeroProps): JSX.Element {
  return (
    <header className="relative z-10 pb-8 pt-12 md:pt-16">
      <div className="mx-auto max-w-[1100px] px-5">
        <div className="mb-3 flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-bold uppercase tracking-[0.13em] text-navy-muted">
            {eyebrow}
          </span>
          {badge ? <Badge>{badge}</Badge> : null}
        </div>

        <Reveal>
          <h1 className="heading-grad font-display text-[clamp(34px,5.5vw,64px)] font-semibold leading-[1.06] tracking-[-0.03em]">
            {titlePrefix} <span className="gradient-text">{titleHighlight}</span>
            {titleSuffix ? ` ${titleSuffix}` : null}
          </h1>
        </Reveal>

        <Reveal delay={0.08}>
          <p className="mt-4 max-w-[650px] text-lg text-navy-muted">{description}</p>
        </Reveal>

        {primaryAction || secondaryAction ? (
          <div className="mt-7 flex flex-wrap items-center gap-4">
            {primaryAction ? (
              <Link to={primaryAction.to} className="btn-primary">
                {primaryAction.label}
              </Link>
            ) : null}
            {secondaryAction ? (
              <Link to={secondaryAction.to} className={cn(buttonVariants({ variant: 'outline' }))}>
                {secondaryAction.label}
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>
    </header>
  );
}
