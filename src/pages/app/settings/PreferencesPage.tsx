import { useMemo } from 'react';
import { usePermissions } from '@/hooks/usePermissions';
import { filterRecordsByAccessScope } from '@/services/permission.service';
import { useFleetStore } from '@/stores/fleet.store';
import { useIncidentsStore } from '@/stores/incidents.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { SettingsNavLayout } from '@/components/settings/SettingsNavLayout';

export default function PreferencesPage(): JSX.Element {
  const { activeWorkspace, workspaceBranches, activeBranchFilter, setBranchFilter, currentScope } =
    usePermissions();

  const vehicles = useFleetStore((s) => s.vehicles);
  const shipments = useShipmentsStore((s) => s.shipments);
  const incidents = useIncidentsStore((s) => s.incidents);

  const wsVehicles = useMemo(
    () =>
      filterRecordsByAccessScope(
        vehicles.filter((v) => v.workspaceId === activeWorkspace.id),
        currentScope,
        (v) => ({ region: v.region, resourceId: v.id }),
      ),
    [vehicles, activeWorkspace.id, currentScope],
  );

  const wsShipments = useMemo(
    () =>
      filterRecordsByAccessScope(
        shipments.filter((s) => s.workspaceId === activeWorkspace.id),
        currentScope,
        (s) => ({ region: s.region, resourceId: s.id }),
      ),
    [shipments, activeWorkspace.id, currentScope],
  );

  const wsIncidents = useMemo(
    () =>
      filterRecordsByAccessScope(
        incidents.filter((i) => i.workspaceId === activeWorkspace.id),
        currentScope,
        (i) => ({ region: i.region, resourceId: i.id }),
      ),
    [incidents, activeWorkspace.id, currentScope],
  );

  return (
    <PageContainer className="max-w-[1440px]">
      <SettingsNavLayout>
        <PageHeader
          eyebrow={`${activeWorkspace.organizationName} · Scoped Access`}
          title="Regional Scope & Console Preferences"
          description="Preview how branch and regional access scopes filter vehicles, shipments, incidents, and global command palette lookups consistently (non-tenant frontend demo)."
          badgeLabel={currentScope.scopeType}
          badgeTone="powder"
        />

        <section className="fv-card space-y-4 p-5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <strong className="font-display text-base font-semibold text-navy">
                Active Regional Branch Filter Simulation
              </strong>
              <p className="text-navy-muted">
                Select a branch below to inspect scoped records filtered by{' '}
                <code>canAccessResource</code> / <code>filterRecordsByAccessScope</code>.
              </p>
            </div>

            <select
              aria-label="Select regional access scope branch"
              value={activeBranchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 font-semibold text-navy"
            >
              <option value="all">Default Member / Role Scope ({currentScope.scopeType})</option>
              {workspaceBranches.map((b) => (
                <option key={b.id} value={b.id}>
                  Scope to Branch: {b.name} ({b.region})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-navy/10 bg-frost/70 p-4">
              <span className="text-[11px] text-navy-muted">Scoped Vehicles Visible</span>
              <strong className="mt-1 block font-display text-2xl font-bold text-navy">
                {wsVehicles.length}
              </strong>
            </div>
            <div className="rounded-xl border border-navy/10 bg-frost/70 p-4">
              <span className="text-[11px] text-navy-muted">Scoped Shipments Visible</span>
              <strong className="mt-1 block font-display text-2xl font-bold text-navy">
                {wsShipments.length}
              </strong>
            </div>
            <div className="rounded-xl border border-navy/10 bg-frost/70 p-4">
              <span className="text-[11px] text-navy-muted">Scoped Incidents Visible</span>
              <strong className="mt-1 block font-display text-2xl font-bold text-navy">
                {wsIncidents.length}
              </strong>
            </div>
          </div>
        </section>
      </SettingsNavLayout>
    </PageContainer>
  );
}
