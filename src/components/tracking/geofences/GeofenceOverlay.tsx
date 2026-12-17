import type { Geofence } from '@/types/geofence.types';

interface GeofenceOverlayProps {
  geofences: ReadonlyArray<Geofence>;
  selectedGeofenceId?: string | null;
  onSelectGeofence?: (geofenceId: string) => void;
}

export function GeofenceOverlay({
  geofences,
  selectedGeofenceId,
  onSelectGeofence,
}: GeofenceOverlayProps): JSX.Element {
  return (
    <g aria-label="Simulated circular geofence overlays">
      {geofences
        .filter((g) => g.enabled && !g.archived)
        .map((geo) => {
          const isRestricted = geo.geofenceType === 'Restricted operational zone';
          const isSelected = geo.id === selectedGeofenceId;
          const strokeVar = isRestricted ? 'var(--fv-coral-deep)' : 'var(--fv-powder-deep)';
          return (
            <g
              key={geo.id}
              onClick={onSelectGeofence ? () => onSelectGeofence(geo.id) : undefined}
              className={onSelectGeofence ? 'cursor-pointer' : undefined}
            >
              <circle
                cx={geo.centerX}
                cy={geo.centerY}
                r={geo.radiusPx}
                fill={strokeVar}
                fillOpacity={isSelected ? 0.16 : 0.08}
                stroke={strokeVar}
                strokeWidth={isSelected ? 2 : 1.25}
                strokeDasharray="4 3"
              />
            </g>
          );
        })}
    </g>
  );
}
