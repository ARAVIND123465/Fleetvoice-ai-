import { useState } from 'react';
import { SIMULATED_FLEET_VEHICLES } from '@/data/productPages';
import { useDocumentTitle } from '@/hooks';
import { cn } from '@/lib/utils';
import { PageHero } from '@/components/common/PageHero';
import { Reveal } from '@/components/common/Reveal';
import { FinalCTA } from '@/components/FinalCTA';
import { FleetMap } from '@/components/FleetMap';
import { Insights } from '@/components/Insights';
import { Badge } from '@/components/ui/badge';

export default function FleetIntelligencePage(): JSX.Element {
  useDocumentTitle('Fleet Intelligence');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(
    SIMULATED_FLEET_VEHICLES[0].id,
  );

  const selectedVehicle =
    SIMULATED_FLEET_VEHICLES.find((v) => v.id === selectedVehicleId) ?? SIMULATED_FLEET_VEHICLES[0];

  return (
    <>
      <PageHero
        eyebrow="Fleet Intelligence"
        badge="Illustrative sample data"
        titlePrefix="Visibility across every active"
        titleHighlight="shipment"
        description="Combine live voice call outcomes with route monitoring to spot delays, unavailable drivers and breakdown risks early."
        primaryAction={{ label: 'Explore Live Demo', to: '/demo' }}
        secondaryAction={{ label: 'View Solutions', to: '/solutions' }}
      />

      {/* Vehicle Status Overview + Vehicle Detail Preview */}
      <section className="section-shell bg-grad-light text-navy">
        <div className="mx-auto max-w-[1100px] px-5">
          <div className="mb-3 flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-bold uppercase tracking-[0.13em] text-navy-muted">
              Active Fleet Overview
            </span>
            <Badge>Simulated</Badge>
          </div>
          <Reveal>
            <h2 className="heading-grad font-display text-[clamp(28px,4.5vw,48px)] font-semibold leading-[1.06] tracking-[-0.03em]">
              Vehicle status and operational <span className="gradient-text">risk</span>
            </h2>
          </Reveal>
          <p className="mb-8 mt-3 max-w-[580px] text-[17px] text-navy-muted">
            Select any simulated vehicle row to inspect shipment tracking, driver availability and
            delay indicators.
          </p>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.45fr_1fr]">
            <div className="fv-card overflow-x-auto p-4">
              <table className="w-full min-w-[500px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-navy/15 text-xs uppercase tracking-[0.08em] text-navy-muted">
                    <th className="py-2.5 pr-3 font-bold">Vehicle</th>
                    <th className="py-2.5 pr-3 font-bold">Shipment</th>
                    <th className="py-2.5 pr-3 font-bold">Status</th>
                    <th className="py-2.5 pr-3 font-bold">Delay</th>
                    <th className="py-2.5 font-bold">Risk</th>
                  </tr>
                </thead>
                <tbody>
                  {SIMULATED_FLEET_VEHICLES.map((vehicle) => {
                    const active = vehicle.id === selectedVehicle.id;
                    return (
                      <tr
                        key={vehicle.id}
                        className={cn(
                          'border-b border-navy/10 last:border-b-0',
                          active ? 'bg-powder-soft/60' : 'hover:bg-frost',
                        )}
                      >
                        <td className="py-3 pr-3">
                          <button
                            type="button"
                            onClick={() => setSelectedVehicleId(vehicle.id)}
                            aria-pressed={active}
                            className="font-bold text-navy underline decoration-navy/30 underline-offset-4"
                          >
                            {vehicle.id}
                          </button>
                        </td>
                        <td className="py-3 pr-3 font-medium text-navy">{vehicle.shipmentId}</td>
                        <td className="py-3 pr-3 text-navy-muted">{vehicle.status}</td>
                        <td className="py-3 pr-3 text-navy">
                          {vehicle.delayMinutes > 0 ? `+${vehicle.delayMinutes} min` : 'On time'}
                        </td>
                        <td className="py-3">
                          <span
                            className={cn(
                              'inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold',
                              vehicle.risk === 'High' && 'bg-coral-soft text-coral-ink',
                              vehicle.risk === 'Medium' && 'bg-powder-soft text-navy',
                              vehicle.risk === 'Low' && 'bg-success-soft text-success',
                            )}
                          >
                            {vehicle.risk}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="fv-card flex flex-col justify-between" aria-live="polite">
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-navy/10 pb-3">
                  <h3 className="font-display text-xl font-semibold text-navy">
                    {selectedVehicle.id} · {selectedVehicle.shipmentId}
                  </h3>
                  <Badge>Simulated</Badge>
                </div>

                <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                  <dt className="font-semibold text-navy-muted">Corridor</dt>
                  <dd className="text-navy">{selectedVehicle.corridor}</dd>
                  <dt className="font-semibold text-navy-muted">Driver</dt>
                  <dd className="text-navy">{selectedVehicle.driver}</dd>
                  <dt className="font-semibold text-navy-muted">Availability</dt>
                  <dd className="text-navy">{selectedVehicle.availability}</dd>
                  <dt className="font-semibold text-navy-muted">Delay</dt>
                  <dd className="text-navy">
                    {selectedVehicle.delayMinutes > 0
                      ? `+${selectedVehicle.delayMinutes} minutes`
                      : 'None'}
                  </dd>
                </dl>

                <p className="mt-4 rounded-xl border border-navy/10 bg-frost p-3 text-xs leading-relaxed text-navy">
                  <strong>Latest call outcome:</strong> {selectedVehicle.lastCallSummary}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Reuse existing simulated FleetMap and Insights charts */}
      <FleetMap activeVehicleId={selectedVehicleId} onActiveVehicleChange={setSelectedVehicleId} />
      <Insights />
      <FinalCTA />
    </>
  );
}
