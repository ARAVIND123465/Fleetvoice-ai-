import { Suspense, lazy } from 'react';
import { MotionConfig } from 'framer-motion';
import { Navigate, Route, Routes } from 'react-router-dom';
import { PageLoader } from '@/components/common/PageLoader';
import { AppLayout } from '@/layouts/AppLayout';
import { PublicLayout } from '@/layouts/PublicLayout';
import { useAuthStore } from '@/stores/auth.store';
import { useOnboardingStore } from '@/stores/onboarding.store';

const HomePage = lazy(() => import('@/pages/HomePage'));
const ProductOverviewPage = lazy(() => import('@/pages/ProductOverviewPage'));
const VoiceAgentsPage = lazy(() => import('@/pages/VoiceAgentsPage'));
const FleetIntelligencePage = lazy(() => import('@/pages/FleetIntelligencePage'));
const ExceptionManagementPage = lazy(() => import('@/pages/ExceptionManagementPage'));
const WorkflowAutomationPage = lazy(() => import('@/pages/WorkflowAutomationPage'));
const ConversationIntelligencePage = lazy(() => import('@/pages/ConversationIntelligencePage'));
const SolutionsPage = lazy(() => import('@/pages/SolutionsPage'));
const IntegrationsPage = lazy(() => import('@/pages/IntegrationsPage'));
const PricingPage = lazy(() => import('@/pages/PricingPage'));
const DemoPage = lazy(() => import('@/pages/DemoPage'));
const WorkspacePreviewPage = lazy(() => import('@/pages/WorkspacePreviewPage'));
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

const AppDashboardPage = lazy(() => import('@/pages/app/DashboardPage'));
const AppAgentListPage = lazy(() => import('@/pages/app/voice-agents/AgentListPage'));
const AppAgentTemplatesPage = lazy(() => import('@/pages/app/voice-agents/AgentTemplatesPage'));
const AppCreateAgentPage = lazy(() => import('@/pages/app/voice-agents/CreateAgentPage'));
const AppAgentEditorPage = lazy(() => import('@/pages/app/voice-agents/AgentEditorPage'));
const AppAgentTestPage = lazy(() => import('@/pages/app/voice-agents/AgentTestPage'));
const AppAgentVersionsPage = lazy(() => import('@/pages/app/voice-agents/AgentVersionsPage'));
const AppAgentAnalyticsPage = lazy(() => import('@/pages/app/voice-agents/AgentAnalyticsPage'));
const AppLiveCallsPage = lazy(() => import('@/pages/app/conversations/LiveCallsPage'));
const AppLiveCallDetailPage = lazy(() => import('@/pages/app/conversations/LiveCallDetailPage'));
const AppConversationHistoryPage = lazy(
  () => import('@/pages/app/conversations/ConversationHistoryPage'),
);
const AppConversationAnalyticsPage = lazy(
  () => import('@/pages/app/conversations/ConversationAnalyticsPage'),
);
const AppQualityReviewPage = lazy(() => import('@/pages/app/conversations/QualityReviewPage'));
const AppCallCampaignsPage = lazy(() => import('@/pages/app/conversations/CallCampaignsPage'));
const AppConversationDetailPage = lazy(
  () => import('@/pages/app/conversations/ConversationDetailPage'),
);
const AppFleetPage = lazy(() => import('@/pages/app/fleet/FleetPage'));
const AppCreateVehiclePage = lazy(() => import('@/pages/app/fleet/CreateVehiclePage'));
const AppVehicleDetailPage = lazy(() => import('@/pages/app/fleet/VehicleDetailPage'));
const AppEditVehiclePage = lazy(() => import('@/pages/app/fleet/EditVehiclePage'));
const AppFleetMaintenancePage = lazy(() => import('@/pages/app/fleet/MaintenancePage'));
const AppFleetAssignmentsPage = lazy(() => import('@/pages/app/fleet/AssignmentsPage'));
const AppFleetDocumentsPage = lazy(() => import('@/pages/app/fleet/FleetDocumentsPage'));
const AppFleetAnalyticsPage = lazy(() => import('@/pages/app/fleet/FleetAnalyticsPage'));
const AppDriversPage = lazy(() => import('@/pages/app/drivers/DriversPage'));
const AppCreateDriverPage = lazy(() => import('@/pages/app/drivers/CreateDriverPage'));
const AppDriverDetailPage = lazy(() => import('@/pages/app/drivers/DriverDetailPage'));
const AppEditDriverPage = lazy(() => import('@/pages/app/drivers/EditDriverPage'));
const AppDriverAvailabilityPage = lazy(() => import('@/pages/app/drivers/DriverAvailabilityPage'));
const AppDriverCheckInsPage = lazy(() => import('@/pages/app/drivers/DriverCheckInsPage'));
const AppDriverDocumentsPage = lazy(() => import('@/pages/app/drivers/DriverDocumentsPage'));
const AppShipmentsPage = lazy(() => import('@/pages/app/shipments/ShipmentsPage'));
const AppCreateShipmentPage = lazy(() => import('@/pages/app/shipments/CreateShipmentPage'));
const AppShipmentImportPage = lazy(() => import('@/pages/app/shipments/ShipmentImportPage'));
const AppShipmentAnalyticsPage = lazy(() => import('@/pages/app/shipments/ShipmentAnalyticsPage'));
const AppEditShipmentPage = lazy(() => import('@/pages/app/shipments/EditShipmentPage'));
const AppDeliveryConfirmationPage = lazy(
  () => import('@/pages/app/shipments/DeliveryConfirmationPage'),
);
const AppShipmentDetailPage = lazy(() => import('@/pages/app/shipments/ShipmentDetailPage'));
const AppTripsPage = lazy(() => import('@/pages/app/trips/TripsPage'));
const AppCreateTripPage = lazy(() => import('@/pages/app/trips/CreateTripPage'));
const AppEditTripPage = lazy(() => import('@/pages/app/trips/EditTripPage'));
const AppTripDetailPage = lazy(() => import('@/pages/app/trips/TripDetailPage'));
const AppCustomersPage = lazy(() => import('@/pages/app/customers/CustomersPage'));
const AppCustomerDetailPage = lazy(() => import('@/pages/app/customers/CustomerDetailPage'));
const AppWarehousesPage = lazy(() => import('@/pages/app/warehouses/WarehousesPage'));
const AppWarehouseDetailPage = lazy(() => import('@/pages/app/warehouses/WarehouseDetailPage'));
const AppTrackingPage = lazy(() => import('@/pages/app/tracking/LiveTrackingPage'));
const AppVehicleTrackingPage = lazy(() => import('@/pages/app/tracking/VehicleTrackingPage'));
const AppTrackingRoutesPage = lazy(() => import('@/pages/app/tracking/RoutesPage'));
const AppGeofencesPage = lazy(() => import('@/pages/app/tracking/GeofencesPage'));
const AppCreateGeofencePage = lazy(() => import('@/pages/app/tracking/CreateGeofencePage'));
const AppGeofenceDetailPage = lazy(() => import('@/pages/app/tracking/GeofenceDetailPage'));
const AppLocationHistoryPage = lazy(() => import('@/pages/app/tracking/LocationHistoryPage'));
const AppTripPlaybackPage = lazy(() => import('@/pages/app/tracking/TripPlaybackPage'));
const AppLocationAlertsPage = lazy(() => import('@/pages/app/tracking/LocationAlertsPage'));
const AppWarehouseTrackingPage = lazy(
  () => import('@/pages/app/tracking/WarehouseTrackingPage'),
);
const AppTrackingAnalyticsPage = lazy(
  () => import('@/pages/app/tracking/TrackingAnalyticsPage'),
);
const AppIncidentsPage = lazy(() => import('@/pages/app/IncidentsPage'));
const AppWorkflowsPage = lazy(() => import('@/pages/app/WorkflowsPage'));
const AppKnowledgeBasePage = lazy(() => import('@/pages/app/KnowledgeBasePage'));
const AppApprovalsPage = lazy(() => import('@/pages/app/ApprovalsPage'));
const AppAnalyticsPage = lazy(() => import('@/pages/app/AnalyticsPage'));
const AppPredictionsPage = lazy(() => import('@/pages/app/PredictionsPage'));
const AppIntegrationsPage = lazy(() => import('@/pages/app/IntegrationsPage'));
const AppTeamPage = lazy(() => import('@/pages/app/TeamPage'));
const AppBillingPage = lazy(() => import('@/pages/app/BillingPage'));
const AppAuditLogsPage = lazy(() => import('@/pages/app/AuditLogsPage'));
const AppSettingsPage = lazy(() => import('@/pages/app/SettingsPage'));
const AppProfilePage = lazy(() => import('@/pages/app/ProfilePage'));
const AppNotificationsPage = lazy(() => import('@/pages/app/NotificationsPage'));

const CompanyProfilePage = lazy(() => import('@/pages/onboarding/CompanyProfilePage'));
const FleetConfigurationPage = lazy(() => import('@/pages/onboarding/FleetConfigurationPage'));
const VoicePreferencesPage = lazy(() => import('@/pages/onboarding/VoicePreferencesPage'));
const TeamSetupPage = lazy(() => import('@/pages/onboarding/TeamSetupPage'));
const IntegrationSetupPage = lazy(() => import('@/pages/onboarding/IntegrationSetupPage'));
const ReviewPage = lazy(() => import('@/pages/onboarding/ReviewPage'));
const OnboardingSuccessPage = lazy(() => import('@/pages/onboarding/OnboardingSuccessPage'));

function OnboardingEntryRedirect(): JSX.Element {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isCompleted = useOnboardingStore((s) => s.isCompleted);
  const getEarliestIncompleteRoute = useOnboardingStore((s) => s.getEarliestIncompleteRoute);
  if (isCompleted) {
    return <Navigate to={isAuthenticated ? '/app/dashboard' : '/login'} replace />;
  }
  return <Navigate to={getEarliestIncompleteRoute()} replace />;
}

export default function App(): JSX.Element {
  return (
    <MotionConfig reducedMotion="user">
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/product" element={<ProductOverviewPage />} />
            <Route path="/product/voice-agents" element={<VoiceAgentsPage />} />
            <Route path="/product/fleet-intelligence" element={<FleetIntelligencePage />} />
            <Route path="/product/exception-management" element={<ExceptionManagementPage />} />
            <Route path="/product/automation" element={<WorkflowAutomationPage />} />
            <Route path="/product/conversations" element={<ConversationIntelligencePage />} />
            <Route path="/solutions" element={<SolutionsPage />} />
            <Route path="/integrations" element={<IntegrationsPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/demo" element={<DemoPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/workspace-preview" element={<WorkspacePreviewPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          <Route path="/app" element={<AppLayout />}>
            <Route index element={<Navigate to="/app/dashboard" replace />} />
            <Route path="dashboard" element={<AppDashboardPage />} />
            <Route path="voice-agents" element={<AppAgentListPage />} />
            <Route path="voice-agents/templates" element={<AppAgentTemplatesPage />} />
            <Route path="voice-agents/create" element={<AppCreateAgentPage />} />
            <Route path="voice-agents/:agentId" element={<AppAgentEditorPage />} />
            <Route path="voice-agents/:agentId/test" element={<AppAgentTestPage />} />
            <Route path="voice-agents/:agentId/versions" element={<AppAgentVersionsPage />} />
            <Route path="voice-agents/:agentId/analytics" element={<AppAgentAnalyticsPage />} />
            <Route path="live-calls" element={<AppLiveCallsPage />} />
            <Route path="live-calls/:callId" element={<AppLiveCallDetailPage />} />
            <Route path="conversations" element={<AppConversationHistoryPage />} />
            <Route path="conversations/analytics" element={<AppConversationAnalyticsPage />} />
            <Route path="conversations/quality-review" element={<AppQualityReviewPage />} />
            <Route path="conversations/campaigns" element={<AppCallCampaignsPage />} />
            <Route path="conversations/:conversationId" element={<AppConversationDetailPage />} />
            <Route path="fleet" element={<AppFleetPage />} />
            <Route path="fleet/create" element={<AppCreateVehiclePage />} />
            <Route path="fleet/maintenance" element={<AppFleetMaintenancePage />} />
            <Route path="fleet/assignments" element={<AppFleetAssignmentsPage />} />
            <Route path="fleet/documents" element={<AppFleetDocumentsPage />} />
            <Route path="fleet/analytics" element={<AppFleetAnalyticsPage />} />
            <Route path="fleet/:vehicleId" element={<AppVehicleDetailPage />} />
            <Route path="fleet/:vehicleId/edit" element={<AppEditVehiclePage />} />
            <Route path="drivers" element={<AppDriversPage />} />
            <Route path="drivers/create" element={<AppCreateDriverPage />} />
            <Route path="drivers/availability" element={<AppDriverAvailabilityPage />} />
            <Route path="drivers/check-ins" element={<AppDriverCheckInsPage />} />
            <Route path="drivers/documents" element={<AppDriverDocumentsPage />} />
            <Route path="drivers/:driverId" element={<AppDriverDetailPage />} />
            <Route path="drivers/:driverId/edit" element={<AppEditDriverPage />} />
            <Route path="shipments" element={<AppShipmentsPage />} />
            <Route path="shipments/create" element={<AppCreateShipmentPage />} />
            <Route path="shipments/import" element={<AppShipmentImportPage />} />
            <Route path="shipments/analytics" element={<AppShipmentAnalyticsPage />} />
            <Route path="shipments/:shipmentId" element={<AppShipmentDetailPage />} />
            <Route path="shipments/:shipmentId/edit" element={<AppEditShipmentPage />} />
            <Route path="shipments/:shipmentId/timeline" element={<AppShipmentDetailPage />} />
            <Route
              path="shipments/:shipmentId/delivery"
              element={<AppDeliveryConfirmationPage />}
            />
            <Route path="trips" element={<AppTripsPage />} />
            <Route path="trips/create" element={<AppCreateTripPage />} />
            <Route path="trips/:tripId" element={<AppTripDetailPage />} />
            <Route path="trips/:tripId/edit" element={<AppEditTripPage />} />
            <Route path="customers" element={<AppCustomersPage />} />
            <Route path="customers/:customerId" element={<AppCustomerDetailPage />} />
            <Route path="warehouses" element={<AppWarehousesPage />} />
            <Route path="warehouses/:warehouseId" element={<AppWarehouseDetailPage />} />
            <Route path="tracking" element={<AppTrackingPage />} />
            <Route path="tracking/vehicles/:vehicleId" element={<AppVehicleTrackingPage />} />
            <Route path="tracking/routes" element={<AppTrackingRoutesPage />} />
            <Route path="tracking/geofences" element={<AppGeofencesPage />} />
            <Route path="tracking/geofences/create" element={<AppCreateGeofencePage />} />
            <Route path="tracking/geofences/:geofenceId" element={<AppGeofenceDetailPage />} />
            <Route path="tracking/history" element={<AppLocationHistoryPage />} />
            <Route path="tracking/playback/:tripId" element={<AppTripPlaybackPage />} />
            <Route path="tracking/alerts" element={<AppLocationAlertsPage />} />
            <Route path="tracking/warehouses" element={<AppWarehouseTrackingPage />} />
            <Route path="tracking/analytics" element={<AppTrackingAnalyticsPage />} />
            <Route path="incidents" element={<AppIncidentsPage />} />
            <Route path="workflows" element={<AppWorkflowsPage />} />
            <Route path="knowledge-base" element={<AppKnowledgeBasePage />} />
            <Route path="approvals" element={<AppApprovalsPage />} />
            <Route path="analytics" element={<AppAnalyticsPage />} />
            <Route path="predictions" element={<AppPredictionsPage />} />
            <Route path="integrations" element={<AppIntegrationsPage />} />
            <Route path="team" element={<AppTeamPage />} />
            <Route path="billing" element={<AppBillingPage />} />
            <Route path="audit-logs" element={<AppAuditLogsPage />} />
            <Route path="settings" element={<AppSettingsPage />} />
            <Route path="profile" element={<AppProfilePage />} />
            <Route path="notifications" element={<AppNotificationsPage />} />
            <Route path="*" element={<Navigate to="/app/dashboard" replace />} />
          </Route>

          <Route path="/onboarding" element={<OnboardingEntryRedirect />} />
          <Route path="/onboarding/company" element={<CompanyProfilePage />} />
          <Route path="/onboarding/fleet" element={<FleetConfigurationPage />} />
          <Route path="/onboarding/voice-ai" element={<VoicePreferencesPage />} />
          <Route path="/onboarding/team" element={<TeamSetupPage />} />
          <Route path="/onboarding/integrations" element={<IntegrationSetupPage />} />
          <Route path="/onboarding/review" element={<ReviewPage />} />
          <Route path="/onboarding/success" element={<OnboardingSuccessPage />} />
        </Routes>
      </Suspense>
    </MotionConfig>
  );
}
