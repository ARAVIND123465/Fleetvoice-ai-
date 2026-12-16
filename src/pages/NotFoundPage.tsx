import { Link } from 'react-router-dom';
import { useDocumentTitle } from '@/hooks';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { cn } from '@/lib/utils';

export default function NotFoundPage(): JSX.Element {
  useDocumentTitle('Page Not Found');

  return (
    <section className="mx-auto max-w-[760px] px-5 py-24 text-center">
      <p className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-coral-deep">
        404 Error
      </p>
      <h1 className="heading-grad font-display text-[clamp(36px,6vw,64px)] font-semibold leading-[1.06] tracking-[-0.03em]">
        Route not <span className="gradient-text">found</span>
      </h1>
      <p className="mx-auto mt-4 max-w-[480px] text-base text-navy-muted">
        The page you requested does not exist or has moved. Return to FleetVoice AI home or explore
        the product overview and live demo.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn-primary">
          Back to Home
        </Link>
        <Link to="/product" className={cn(buttonVariants({ variant: 'outline' }))}>
          Product Overview
        </Link>
        <Link to="/demo" className={cn(buttonVariants({ variant: 'outline' }))}>
          Explore Live Demo
        </Link>
      </div>
    </section>
  );
}
