import { Suspense, lazy, useState } from 'react';
import { useDashboardMetrics, useDashboardSimulation } from '@/hooks';
import { useAuthStore } from '@/stores/auth.store';
import { useDashboardStore } from '@/stores/dashboard.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { AIActivityFeed } from '@/components/dashboard/AIActivityFeed';
import { ApprovalQueue } from '@/components/dashboard/ApprovalQueue';
import { DashboardErrorState } from '@/components/dashboard/DashboardErrorState';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { DashboardSkeleton } from '@/components/dashboard/DashboardSkeleton';
import { FleetOperationsMap } from '@/components/dashboard/FleetOperationsMap';
import { KPIGrid } from '@/components/dashboard/KPIGrid';
import { LiveVoiceActivity } from '@/components/dashboard/LiveVoiceActivity';
import { PriorityIncidentPanel } from '@/components/dashboard/PriorityIncidentPanel';
import { ShipmentOverviewTable } from '@/components/dashboard/ShipmentOverviewTable';
import { ConversationDetailDrawer } from '@/components/dashboard/drawers/ConversationDetailDrawer';
import { IncidentDetailDrawer } from '@/components/dashboard/drawers/IncidentDetailDrawer';
import { ShipmentDetailDrawer } from '@/components/dashboard/drawers/ShipmentDetailDrawer';
import { VehicleDetailDrawer } from '@/components/dashboard/drawers/VehicleDetailDrawer';
import { PageContainer } from '@/components/shared/PageContainer';

const OperationalCharts = lazy(() => import('@/components/dashboard/charts/OperationalCharts'));

export default function DashboardPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const operatorName = useAuthStore((s) => s.user.fullName);

  useDashboardSimulation(activeWorkspace.id);
  const { metrics } = useDashboardMetrics(activeWorkspace.id);

  const isRefreshing = useDashboardStore((s) => s.isRefreshing);
  const errorMessage = useDashboardStore((s) => s.errorMessage);
  const refreshDashboard = useDashboardStore((s) => s.refreshDashboard);

  const vehicles = useDashboardStore((s) => s.vehicles);
  const conversations = useDashboardStore((s) => s.conversations);
  const incidents = useDashboardStore((s) => s.incidents);
  const shipments = useDashboardStore((s) => s.shipments);

  const selectVehicle = useDashboardStore((s) => s.selectVehicle);
  const selectedVehicleId = useDashboardStore((s) => s.selectedVehicleId);
  const selectConversation = useDashboardStore((s) => s.selectConversation);
  const selectedConversationId = useDashboardStore((s) => s.selectedConversationId);
  const selectIncident = useDashboardStore((s) => s.selectIncident);
  const selectedIncidentId = useDashboardStore((s) => s.selectedIncidentId);
  const selectShipment = useDashboardStore((s) => s.selectShipment);
  const selectedShipmentId = useDashboardStore((s) => s.selectedShipmentId);

  const acknowledgeIncident = useDashboardStore((s) => s.acknowledgeIncident);
  const assignIncidentOperator = useDashboardStore((s) => s.assignIncidentOperator);

  const [vehicleDrawerOpen, setVehicleDrawerOpen] = useState(false);

  const drawerVehicle =
    vehicleDrawerOpen && selectedVehicleId
      ? (vehicles.find((v) => v.id === selectedVehicleId) ?? null)
      : null;
  const drawerConversation = selectedConversationId
    ? (conversations.find((c) => c.id === selectedConversationId) ?? null)
    : null;
  const drawerIncident = selectedIncidentId
    ? (incidents.find((i) => i.id === selectedIncidentId) ?? null)
    : null;
  const drawerShipment = selectedShipmentId
    ? (shipments.find((s) => s.id === selectedShipmentId) ?? null)
    : null;

  return (
    <PageContainer className="max-w-[1380px]">
      <DashboardHeader />

      {errorMessage ? (
        <DashboardErrorState message={errorMessage} onRetry={refreshDashboard} />
      ) : isRefreshing ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6">
          <KPIGrid kpis={metrics.kpis} />

          {/* Fleet Operations Map + Live Voice Activity */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.15fr_1fr]">
            <FleetOperationsMap
              workspaceId={activeWorkspace.id}
              onInspectVehicle={(veh) => {
                selectVehicle(veh.id);
                setVehicleDrawerOpen(true);
              }}
            />
            <LiveVoiceActivity
              workspaceId={activeWorkspace.id}
              onSelectConversation={(conv) => selectConversation(conv.id)}
            />
          </div>

          {/* Priority Incidents + Human Approval Queue */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <PriorityIncidentPanel
              workspaceId={activeWorkspace.id}
              onInspectIncident={(inc) => selectIncident(inc.id)}
              onAcknowledgeIncident={(incId) => acknowledgeIncident(incId, operatorName)}
            />
            <ApprovalQueue workspaceId={activeWorkspace.id} />
          </div>

          {/* Lazy-Loaded Recharts Operational Analytics */}
          <Suspense fallback={<DashboardSkeleton />}>
            <OperationalCharts metrics={metrics} />
          </Suspense>

          {/* Shipment Intelligence Table + AI Activity Feed */}
          <div className="space-y-5">
            <ShipmentOverviewTable
              workspaceId={activeWorkspace.id}
              onSelectShipment={(shp) => selectShipment(shp.id)}
            />
            <AIActivityFeed workspaceId={activeWorkspace.id} />
          </div>
        </div>
      )}

      <VehicleDetailDrawer vehicle={drawerVehicle} onClose={() => setVehicleDrawerOpen(false)} />
      <ConversationDetailDrawer
        conversation={drawerConversation}
        onClose={() => selectConversation(null)}
      />
      <IncidentDetailDrawer
        incident={drawerIncident}
        onAcknowledge={(id) => acknowledgeIncident(id, operatorName)}
        onAssignOperator={assignIncidentOperator}
        onClose={() => selectIncident(null)}
      />
      <ShipmentDetailDrawer shipment={drawerShipment} onClose={() => selectShipment(null)} />
    </PageContainer>
  );
}
