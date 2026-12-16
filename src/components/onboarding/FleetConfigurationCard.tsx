import type { FleetConfigurationData } from '@/types/onboarding.types';
import { Badge } from '@/components/ui/badge';

interface FleetConfigurationCardProps {
  config: FleetConfigurationData;
}

export function FleetConfigurationCard({ config }: FleetConfigurationCardProps): JSX.Element {
  return (
    <div className="rounded-2xl border border-navy/15 bg-frost p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
        <h3 className="font-display text-lg font-semibold text-navy">Simulated Fleet Summary</h3>
        <Badge>Preview</Badge>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs font-semibold text-navy-muted">Vehicles</dt>
          <dd className="mt-0.5 text-lg font-extrabold text-navy">
            {config.vehicleCount.toLocaleString('en-US')}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-navy-muted">Drivers</dt>
          <dd className="mt-0.5 text-lg font-extrabold text-navy">
            {config.driverCount.toLocaleString('en-US')}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-navy-muted">Monthly Shipments</dt>
          <dd className="mt-0.5 text-lg font-extrabold text-navy">
            {config.monthlyShipments.toLocaleString('en-US')}
          </dd>
        </div>
      </dl>

      <div className="mt-4 space-y-2 border-t border-navy/10 pt-3 text-xs text-navy-muted">
        <div>
          <strong className="text-navy">Ownership:</strong> {config.ownershipType}
        </div>
        <div>
          <strong className="text-navy">Categories:</strong>{' '}
          {config.vehicleCategories.length > 0
            ? config.vehicleCategories.join(', ')
            : 'None selected'}
        </div>
        <div>
          <strong className="text-navy">Regions:</strong>{' '}
          {config.operationalRegions.length > 0
            ? config.operationalRegions.join(', ')
            : 'Not specified (optional)'}
        </div>
      </div>
    </div>
  );
}
