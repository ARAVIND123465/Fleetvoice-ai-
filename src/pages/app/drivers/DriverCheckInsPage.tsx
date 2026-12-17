import { useMemo, useState } from 'react';
import { ArrowLeft, PhoneCall } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useDriversStore } from '@/stores/drivers.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { CheckInConditionStatus } from '@/types/driver.types';
import { DriverCheckInTable } from '@/components/drivers/check-ins/DriverCheckInTable';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';

export default function DriverCheckInsPage(): JSX.Element {
  const [searchParams] = useSearchParams();
  const initialDriverParam = searchParams.get('driverId') ?? '';
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());

  const drivers = useDriversStore((s) => s.drivers);
  const checkIns = useDriversStore((s) => s.checkIns);
  const recordSimulatedCheckIn = useDriversStore((s) => s.recordSimulatedCheckIn);
  const vehicles = useFleetStore((s) => s.vehicles);

  const wsDrivers = useMemo(
    () => drivers.filter((d) => d.workspaceId === activeWorkspace.id && !d.archived),
    [drivers, activeWorkspace.id],
  );

  const [driverFilter, setDriverFilter] = useState(initialDriverParam || 'All');
  const [statusFilter, setStatusFilter] = useState<'All' | CheckInConditionStatus>('All');
  const [simDriverId, setSimDriverId] = useState(wsDrivers[0]?.id ?? '');
  const [simLocation, setSimLocation] = useState('NH-44 near Salem Bypass');
  const [simStatus, setSimStatus] = useState<CheckInConditionStatus>('Delayed');
  const [simSafelyParked, setSimSafelyParked] = useState(true);
  const [simIssue, setSimIssue] = useState(
    'Safely parked at highway lay-by; reported +35m toll queue delay for dispatcher review.',
  );

  const wsCheckIns = useMemo(
    () =>
      checkIns.filter((c) => {
        if (c.workspaceId !== activeWorkspace.id) return false;
        if (driverFilter !== 'All' && c.driverId !== driverFilter) return false;
        if (statusFilter !== 'All' && c.reportedShipmentStatus !== statusFilter) return false;
        return true;
      }),
    [checkIns, activeWorkspace.id, driverFilter, statusFilter],
  );

  const handleTriggerSimulatedCheckIn = (e: React.FormEvent): void => {
    e.preventDefault();
    const drv = wsDrivers.find((d) => d.id === simDriverId);
    if (!drv || !simSafelyParked) return;
    const veh = vehicles.find((v) => v.id === drv.assignedVehicleId);
    recordSimulatedCheckIn({
      workspaceId: activeWorkspace.id,
      driverId: drv.id,
      vehicleId: drv.assignedVehicleId,
      vehicleReg: veh?.registrationNumber ?? 'Unassigned',
      shipmentId: drv.currentShipmentId ?? 'SHP-4824',
      language: drv.preferredLanguage,
      reportedLocation: simLocation,
      reportedVehicleCondition:
        simStatus === 'Mechanical issue' ? 'Inspection needed' : 'Normal running',
      reportedShipmentStatus: simStatus,
      reportedIssue: simIssue,
      driverSafelyParkedConfirmed: simSafelyParked,
      incidentId: simStatus === 'Mechanical issue' ? 'INC-904' : null,
    });
  };

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Voice AI Check-Ins`}
        title="Driver Voice Check-ins"
        description="Inspect simulated multilingual check-in logs and linked conversations. Does not place outbound telephony calls or contact live drivers."
        badgeLabel="Simulated Check-Ins"
        badgeTone="coral"
        actions={
          <Link
            to="/app/drivers"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Driver Directory
          </Link>
        }
      />

      <form onSubmit={handleTriggerSimulatedCheckIn} className="fv-card space-y-4 p-5 text-xs">
        <div className="flex items-center gap-2">
          <PhoneCall className="h-4 w-4 text-coral-deep" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-navy">
            Start Simulated Voice Check-In Scenario
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="font-semibold text-navy">
            Driver
            <select
              value={simDriverId}
              onChange={(e) => setSimDriverId(e.target.value)}
              className="mt-1 h-9 w-full rounded-xl border border-navy/15 bg-frost px-2.5 text-xs text-navy"
            >
              {wsDrivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.fullName} ({d.preferredLanguage})
                </option>
              ))}
            </select>
          </label>

          <label className="font-semibold text-navy">
            Reported Corridor Location
            <input
              type="text"
              value={simLocation}
              onChange={(e) => setSimLocation(e.target.value)}
              className="mt-1 h-9 w-full rounded-xl border border-navy/15 bg-frost px-2.5 text-xs text-navy"
            />
          </label>

          <label className="font-semibold text-navy">
            Check-In Condition
            <select
              value={simStatus}
              onChange={(e) => setSimStatus(e.target.value as CheckInConditionStatus)}
              className="mt-1 h-9 w-full rounded-xl border border-navy/15 bg-frost px-2.5 text-xs text-navy"
            >
              <option value="Normal">Normal</option>
              <option value="Delayed">Delayed</option>
              <option value="Mechanical issue">Mechanical issue</option>
              <option value="Dock waiting">Dock waiting</option>
            </select>
          </label>

          <label className="flex items-center gap-2 pt-6 font-semibold text-navy">
            <input
              type="checkbox"
              checked={simSafelyParked}
              onChange={(e) => setSimSafelyParked(e.target.checked)}
              className="h-4 w-4 rounded border-navy/30"
            />
            <span>Safely parked confirmed</span>
          </label>
        </div>

        <label className="block font-semibold text-navy">
          Simulated Voice Check-In Note
          <input
            type="text"
            value={simIssue}
            onChange={(e) => setSimIssue(e.target.value)}
            className="mt-1 h-9 w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs text-navy"
          />
        </label>

        <div className="flex items-center justify-between gap-2">
          {!simSafelyParked ? (
            <span className="font-semibold text-coral-deep">
              Driver must confirm safely parked before logging a simulated check-in.
            </span>
          ) : (
            <span className="text-navy-muted">
              Simulates multilingual verification and logs check-in summary for dispatcher review.
            </span>
          )}
          <button
            type="submit"
            disabled={!simSafelyParked}
            className="btn-primary text-xs disabled:opacity-50"
          >
            Log Simulated Check-in
          </button>
        </div>
      </form>

      <div className="fv-card flex flex-wrap items-center gap-3 p-4 text-xs">
        <label className="font-semibold text-navy">
          Filter Driver:
          <select
            value={driverFilter}
            onChange={(e) => setDriverFilter(e.target.value)}
            className="ml-2 h-8 rounded-lg border border-navy/15 bg-frost px-2 text-xs text-navy"
          >
            <option value="All">All Drivers</option>
            {wsDrivers.map((d) => (
              <option key={d.id} value={d.id}>
                {d.fullName}
              </option>
            ))}
          </select>
        </label>

        <label className="font-semibold text-navy">
          Status:
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | CheckInConditionStatus)}
            className="ml-2 h-8 rounded-lg border border-navy/15 bg-frost px-2 text-xs text-navy"
          >
            <option value="All">All Statuses</option>
            <option value="Normal">Normal</option>
            <option value="Delayed">Delayed</option>
            <option value="Mechanical issue">Mechanical issue</option>
            <option value="Dock waiting">Dock waiting</option>
          </select>
        </label>
      </div>

      <DriverCheckInTable checkIns={wsCheckIns} />
    </PageContainer>
  );
}
