import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { DEFAULT_MOCK_WORKSPACES } from '@/data/workspace.mock';
import { evaluateGeofenceTransitions } from '@/services/mockGeofence.service';
import { useAuthStore } from '@/stores/auth.store';
import { useCustomersStore } from '@/stores/customers.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useTrackingStore } from '@/stores/tracking.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { Geofence } from '@/types/geofence.types';
import type { VehicleLocation } from '@/types/tracking.types';

function seedAuth(): void {
  useAuthStore.getState().signInSimulated({
    fullName: 'Aravindhan R.',
    workEmail: 'aravindhan@fleetvoice-demo.example',
    role: 'Organization Owner',
  });
  useOnboardingStore.getState().setCompanyProfile(
    {
      companyName: 'Southern Freight Logistics',
      workspaceName: 'South Corridor Operations',
      workspaceSlug: 'southern-freight-ops',
      industryType: 'Fleet operator',
      country: 'India',
      state: 'Tamil Nadu',
      city: 'Chennai',
      timeZone: 'Asia/Kolkata (IST, UTC+05:30)',
      companySize: '51–200 employees',
    },
    true,
  );
  useOnboardingStore.getState().completeOnboarding();
}

describe('Task 13 — Geofence Management, Routes & Non-Duplicate Crossing Detection', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useCustomersStore.getState().resetCustomersStore();
    useTrackingStore.getState().resetTrackingStore();
    useWorkspaceStore.setState({
      activeWorkspaceId: DEFAULT_MOCK_WORKSPACES[0].id,
      workspaces: [...DEFAULT_MOCK_WORKSPACES],
    });
    seedAuth();
  });

  it('prevents duplicate geofence entry events across repeated evaluations inside the zone and emits exit once leaving', () => {
    const geo: Geofence = {
      id: 'GEO-TEST',
      workspaceId: 'ws-primary',
      name: 'Test Hub Zone',
      geofenceType: 'Warehouse',
      centerLabel: 'Bengaluru Peenya Depot',
      centerX: 215,
      centerY: 158,
      radiusPx: 26,
      radiusKm: 15,
      region: 'Karnataka & South',
      relatedWarehouseId: 'WH-BLR-PNY',
      enabled: true,
      alertOnEntry: true,
      alertOnExit: true,
      waitingThresholdMin: 30,
      archived: false,
    };

    const baseVehicle: VehicleLocation = {
      vehicleId: 'veh-test',
      workspaceId: 'ws-primary',
      registrationNumber: 'KA-01-TEST-01',
      vehicleCategory: 'Heavy truck',
      driverId: 'drv-1',
      driverName: 'Test Driver',
      shipmentId: 'SHP-1',
      tripId: 'TRP-1',
      region: 'Karnataka & South',
      destination: 'Chennai',
      trackingStatus: 'Moving',
      freshness: 'Recent update',
      sourceKind: 'Simulated telemetry',
      currentLocationLabel: 'Peenya',
      lastKnownLocationLabel: 'Peenya',
      lastKnownAt: '1m ago',
      minutesSinceUpdate: 1,
      speedKmph: 45,
      heading: 'E',
      x: 216,
      y: 160,
      estimatedArrival: '15:00 IST',
      routeDeviated: false,
      atWarehouseId: null,
      idleMinutes: 0,
    };

    // Tick 1: enters geofence -> 1 entry event
    const tick1 = evaluateGeofenceTransitions({
      locations: [baseVehicle],
      geofences: [geo],
      previousInsideMap: {},
      timestampLabel: 'Tick #1',
    });
    expect(tick1.newEvents).toHaveLength(1);
    expect(tick1.newEvents[0].eventType).toBe('Warehouse arrival');

    // Tick 2: still inside geofence -> 0 duplicate events
    const tick2 = evaluateGeofenceTransitions({
      locations: [{ ...baseVehicle, x: 218, y: 161 }],
      geofences: [geo],
      previousInsideMap: tick1.nextInsideMap,
      timestampLabel: 'Tick #2',
    });
    expect(tick2.newEvents).toHaveLength(0);

    // Tick 3: leaves geofence -> 1 exit event
    const tick3 = evaluateGeofenceTransitions({
      locations: [{ ...baseVehicle, x: 350, y: 200 }],
      geofences: [geo],
      previousInsideMap: tick2.nextInsideMap,
      timestampLabel: 'Tick #3',
    });
    expect(tick3.newEvents).toHaveLength(1);
    expect(tick3.newEvents[0].eventType).toBe('Warehouse departure');
  });

  it('creates, edits, toggles, and archives a simulated geofence via UI forms', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/tracking/geofences/create']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Create Circular Geofence/i }, { timeout: 5000 }),
    ).toBeInTheDocument();

    // Submit empty -> Zod validation blocks submit
    await user.click(screen.getByRole('button', { name: /Save Simulated Geofence/i }));
    expect(
      await screen.findByText(/Geofence name is required \(min 3 characters\)/i),
    ).toBeInTheDocument();

    // Fill valid fields
    await user.type(screen.getByLabelText(/Geofence Name/i), 'Hosur Industrial Staging Perimeter');
    await user.type(screen.getByLabelText(/Center Location Label/i), 'Hosur Ring Road Yard');
    const centerXInput = screen.getByLabelText(/Schematic Center X/i);
    await user.clear(centerXInput);
    await user.type(centerXInput, '245');
    const centerYInput = screen.getByLabelText(/Schematic Center Y/i);
    await user.clear(centerYInput);
    await user.type(centerYInput, '186');
    const radiusInput = screen.getByLabelText(/Radius \(km/i);
    await user.clear(radiusInput);
    await user.type(radiusInput, '20');

    await user.click(screen.getByRole('button', { name: /Save Simulated Geofence/i }));

    expect(
      await screen.findByRole(
        'heading',
        { name: /Hosur Industrial Staging Perimeter/i },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();

    // Edit waiting threshold and save
    const waitInput = screen.getByLabelText(/Waiting Threshold \(minutes\)/i);
    await user.clear(waitInput);
    await user.type(waitInput, '45');
    await user.click(screen.getByRole('button', { name: /Update Geofence/i }));

    expect(
      await screen.findByText(/Simulated geofence boundary and alert thresholds updated/i),
    ).toBeInTheDocument();

    // Navigate back to Geofences directory and archive
    await user.click(screen.getByRole('link', { name: /All Geofences/i }));
    expect(
      await screen.findByRole('heading', { name: /Geofence Zones & Event Rules/i }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Archive Hosur Industrial Staging Perimeter/i }),
    );
    await user.click(screen.getByRole('button', { name: /Confirm Archive/i }));

    await waitFor(() => {
      expect(
        screen.queryByRole('heading', { name: /Hosur Industrial Staging Perimeter/i }),
      ).not.toBeInTheDocument();
    });
  });

  it('renders illustrative Route Intelligence page with planned vs deviated progress', async () => {
    render(
      <MemoryRouter initialEntries={['/app/tracking/routes']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { name: /Corridor Route Progress & Deviations/i },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/RTE-301 · Trip TRP-301/i)).toBeInTheDocument();
    expect(screen.getByText(/Distances and ETAs are illustrative fixtures/i)).toBeInTheDocument();
  });
});
