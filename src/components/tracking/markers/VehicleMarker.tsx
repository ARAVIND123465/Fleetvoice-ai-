import type { TrackingStatus, VehicleLocation } from '@/types/tracking.types';

const MARKER_COLOR_VAR: Readonly<Record<TrackingStatus, string>> = {
  Moving: 'var(--fv-success)',
  Stopped: 'var(--fv-navy-mid)',
  Idle: 'var(--fv-muted)',
  'At warehouse': 'var(--fv-navy)',
  Delayed: 'var(--fv-coral-deep)',
  'Breakdown reported': 'var(--fv-coral)',
  Offline: 'var(--fv-muted)',
  'Location unavailable': 'var(--fv-muted)',
};

const SHORT_STATUS_GLYPH: Readonly<Record<TrackingStatus, string>> = {
  Moving: '→',
  Stopped: '■',
  Idle: '⏸',
  'At warehouse': '⌂',
  Delayed: '▲',
  'Breakdown reported': '!',
  Offline: '×',
  'Location unavailable': '?',
};

interface VehicleMarkerProps {
  vehicle: VehicleLocation;
  selected: boolean;
  reducedMotion: boolean;
  onSelect: (vehicleId: string) => void;
}

export function VehicleMarker({
  vehicle,
  selected,
  reducedMotion,
  onSelect,
}: VehicleMarkerProps): JSX.Element {
  const isUrgent =
    vehicle.trackingStatus === 'Breakdown reported' ||
    vehicle.trackingStatus === 'Delayed' ||
    vehicle.routeDeviated;
  const fill = MARKER_COLOR_VAR[vehicle.trackingStatus];

  return (
    <g
      transform={`translate(${vehicle.x}, ${vehicle.y})`}
      style={reducedMotion ? undefined : { transition: 'transform 350ms ease-out' }}
      className="cursor-pointer"
      tabIndex={0}
      role="button"
      aria-label={`Select tracked vehicle ${vehicle.registrationNumber} (${vehicle.trackingStatus})`}
      aria-pressed={selected}
      onClick={() => onSelect(vehicle.vehicleId)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(vehicle.vehicleId);
        }
      }}
    >
      {isUrgent && !reducedMotion ? (
        <circle r="18" fill="var(--fv-coral)" opacity="0.22">
          <animate attributeName="r" values="12;21;12" dur="2.2s" repeatCount="indefinite" />
        </circle>
      ) : null}

      {selected ? (
        <circle r="15" fill="none" stroke="var(--fv-powder-deep)" strokeWidth="2.5" />
      ) : null}

      <circle r={selected ? 11.5 : 9.5} fill={fill} stroke="var(--fv-surface)" strokeWidth="2.5" />
      <text
        x="0"
        y="3.5"
        textAnchor="middle"
        fill="var(--fv-surface)"
        fontSize="9"
        fontWeight="800"
      >
        {SHORT_STATUS_GLYPH[vehicle.trackingStatus]}
      </text>

      <rect
        x="13"
        y="-11"
        width="64"
        height="21"
        rx="6"
        fill="var(--fv-surface)"
        stroke={selected ? 'var(--fv-coral)' : 'var(--fv-line)'}
        strokeWidth={selected ? '1.8' : '1'}
      />
      <text x="18" y="3" fill="var(--fv-navy)" fontSize="9.5" fontWeight="700">
        {vehicle.registrationNumber.slice(0, 6)}
      </text>
    </g>
  );
}
