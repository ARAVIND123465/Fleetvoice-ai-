import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { SIMULATED_BREAKDOWN_PIN } from '@/data/map';
import { useReducedMotion } from '@/hooks';
import { cn } from '@/lib/utils';
import { Reveal } from '@/components/common/Reveal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export function FleetMap(): JSX.Element {
  const reducedMotion = useReducedMotion();
  const [cardOpen, setCardOpen] = useState<boolean>(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const pinButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || typeof svg.pauseAnimations !== 'function') return;
    if (reducedMotion) svg.pauseAnimations();
    else svg.unpauseAnimations();
  }, [reducedMotion]);

  useEffect(() => {
    if (!cardOpen) return;
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setCardOpen(false);
        pinButtonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [cardOpen]);

  const closeCard = (restoreFocus: boolean): void => {
    setCardOpen(false);
    if (restoreFocus) {
      pinButtonRef.current?.focus();
    }
  };

  return (
    <section id="map" className="section-shell bg-grad-map animate-grad-shift text-navy">
      <div className="mx-auto max-w-[1100px] px-5">
        <div className="mb-3 flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-bold uppercase tracking-[0.13em] text-navy-muted">
            Exception Management
          </span>
          <Badge>Simulated</Badge>
        </div>

        <Reveal>
          <h2 className="heading-grad font-display text-[clamp(30px,4.8vw,54px)] font-semibold leading-[1.06] tracking-[-0.03em]">
            Know what&apos;s happening across your <span className="gradient-text">fleet</span>
          </h2>
        </Reveal>
        <Reveal delay={0.08}>
          <p className="mb-9 mt-3 max-w-[580px] text-[17px] text-navy-muted">
            When a vehicle stops unexpectedly, FleetVoice AI calls the driver, notifies the depot
            and updates the customer ETA. Select the breakdown pin to inspect incident details.
          </p>
        </Reveal>

        <Reveal>
          <div className="relative overflow-hidden rounded-[22px] border border-navy/15 bg-surface">
            <div className="relative w-full">
              <svg
                ref={svgRef}
                viewBox="0 0 640 300"
                role="img"
                aria-label="Simulated route map from Depot to Customer with truck moving along route and breakdown pin at KA-01"
                className="block h-auto w-full"
              >
                <rect width="640" height="300" fill="var(--fv-surface)" />
                <g stroke="var(--fv-dot)" strokeWidth="1">
                  <path d="M0 60H640M0 130H640M0 200H640M0 270H640M100 0V300M240 0V300M380 0V300M520 0V300" />
                </g>

                <path
                  id="fleet-route-path"
                  d="M40 240 C150 240 170 120 280 130 S440 60 600 70"
                  fill="none"
                  stroke="var(--fv-navy)"
                  strokeWidth="3"
                  strokeDasharray="6 8"
                  className={cn(!reducedMotion && 'animate-dash-move')}
                />

                <circle cx="40" cy="240" r="9" fill="var(--fv-navy)" />
                <text x="54" y="262" fontSize="12" fontWeight="600" fill="var(--fv-muted)">
                  Depot
                </text>

                <circle cx="600" cy="70" r="9" fill="var(--fv-success)" />
                <text x="530" y="52" fontSize="12" fontWeight="600" fill="var(--fv-muted)">
                  Customer
                </text>

                <circle
                  cx="280"
                  cy="130"
                  r="10"
                  fill="var(--fv-coral)"
                  className={cn(
                    'origin-center [transform-box:fill-box]',
                    !reducedMotion && 'animate-ping-ring',
                  )}
                />
                <circle
                  cx="280"
                  cy="130"
                  r="8"
                  fill="var(--fv-coral)"
                  stroke="var(--fv-navy)"
                  strokeWidth="2"
                />
                <text x="216" y="106" fontSize="12" fontWeight="700" fill="var(--fv-navy)">
                  Breakdown · {SIMULATED_BREAKDOWN_PIN.vehicleId}
                </text>

                <g aria-hidden="true">
                  <rect x="-14" y="-9" width="28" height="18" rx="5" fill="var(--fv-navy)" />
                  <circle cx="-8" cy="10" r="3.5" fill="var(--fv-muted)" />
                  <circle cx="8" cy="10" r="3.5" fill="var(--fv-muted)" />
                  <animateMotion dur="9s" repeatCount="indefinite" rotate="auto">
                    <mpath href="#fleet-route-path" />
                  </animateMotion>
                </g>
              </svg>

              <button
                ref={pinButtonRef}
                type="button"
                aria-expanded={cardOpen}
                aria-controls="pin-summary-card"
                aria-label="View simulated breakdown incident details for KA-01"
                onClick={() => setCardOpen((prev) => !prev)}
                className="group absolute left-[43.75%] top-[43.33%] z-10 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-[18px] w-[18px] rounded-full border-2 border-navy bg-coral transition-all duration-200 group-hover:scale-125 group-hover:shadow-[0_0_0_6px_rgba(255,122,89,0.35)]',
                    cardOpen && 'scale-125 shadow-[0_0_0_6px_rgba(255,122,89,0.35)]',
                  )}
                />
              </button>
            </div>

            <AnimatePresence>
              {cardOpen ? (
                <motion.div
                  id="pin-summary-card"
                  role="region"
                  aria-label="Simulated incident details"
                  initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: 8 }}
                  transition={{ duration: 0.2 }}
                  className="z-20 border-t border-navy/15 bg-surface p-4 md:absolute md:bottom-14 md:right-4 md:w-[350px] md:rounded-2xl md:border md:shadow-[0_22px_48px_rgba(11,20,38,0.2)]"
                >
                  <div className="mb-2 flex items-start justify-between gap-3">
                    <div>
                      <Badge>Simulated call summary</Badge>
                      <h3 className="mt-1.5 font-display text-lg font-semibold text-navy">
                        {SIMULATED_BREAKDOWN_PIN.vehicleId} · {SIMULATED_BREAKDOWN_PIN.location}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => closeCard(true)}
                      aria-label="Close simulated incident details"
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-navy/15 bg-frost text-navy"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <p className="text-[13px] text-navy-muted">{SIMULATED_BREAKDOWN_PIN.summary}</p>

                  <dl className="mt-2.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[13px]">
                    <dt className="font-semibold text-navy-muted">Language</dt>
                    <dd className="text-navy">{SIMULATED_BREAKDOWN_PIN.language}</dd>
                    <dt className="font-semibold text-navy-muted">Recovery</dt>
                    <dd className="text-navy">{SIMULATED_BREAKDOWN_PIN.depotAction}</dd>
                    <dt className="font-semibold text-navy-muted">Customer ETA</dt>
                    <dd className="text-navy">{SIMULATED_BREAKDOWN_PIN.customerUpdate}</dd>
                    <dt className="font-semibold text-navy-muted">Dispatch sync</dt>
                    <dd className="text-navy">{SIMULATED_BREAKDOWN_PIN.systemSync}</dd>
                  </dl>
                </motion.div>
              ) : null}
            </AnimatePresence>

            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-navy/10 bg-frost/70 px-4 py-3 text-[13px] text-navy-muted">
              <span>Simulated route and GPS exception pin for illustration.</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setCardOpen((prev) => !prev)}
              >
                {cardOpen ? 'Hide Incident Details' : 'View Incident Details'}
              </Button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
