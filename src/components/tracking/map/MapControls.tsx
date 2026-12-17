import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Building2,
  Crosshair,
  Expand,
  Layers,
  Maximize2,
  Minus,
  Plus,
  Radar,
  RotateCcw,
  Route,
} from 'lucide-react';
import type { TrackingViewportState } from '@/types/tracking.types';

interface MapControlsProps {
  viewport: TrackingViewportState;
  hasSelectedVehicle: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onPan: (dx: number, dy: number) => void;
  onReset: () => void;
  onFitAll: () => void;
  onCenterSelected: () => void;
  onToggleLayer: (
    key: 'showRoutes' | 'showGeofences' | 'showWarehouses' | 'clusterMarkers' | 'fullscreen',
  ) => void;
}

export function MapControls({
  viewport,
  hasSelectedVehicle,
  onZoomIn,
  onZoomOut,
  onPan,
  onReset,
  onFitAll,
  onCenterSelected,
  onToggleLayer,
}: MapControlsProps): JSX.Element {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 bg-surface/95 px-3 py-2 text-[11px]">
      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          onClick={onZoomOut}
          aria-label="Zoom out fleet map"
          className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
        >
          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <span className="px-1 font-mono font-bold text-navy">{viewport.zoom.toFixed(2)}x</span>
        <button
          type="button"
          onClick={onZoomIn}
          aria-label="Zoom in fleet map"
          className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <span className="mx-1 h-4 w-px bg-navy/15" aria-hidden="true" />

        <button
          type="button"
          onClick={() => onPan(32, 0)}
          aria-label="Pan map left"
          className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onPan(-32, 0)}
          aria-label="Pan map right"
          className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
        >
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onPan(0, 28)}
          aria-label="Pan map up"
          className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
        >
          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onPan(0, -28)}
          aria-label="Pan map down"
          className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
        >
          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onFitAll}
          className="inline-flex h-7 items-center gap-1 rounded-lg border border-navy/15 bg-frost px-2 font-semibold text-navy hover:bg-powder-soft"
        >
          <Maximize2 className="h-3 w-3" aria-hidden="true" />
          Fit All
        </button>

        <button
          type="button"
          disabled={!hasSelectedVehicle}
          onClick={onCenterSelected}
          className="inline-flex h-7 items-center gap-1 rounded-lg border border-navy/15 bg-frost px-2 font-semibold text-navy hover:bg-powder-soft disabled:opacity-45"
        >
          <Crosshair className="h-3 w-3" aria-hidden="true" />
          Center Selected
        </button>

        <button
          type="button"
          onClick={onReset}
          aria-label="Reset map viewport"
          className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          aria-pressed={viewport.showRoutes}
          onClick={() => onToggleLayer('showRoutes')}
          className={`inline-flex h-7 items-center gap-1 rounded-lg px-2 font-semibold ${
            viewport.showRoutes
              ? 'bg-navy text-frost'
              : 'border border-navy/15 bg-frost text-navy-muted'
          }`}
        >
          <Route className="h-3 w-3" aria-hidden="true" />
          Routes
        </button>
        <button
          type="button"
          aria-pressed={viewport.showGeofences}
          onClick={() => onToggleLayer('showGeofences')}
          className={`inline-flex h-7 items-center gap-1 rounded-lg px-2 font-semibold ${
            viewport.showGeofences
              ? 'bg-navy text-frost'
              : 'border border-navy/15 bg-frost text-navy-muted'
          }`}
        >
          <Radar className="h-3 w-3" aria-hidden="true" />
          Geofences
        </button>
        <button
          type="button"
          aria-pressed={viewport.showWarehouses}
          onClick={() => onToggleLayer('showWarehouses')}
          className={`inline-flex h-7 items-center gap-1 rounded-lg px-2 font-semibold ${
            viewport.showWarehouses
              ? 'bg-navy text-frost'
              : 'border border-navy/15 bg-frost text-navy-muted'
          }`}
        >
          <Building2 className="h-3 w-3" aria-hidden="true" />
          Depots
        </button>
        <button
          type="button"
          aria-pressed={viewport.clusterMarkers}
          onClick={() => onToggleLayer('clusterMarkers')}
          className={`inline-flex h-7 items-center gap-1 rounded-lg px-2 font-semibold ${
            viewport.clusterMarkers
              ? 'bg-powder-soft text-navy'
              : 'border border-navy/15 bg-frost text-navy-muted'
          }`}
        >
          <Layers className="h-3 w-3" aria-hidden="true" />
          Cluster
        </button>
        <button
          type="button"
          aria-label="Toggle fullscreen tracking map"
          onClick={() => onToggleLayer('fullscreen')}
          className="inline-flex h-7 items-center gap-1 rounded-lg border border-navy/15 bg-frost px-2 font-semibold text-navy hover:bg-powder-soft"
        >
          <Expand className="h-3 w-3" aria-hidden="true" />
          Fullscreen
        </button>
      </div>
    </div>
  );
}
