import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { SIMULATED_MAP_VEHICLES, type LatLngTuple } from '@/data/map';
import { getThemeTokens } from '@/lib/theme';

interface RealWorldMapCanvasProps {
  selectedVehicleId: string;
  fitAllTrigger: number;
  reducedMotion: boolean;
  onSelectVehicle: (vehicleId: string) => void;
}

function interpolateRoute(route: ReadonlyArray<LatLngTuple>, progress: number): LatLngTuple {
  if (route.length === 0) return [12.9716, 77.5946];
  if (route.length === 1) return route[0];

  const segments = route.length - 1;
  const scaled = Math.max(0, Math.min(0.9999, progress)) * segments;
  const index = Math.floor(scaled);
  const t = scaled - index;
  const start = route[index] ?? route[0];
  const end = route[index + 1] ?? start;

  return [start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t];
}

export default function RealWorldMapCanvas({
  selectedVehicleId,
  fitAllTrigger,
  reducedMotion,
  onSelectVehicle,
}: RealWorldMapCanvasProps): JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const truckMarkerRef = useRef<L.Marker | null>(null);
  const onSelectRef = useRef(onSelectVehicle);
  onSelectRef.current = onSelectVehicle;

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      scrollWheelZoom: false,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Tiles &copy; Esri &mdash; Source: Esri, TomTom, OpenStreetMap contributors',
        maxZoom: 18,
      },
    ).addTo(map);

    const group = L.layerGroup().addTo(map);
    const allCoords = SIMULATED_MAP_VEHICLES.flatMap((v) => v.route);
    if (allCoords.length > 0) {
      map.fitBounds(L.latLngBounds(allCoords), { padding: [32, 32], animate: false });
    }

    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      try {
        layerGroupRef.current?.clearLayers();
        map.remove();
      } catch {
        // Ignore Leaflet SVG/Canvas teardown quirks in headless DOM environments
      }
      mapRef.current = null;
      layerGroupRef.current = null;
      truckMarkerRef.current = null;
    };
  }, []);

  // Re-fit all vehicles when user clicks "All 4 vehicles"
  useEffect(() => {
    const map = mapRef.current;
    if (!map || fitAllTrigger === 0) return;
    const allCoords = SIMULATED_MAP_VEHICLES.flatMap((v) => v.route);
    map.fitBounds(L.latLngBounds(allCoords), {
      padding: [34, 34],
      animate: !reducedMotion,
    });
  }, [fitAllTrigger, reducedMotion]);

  // Render corridors, pins, and animated truck marker
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    truckMarkerRef.current = null;

    const tokens = getThemeTokens();
    const activeVehicle =
      SIMULATED_MAP_VEHICLES.find((v) => v.vehicleId === selectedVehicleId) ??
      SIMULATED_MAP_VEHICLES[0];

    SIMULATED_MAP_VEHICLES.forEach((vehicle) => {
      const isSelected = vehicle.vehicleId === activeVehicle.vehicleId;

      L.polyline([...vehicle.route], {
        color: isSelected ? tokens.navy : tokens.powderDeep,
        weight: isSelected ? 4 : 2.5,
        opacity: isSelected ? 0.92 : 0.42,
        dashArray: isSelected ? '8 8' : undefined,
      }).addTo(group);

      if (isSelected && vehicle.route.length >= 2) {
        const depot = vehicle.route[0];
        const customer = vehicle.route[vehicle.route.length - 1];

        L.circleMarker(depot, {
          radius: 7,
          color: tokens.surface,
          weight: 2,
          fillColor: tokens.navy,
          fillOpacity: 1,
        })
          .bindTooltip(`Depot · ${vehicle.depotName}`, { direction: 'top' })
          .addTo(group);

        L.circleMarker(customer, {
          radius: 7,
          color: tokens.surface,
          weight: 2,
          fillColor: tokens.success,
          fillOpacity: 1,
        })
          .bindTooltip(`Customer · ${vehicle.customerName}`, { direction: 'top' })
          .addTo(group);
      }

      const showPing = vehicle.severity === 'coral' && !reducedMotion;
      const pinHtml = `
        <div class="fv-map-pin-wrap">
          ${showPing ? '<span class="fv-map-pin-ping"></span>' : ''}
          <span class="fv-map-pin-core fv-map-pin-core--${vehicle.severity}">${vehicle.vehicleId.slice(0, 2)}</span>
        </div>
      `;

      const marker = L.marker(vehicle.position, {
        icon: L.divIcon({
          className: '',
          html: pinHtml,
          iconSize: [34, 34],
          iconAnchor: [17, 17],
        }),
        title: `${vehicle.vehicleId} · ${vehicle.status}`,
      });

      marker.bindTooltip(`${vehicle.vehicleId} · ${vehicle.status}`, {
        direction: 'top',
        offset: [0, -14],
      });
      marker.on('click', () => {
        onSelectRef.current(vehicle.vehicleId);
      });
      marker.addTo(group);
    });

    // Moving truck marker along the selected corridor
    const truckMarker = L.marker(activeVehicle.route[0], {
      interactive: false,
      icon: L.divIcon({
        className: '',
        html: `<div class="fv-map-truck-badge">${activeVehicle.vehicleId}</div>`,
        iconSize: [40, 20],
        iconAnchor: [20, 10],
      }),
    }).addTo(group);
    truckMarkerRef.current = truckMarker;

    if (fitAllTrigger === 0 && selectedVehicleId) {
      map.fitBounds(L.latLngBounds([...activeVehicle.route]), {
        padding: [42, 42],
        maxZoom: 9,
        animate: !reducedMotion,
      });
    }

    if (reducedMotion) {
      truckMarker.setLatLng(activeVehicle.position);
      return undefined;
    }

    let rafId = 0;
    let startTs: number | null = null;
    const cycleMs = 9000;

    const tick = (ts: number): void => {
      if (startTs === null) startTs = ts;
      const progress = ((ts - startTs) % cycleMs) / cycleMs;
      truckMarker.setLatLng(interpolateRoute(activeVehicle.route, progress));
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [selectedVehicleId, fitAllTrigger, reducedMotion]);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Interactive real-world map showing simulated fleet vehicles and NH-44 routes"
      className="fv-leaflet-host h-[340px] w-full sm:h-[400px]"
    />
  );
}
