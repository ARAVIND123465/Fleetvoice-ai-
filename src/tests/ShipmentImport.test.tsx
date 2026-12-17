import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { DEFAULT_MOCK_WORKSPACES } from '@/data/workspace.mock';
import {
  EXPECTED_IMPORT_COLUMNS,
  parseCsvMatrix,
  validateImportFileMetadata,
  validateImportRows,
} from '@/services/shipmentImport.service';
import { useAuthStore } from '@/stores/auth.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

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

describe('Task 12 — Local Browser Bulk Shipment Import', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useShipmentsStore.getState().resetShipmentsStore();
    useWorkspaceStore.setState({
      activeWorkspaceId: DEFAULT_MOCK_WORKSPACES[0].id,
      workspaces: [...DEFAULT_MOCK_WORKSPACES],
    });
    seedAuth();
  });

  it('validates file metadata, detects duplicates and row errors, and imports valid shipments cleanly', async () => {
    const user = userEvent.setup();

    // Metadata size & extension guards
    expect(validateImportFileMetadata({ name: 'bad.exe', size: 100 })).toMatch(
      /Unsupported file type/i,
    );
    expect(validateImportFileMetadata({ name: 'big.csv', size: 3 * 1024 * 1024 })).toMatch(
      /exceeds demonstration 2 MB/i,
    );

    // Row validation detects duplicate SHP-4812 & invalid weight row
    const csvSample = [
      EXPECTED_IMPORT_COLUMNS.join(','),
      'SHP-4812,Deccan Retail,BLR,CBE,Electronics,10,2000,2026-12-17,2026-12-18,Standard',
      'SHP-6001,Metro Foods,BLR,CHE,Dry Stock,5,-10,2026-12-17,2026-12-18,Standard',
      'SHP-6002,Malabar Marine,COK,BLR,Packaging,12,1800,2026-12-17,2026-12-18,Priority',
    ].join('\n');

    const matrix = parseCsvMatrix(csvSample);
    const colMap: Record<string, number> = {};
    EXPECTED_IMPORT_COLUMNS.forEach((c, idx) => {
      colMap[c] = idx;
    });

    const validation = validateImportRows({
      fileName: 'batch.csv',
      matrix,
      columnMap: colMap,
      existingShipments: useShipmentsStore.getState().shipments,
    });
    expect(validation.duplicateRows).toBe(1);
    expect(validation.errorRows).toBe(2);
    expect(validation.validRows).toBe(1);

    // Interactive BulkImportWizard sample load -> confirm import
    render(
      <MemoryRouter initialEntries={['/app/shipments/import']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Bulk Shipment Import/i }, { timeout: 6000 }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Load Sample Into Preview/i }));
    await user.click(screen.getByRole('button', { name: /Import 2 Valid Shipment\(s\)/i }));

    expect(
      await screen.findByText(/Imported 2 valid simulated shipment\(s\)/i),
    ).toBeInTheDocument();
    expect(useShipmentsStore.getState().shipments.some((s) => s.id === 'SHP-5101')).toBe(true);
  });
});
