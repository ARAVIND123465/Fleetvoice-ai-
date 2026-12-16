import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { LocateFixed, X } from 'lucide-react';
import { SIMULATED_MAP_VEHICLES } from '@/data/map';
import { useReducedMotion } from '@/hooks';
import { cn } from '@/lib/utils';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { Reveal } from '@/components/common/Reveal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const LazyRealWorldMapCanvas = lazy(() => import('./RealWorldMapCanvas'));

interface FleetMapProps {
  activeVehicleId?: string;
  onActiveVehicleChange?: (vehicleId: string) => void;
}

function MapLoadingFallback(): JSX.Element {
  return (
    <div
      role="status"
      aria-label="Loading fleet map"
      className="grid h-[340px] w-full place-items-center bg-frost text-sm text-navy-muted sm:h-[400px]"
    >
      Loading interactive fleet map…
    </div>
  );
}

export function FleetMap({ activeVehicleId, onActiveVehicleChange }: FleetMapProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const [internalVehicleId, setInternalVehicleId] = useState<string>(
    SIMULATED_MAP_VEHICLES[0].vehicleId,
  );
  const [cardOpen, setCardOpen] = useState<boolean>(false);
  const [fitAllTrigger, setFitAllTrigger] = useState<number>(1);
  const summaryTriggerRef = useRef<HTMLButtonElement>(null);

  const selectedVehicleId = activeVehicleId ?? internalVehicleId;
  const selectedVehicle =
    SIMULATED_MAP_VEHICLES.find((v) => v.vehicleId === selectedVehicleId) ??
    SIMULATED_MAP_VEHICLES[0];

  useEffect(() => {
    if (!cardOpen) return;
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setCardOpen(false);
        summaryTriggerRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [cardOpen]);

  const handleSelectVehicle = (vehicleId: string, openDetails = true): void => {
    if (onActiveVehicleChange) {
      onActiveVehicleChange(vehicleId);
    } else {
      setInternalVehicleId(vehicleId);
    }
    setFitAllTrigger(0);
    if (openDetails) setCardOpen(true);
  };

  const closeCard = (restoreFocus: boolean): void => {
    setCardOpen(false);
    if (restoreFocus) {
      summaryTriggerRef.current?.focus();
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
          <p className="mb-7 mt-3 max-w-[600px] text-[17px] text-navy-muted">
            When a vehicle stops unexpectedly, FleetVoice AI calls the driver, notifies the depot
            and updates the customer ETA. Select any fleet pin on the map to inspect incident
            details.
          </p>
        </Reveal>

        {/* Accessible vehicle selector & reset view toolbar */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Simulated fleet vehicles">
            {SIMULATED_MAP_VEHICLES.map((vehicle) => {
              const active = vehicle.vehicleId === selectedVehicle.vehicleId;
              return (
                <button
                  key={vehicle.vehicleId}
                  type="button"
                  aria-pressed={active}
                  aria-label={`Focus ${vehicle.vehicleId} (${vehicle.status}) on fleet map`}
                  onClick={() => handleSelectVehicle(vehicle.vehicleId, true)}
                  className={cn(
                    'inline-flex min-h-[40px] items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all',
                    active
                      ? 'border-navy bg-navy text-surface'
                      : 'border-navy/15 bg-surface text-navy hover:bg-frost',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'h-2.5 w-2.5 rounded-full',
                      vehicle.severity === 'coral' && 'bg-coral',
                      vehicle.severity === 'powder' && 'bg-powder',
                      vehicle.severity === 'success' && 'bg-success',
                    )}
                  />
                  <span>
                    {vehicle.vehicleId} · {vehicle.status}
                  </span>
                </button>
              );
            })}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setFitAllTrigger((prev) => prev + 1)}
          >
            <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
            All 4 vehicles
          </Button>
        </div>

        <Reveal>
          <div className="relative overflow-hidden rounded-[22px] border border-navy/15 bg-surface shadow-[0_24px_48px_rgba(11,20,38,0.1)]">
            <ErrorBoundary fallback={<MapLoadingFallback />}>
              <Suspense fallback={<MapLoadingFallback />}>
                <LazyRealWorldMapCanvas
                  selectedVehicleId={selectedVehicle.vehicleId}
                  fitAllTrigger={fitAllTrigger}
                  reducedMotion={reducedMotion}
                  onSelectVehicle={(id) => handleSelectVehicle(id, true)}
                />
              </Suspense>
            </ErrorBoundary>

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
                  className="z-20 border-t border-navy/15 bg-surface p-4 md:absolute md:bottom-16 md:right-4 md:w-[360px] md:rounded-2xl md:border md:shadow-[0_22px_48px_rgba(11,20,38,0.22)]"
                >
                  <div className="mb-2 flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge>Simulated call summary</Badge>
                        <span className="text-[11px] font-bold text-navy-muted">
                          {selectedVehicle.shipmentId}
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-display text-lg font-semibold text-navy">
                        {selectedVehicle.vehicleId} · {selectedVehicle.location}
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

                  <p className="text-[13px] text-navy-muted">{selectedVehicle.summary}</p>

                  <dl className="mt-2.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[13px]">
                    <dt className="font-semibold text-navy-muted">Corridor</dt>
                    <dd className="text-navy">{selectedVehicle.corridor}</dd>
                    <dt className="font-semibold text-navy-muted">Language</dt>
                    <dd className="text-navy">{selectedVehicle.language}</dd>
                    <dt className="font-semibold text-navy-muted">Action</dt>
                    <dd className="text-navy">{selectedVehicle.depotAction}</dd>
                    <dt className="font-semibold text-navy-muted">Customer ETA</dt>
                    <dd className="text-navy">{selectedVehicle.customerUpdate}</dd>
                    <dt className="font-semibold text-navy-muted">Dispatch sync</dt>
                    <dd className="text-navy">{selectedVehicle.systemSync}</dd>
                  </dl>
                </motion.div>
              ) : null}
            </AnimatePresence>

            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-navy/10 bg-frost/75 px-4 py-3 text-[13px] text-navy-muted">
              <span>
                Simulated routes and GPS pins on real-world street map tiles for illustration.
              </span>
              <Button
                ref={summaryTriggerRef}
                type="button"
                variant="ghost"
                size="sm"
                aria-expanded={cardOpen}
                aria-controls="pin-summary-card"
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
