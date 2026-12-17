import { useMemo, useState } from 'react';
import { ArrowLeft, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TRACKING_CITY_HUBS } from '@/data/tracking.mock';
import { useTrackingStore } from '@/stores/tracking.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { LocationHistoryEventType } from '@/types/tracking.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LocationHistoryTable } from '@/components/tracking/history/LocationHistoryTable';

const EVENT_TYPES: ReadonlyArray<'All' | LocationHistoryEventType> = [
  'All',
  'Movement',
  'Stop',
  'Idle',
  'Geofence entry',
  'Geofence exit',
  'Deviation',
  'Signal gap',
  'Breakdown',
];

export default function LocationHistoryPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allHistory = useTrackingStore((s) => s.historyRecords);

  const wsHistory = useMemo(
    () => allHistory.filter((h) => h.workspaceId === activeWorkspace.id),
    [allHistory, activeWorkspace.id],
  );

  const [vehicleFilter, setVehicleFilter] = useState<string>('All');
  const [tripFilter, setTripFilter] = useState<string>('All');
  const [dateFilter, setDateFilter] = useState<string>('All');
  const [eventFilter, setEventFilter] = useState<'All' | LocationHistoryEventType>('All');

  const uniqueDates = useMemo(
    () => Array.from(new Set(wsHistory.map((h) => h.dateIso))),
    [wsHistory],
  );

  const matchingRecords = useMemo(
    () =>
      wsHistory.filter((rec) => {
        if (vehicleFilter !== 'All' && rec.vehicleId !== vehicleFilter) return false;
        if (tripFilter !== 'All' && rec.tripId !== tripFilter) return false;
        if (dateFilter !== 'All' && rec.dateIso !== dateFilter) return false;
        return true;
      }),
    [wsHistory, vehicleFilter, tripFilter, dateFilter],
  );

  const activeRecord = matchingRecords[0] ?? null;

  const filteredPoints = useMemo(() => {
    if (!activeRecord) return [];
    if (eventFilter === 'All') return activeRecord.points;
    return activeRecord.points.filter((p) => p.eventType === eventFilter);
  }, [activeRecord, eventFilter]);

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Historical Breadcrumbs`}
        title="Vehicle Location History"
        description="Inspect simulated route breadcrumbs, stationary durations, geofence crossings, and explicit telemetry signal gaps."
        badgeLabel="Simulated Logs"
        badgeTone="powder"
        actions={
          <>
            <Link
              to="/app/tracking"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Live Fleet Map
            </Link>
            {activeRecord ? (
              <Link
                to={`/app/tracking/playback/${activeRecord.tripId}`}
                className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Open Trip Playback
              </Link>
            ) : null}
          </>
        }
      />

      <div className="fv-card grid grid-cols-1 gap-3 p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1">
          <span className="font-semibold text-navy">Vehicle</span>
          <select
            value={vehicleFilter}
            onChange={(e) => setVehicleFilter(e.target.value)}
            aria-label="Filter history by vehicle"
            className="w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 font-semibold text-navy"
          >
            <option value="All">All Vehicles</option>
            {wsHistory.map((h) => (
              <option key={h.id} value={h.vehicleId}>
                {h.vehicleReg}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="font-semibold text-navy">Trip</span>
          <select
            value={tripFilter}
            onChange={(e) => setTripFilter(e.target.value)}
            aria-label="Filter history by trip"
            className="w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 font-semibold text-navy"
          >
            <option value="All">All Trips</option>
            {wsHistory.map((h) => (
              <option key={h.tripId} value={h.tripId}>
                {h.tripId} ({h.vehicleReg})
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="font-semibold text-navy">Date</span>
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter history by date"
            className="w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 font-semibold text-navy"
          >
            <option value="All">All Dates</option>
            {uniqueDates.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="font-semibold text-navy">Event Type</span>
          <select
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value as 'All' | LocationHistoryEventType)}
            aria-label="Filter history by event type"
            className="w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 font-semibold text-navy"
          >
            {EVENT_TYPES.map((ev) => (
              <option key={ev} value={ev}>
                {ev}
              </option>
            ))}
          </select>
        </label>
      </div>

      {!activeRecord ? (
        <EmptyState
          title="No location history records match filters"
          description="Select a different vehicle, trip, or date range to review simulated breadcrumbs."
        />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_1fr]">
            <div className="fv-card p-4">
              <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                <strong className="font-mono text-navy">
                  {activeRecord.tripId} · {activeRecord.vehicleReg} ({activeRecord.dateIso})
                </strong>
                <StatusBadge tone="powder">Illustrative Breadcrumb Plot</StatusBadge>
              </div>
              <svg
                viewBox="0 0 800 500"
                role="img"
                aria-label={`Historical breadcrumb map for ${activeRecord.vehicleReg}`}
                className="w-full rounded-xl border border-navy/10 bg-frost/60"
              >
                {TRACKING_CITY_HUBS.map((city) => (
                  <g key={city.id}>
                    <circle cx={city.x} cy={city.y} r="3" fill="var(--fv-navy)" opacity={0.35} />
                    <text
                      x={city.x + 6}
                      y={city.y - 4}
                      fill="var(--fv-navy)"
                      fontSize="9"
                      opacity={0.55}
                    >
                      {city.name}
                    </text>
                  </g>
                ))}
                <polyline
                  points={activeRecord.points.map((p) => `${p.x},${p.y}`).join(' ')}
                  fill="none"
                  stroke="var(--fv-navy)"
                  strokeWidth="2.5"
                />
                {filteredPoints.map((pt) => (
                  <g key={pt.id}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={pt.dataMissing || pt.eventType === 'Breakdown' ? 6 : 4.5}
                      fill={
                        pt.dataMissing ||
                        pt.eventType === 'Breakdown' ||
                        pt.eventType === 'Deviation'
                          ? 'var(--fv-coral)'
                          : 'var(--fv-navy)'
                      }
                      stroke="var(--fv-surface)"
                      strokeWidth="1.5"
                    />
                  </g>
                ))}
              </svg>
            </div>

            <div className="fv-card flex flex-col justify-between gap-4 p-5 text-xs">
              <div className="space-y-3">
                <h2 className="font-display text-xl font-semibold text-navy">
                  Trip Duration &amp; Signal Distinction
                </h2>
                <dl className="grid grid-cols-2 gap-3 rounded-xl border border-navy/10 bg-frost/60 p-3.5">
                  <div>
                    <dt className="text-navy-muted">Simulated Movement</dt>
                    <dd className="font-display text-xl font-semibold text-navy">
                      {activeRecord.movementDurationMin} mins
                    </dd>
                  </div>
                  <div>
                    <dt className="text-navy-muted">Simulated Idle / Stop</dt>
                    <dd className="font-display text-xl font-semibold text-navy">
                      {activeRecord.idleDurationMin} mins
                    </dd>
                  </div>
                </dl>
                <p className="leading-relaxed text-navy-muted">
                  Simulated stationary stops represent zero speed while telemetry remains active.
                  Signal gap entries indicate missing telemetry packets and never imply unsafe
                  driving or unscheduled halts.
                </p>
              </div>
              <Link
                to={`/app/tracking/playback/${activeRecord.tripId}`}
                className="btn-primary inline-flex w-full items-center justify-center gap-1.5 text-xs"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Launch Synchronized Playback ({activeRecord.points.length} Points)
              </Link>
            </div>
          </div>

          <LocationHistoryTable points={filteredPoints} />
        </div>
      )}
    </PageContainer>
  );
}
