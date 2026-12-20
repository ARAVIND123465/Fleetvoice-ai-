import { Suspense, lazy } from 'react';
import { MotionConfig } from 'framer-motion';
import { Navigate, Route, Routes } from 'react-router-dom';
import { PageLoader } from '@/components/common/PageLoader';
import { PublicLayout } from '@/layouts/PublicLayout';
import { useAuthStore } from '@/stores/auth.store';
import { useOnboardingStore } from '@/stores/onboarding.store';

const AppLayout = lazy(() => import('@/layouts/AppLayout').then((m) => ({ default: m.AppLayout })));
const SuperAdminLayout = lazy(() =>
  import('@/layouts/SuperAdminLayout').then((m) => ({ default: m.SuperAdminLayout })),
);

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
const AppLiveVoiceLabPage = lazy(() => import('@/pages/app/voice-ai/LiveVoiceLabPage'));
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
const AppWarehouseTrackingPage = lazy(() => import('@/pages/app/tracking/WarehouseTrackingPage'));
const AppTrackingAnalyticsPage = lazy(() => import('@/pages/app/tracking/TrackingAnalyticsPage'));
const AppIncidentsPage = lazy(() => import('@/pages/app/incidents/IncidentsPage'));
const AppCreateIncidentPage = lazy(() => import('@/pages/app/incidents/CreateIncidentPage'));
const AppIncidentDetailPage = lazy(() => import('@/pages/app/incidents/IncidentDetailPage'));
const AppEditIncidentPage = lazy(() => import('@/pages/app/incidents/EditIncidentPage'));
const AppIncidentRecoveryPage = lazy(() => import('@/pages/app/incidents/IncidentRecoveryPage'));
const AppIncidentTimelinePage = lazy(() => import('@/pages/app/incidents/IncidentTimelinePage'));
const AppEscalationsPage = lazy(() => import('@/pages/app/incidents/EscalationsPage'));
const AppIncidentPlaybooksPage = lazy(() => import('@/pages/app/incidents/IncidentPlaybooksPage'));
const AppIncidentAnalyticsPage = lazy(() => import('@/pages/app/incidents/IncidentAnalyticsPage'));
const AppWorkflowsPage = lazy(() => import('@/pages/app/workflows/WorkflowsPage'));
const AppCreateWorkflowPage = lazy(() => import('@/pages/app/workflows/CreateWorkflowPage'));
const AppWorkflowTemplatesPage = lazy(() => import('@/pages/app/workflows/WorkflowTemplatesPage'));
const AppWorkflowDetailPage = lazy(() => import('@/pages/app/workflows/WorkflowDetailPage'));
const AppWorkflowEditorPage = lazy(() => import('@/pages/app/workflows/WorkflowEditorPage'));
const AppWorkflowSettingsPage = lazy(() => import('@/pages/app/workflows/WorkflowSettingsPage'));
const AppWorkflowVersionsPage = lazy(() => import('@/pages/app/workflows/WorkflowVersionsPage'));
const AppWorkflowExecutionsPage = lazy(
  () => import('@/pages/app/workflows/WorkflowExecutionsPage'),
);
const AppExecutionDetailPage = lazy(() => import('@/pages/app/workflows/ExecutionDetailPage'));
const AppWorkflowAnalyticsPage = lazy(() => import('@/pages/app/workflows/WorkflowAnalyticsPage'));
const AppKnowledgeBasePage = lazy(() => import('@/pages/app/knowledge-base/KnowledgeBasePage'));
const AppCreateKnowledgeBasePage = lazy(
  () => import('@/pages/app/knowledge-base/CreateKnowledgeBasePage'),
);
const AppKnowledgeBaseDetailPage = lazy(
  () => import('@/pages/app/knowledge-base/KnowledgeBaseDetailPage'),
);
const AppKnowledgeDocumentsPage = lazy(
  () => import('@/pages/app/knowledge-base/KnowledgeDocumentsPage'),
);
const AppKnowledgeSettingsPage = lazy(
  () => import('@/pages/app/knowledge-base/KnowledgeSettingsPage'),
);
const AppAgentKnowledgeMappingPage = lazy(
  () => import('@/pages/app/knowledge-base/AgentKnowledgeMappingPage'),
);
const AppDocumentDetailPage = lazy(() => import('@/pages/app/knowledge-base/DocumentDetailPage'));
const AppDocumentChunksPage = lazy(() => import('@/pages/app/knowledge-base/DocumentChunksPage'));
const AppDocumentVersionsPage = lazy(
  () => import('@/pages/app/knowledge-base/DocumentVersionsPage'),
);
const AppDocumentUploadPage = lazy(() => import('@/pages/app/knowledge-base/DocumentUploadPage'));
const AppRetrievalPlaygroundPage = lazy(
  () => import('@/pages/app/knowledge-base/RetrievalPlaygroundPage'),
);
const AppKnowledgeAnalyticsPage = lazy(
  () => import('@/pages/app/knowledge-base/KnowledgeAnalyticsPage'),
);
const AppApprovalsPage = lazy(() => import('@/pages/app/approvals/ApprovalsPage'));
const AppApprovalDetailPage = lazy(() => import('@/pages/app/approvals/ApprovalDetailPage'));
const AppAnalyticsPage = lazy(() => import('@/pages/app/analytics/AnalyticsPage'));
const ExecAnalyticsShipmentsPage = lazy(
  () => import('@/pages/app/analytics/ShipmentAnalyticsPage'),
);
const ExecAnalyticsFleetPage = lazy(() => import('@/pages/app/analytics/FleetAnalyticsPage'));
const ExecAnalyticsVoicePage = lazy(() => import('@/pages/app/analytics/VoiceAnalyticsPage'));
const ExecAnalyticsIncidentsPage = lazy(
  () => import('@/pages/app/analytics/IncidentAnalyticsPage'),
);
const ExecAnalyticsWarehousesPage = lazy(
  () => import('@/pages/app/analytics/WarehouseAnalyticsPage'),
);
const ExecAnalyticsWorkflowsPage = lazy(
  () => import('@/pages/app/analytics/WorkflowAnalyticsPage'),
);
const ExecAnalyticsKnowledgePage = lazy(
  () => import('@/pages/app/analytics/KnowledgeAnalyticsPage'),
);
const ExecAnalyticsIntegrationsPage = lazy(
  () => import('@/pages/app/analytics/IntegrationAnalyticsPage'),
);
const ExecAnalyticsCostsPage = lazy(() => import('@/pages/app/analytics/CostAnalyticsPage'));
const AppReportsPage = lazy(() => import('@/pages/app/analytics/ReportsPage'));
const AppReportDetailPage = lazy(() => import('@/pages/app/analytics/ReportDetailPage'));

const AppPredictionsPage = lazy(() => import('@/pages/app/predictions/PredictionsPage'));
const AppShipmentRiskPage = lazy(() => import('@/pages/app/predictions/ShipmentRiskPage'));
const AppShipmentRiskDetailPage = lazy(
  () => import('@/pages/app/predictions/ShipmentRiskDetailPage'),
);
const AppMaintenancePredictionPage = lazy(
  () => import('@/pages/app/predictions/MaintenancePredictionPage'),
);
const AppWarehousePredictionPage = lazy(
  () => import('@/pages/app/predictions/WarehousePredictionPage'),
);
const AppForecastsPage = lazy(() => import('@/pages/app/predictions/ForecastsPage'));
const AppRecommendationsPage = lazy(() => import('@/pages/app/predictions/RecommendationsPage'));
const AppModelRegistryPage = lazy(() => import('@/pages/app/predictions/ModelRegistryPage'));
const AppIntegrationsPage = lazy(() => import('@/pages/app/integrations/IntegrationsPage'));
const AppIntegrationMarketplacePage = lazy(
  () => import('@/pages/app/integrations/MarketplacePage'),
);
const AppConnectedApplicationsPage = lazy(
  () => import('@/pages/app/integrations/ConnectedApplicationsPage'),
);
const AppIntegrationDetailPage = lazy(
  () => import('@/pages/app/integrations/IntegrationDetailPage'),
);
const AppConnectionDetailPage = lazy(() => import('@/pages/app/integrations/ConnectionDetailPage'));
const AppCustomIntegrationPage = lazy(
  () => import('@/pages/app/integrations/CustomIntegrationPage'),
);
const AppAPIPlaygroundPage = lazy(() => import('@/pages/app/integrations/APIPlaygroundPage'));
const AppWebhooksPage = lazy(() => import('@/pages/app/integrations/WebhooksPage'));
const AppWebhookDetailPage = lazy(() => import('@/pages/app/integrations/WebhookDetailPage'));
const AppMCPServersPage = lazy(() => import('@/pages/app/integrations/MCPServersPage'));
const AppCreateMCPServerPage = lazy(() => import('@/pages/app/integrations/CreateMCPServerPage'));
const AppMCPServerDetailPage = lazy(() => import('@/pages/app/integrations/MCPServerDetailPage'));
const AppIntegrationLogsPage = lazy(() => import('@/pages/app/integrations/IntegrationLogsPage'));
const AppIntegrationAnalyticsPage = lazy(
  () => import('@/pages/app/integrations/IntegrationAnalyticsPage'),
);
const AppTeamPage = lazy(() => import('@/pages/app/team/TeamPage'));
const AppMembersPage = lazy(() => import('@/pages/app/team/MembersPage'));
const AppMemberDetailPage = lazy(() => import('@/pages/app/team/MemberDetailPage'));
const AppInvitationsPage = lazy(() => import('@/pages/app/team/InvitationsPage'));
const AppRolesPage = lazy(() => import('@/pages/app/team/RolesPage'));
const AppCreateRolePage = lazy(() => import('@/pages/app/team/CreateRolePage'));
const AppRoleDetailPage = lazy(() => import('@/pages/app/team/RoleDetailPage'));
const AppPermissionMatrixPage = lazy(() => import('@/pages/app/team/PermissionMatrixPage'));
const AppDepartmentsPage = lazy(() => import('@/pages/app/team/DepartmentsPage'));
const AppDepartmentDetailPage = lazy(() => import('@/pages/app/team/DepartmentDetailPage'));
const AppBranchesPage = lazy(() => import('@/pages/app/team/BranchesPage'));
const AppBranchDetailPage = lazy(() => import('@/pages/app/team/BranchDetailPage'));
const AppBillingPage = lazy(() => import('@/pages/app/billing/BillingPage'));
const AppSubscriptionPage = lazy(() => import('@/pages/app/billing/SubscriptionPage'));
const AppBillingPlansPage = lazy(() => import('@/pages/app/billing/PlansPage'));
const AppBillingUsagePage = lazy(() => import('@/pages/app/billing/UsagePage'));
const AppVoiceUsagePage = lazy(() => import('@/pages/app/billing/VoiceUsagePage'));
const AppAIUsagePage = lazy(() => import('@/pages/app/billing/AIUsagePage'));
const AppWorkflowUsagePage = lazy(() => import('@/pages/app/billing/WorkflowUsagePage'));
const AppBillingInvoicesPage = lazy(() => import('@/pages/app/billing/InvoicesPage'));
const AppBillingInvoiceDetailPage = lazy(() => import('@/pages/app/billing/InvoiceDetailPage'));
const AppPaymentMethodsPage = lazy(() => import('@/pages/app/billing/PaymentMethodsPage'));
const AppBillingTransactionsPage = lazy(() => import('@/pages/app/billing/TransactionsPage'));
const AppBillingEstimatorPage = lazy(() => import('@/pages/app/billing/CostEstimatorPage'));
const AppBillingAlertsPage = lazy(() => import('@/pages/app/billing/BillingAlertsPage'));
const AppBillingSettingsPage = lazy(() => import('@/pages/app/billing/BillingSettingsPage'));
const AppAuditLogsPage = lazy(() => import('@/pages/app/audit/AuditLogsPage'));
const AppAuditSecurityPage = lazy(() => import('@/pages/app/audit/SecurityEventsPage'));
const AppAuditVoiceAgentsPage = lazy(() => import('@/pages/app/audit/VoiceAgentAuditPage'));
const AppAuditWorkflowsPage = lazy(() => import('@/pages/app/audit/WorkflowAuditPage'));
const AppAuditIntegrationsPage = lazy(() => import('@/pages/app/audit/IntegrationAuditPage'));
const AppAuditApprovalsPage = lazy(() => import('@/pages/app/audit/ApprovalAuditPage'));
const AppAuditDataAccessPage = lazy(() => import('@/pages/app/audit/DataAccessAuditPage'));
const AppAuditGovernancePage = lazy(() => import('@/pages/app/audit/GovernancePage'));
const AppAuditExportsPage = lazy(() => import('@/pages/app/audit/AuditExportsPage'));
const AppAuditEventDetailPage = lazy(() => import('@/pages/app/audit/AuditEventDetailPage'));
const AppSettingsPage = lazy(() => import('@/pages/app/settings/SettingsPage'));
const AppOrganizationSettingsPage = lazy(
  () => import('@/pages/app/settings/OrganizationSettingsPage'),
);
const AppWorkspaceSettingsPage = lazy(() => import('@/pages/app/settings/WorkspaceSettingsPage'));
const AppSecuritySettingsPage = lazy(() => import('@/pages/app/settings/SecuritySettingsPage'));
const AppNotificationSettingsPage = lazy(
  () => import('@/pages/app/settings/NotificationSettingsPage'),
);
const AppVoiceAISettingsPage = lazy(() => import('@/pages/app/settings/VoiceAISettingsPage'));
const AppApprovalPoliciesPage = lazy(() => import('@/pages/app/settings/ApprovalPoliciesPage'));
const AppDataGovernancePage = lazy(() => import('@/pages/app/settings/DataGovernancePage'));
const AppPreferencesPage = lazy(() => import('@/pages/app/settings/PreferencesPage'));
const AppProfilePage = lazy(() => import('@/pages/app/profile/ProfilePage'));
const AppProfileSecurityPage = lazy(() => import('@/pages/app/profile/ProfileSecurityPage'));
const AppSessionsPage = lazy(() => import('@/pages/app/profile/SessionsPage'));
const AppNotificationsPage = lazy(() => import('@/pages/app/NotificationsPage'));

const CompanyProfilePage = lazy(() => import('@/pages/onboarding/CompanyProfilePage'));
const FleetConfigurationPage = lazy(() => import('@/pages/onboarding/FleetConfigurationPage'));
const VoicePreferencesPage = lazy(() => import('@/pages/onboarding/VoicePreferencesPage'));
const TeamSetupPage = lazy(() => import('@/pages/onboarding/TeamSetupPage'));
const IntegrationSetupPage = lazy(() => import('@/pages/onboarding/IntegrationSetupPage'));
const ReviewPage = lazy(() => import('@/pages/onboarding/ReviewPage'));
const OnboardingSuccessPage = lazy(() => import('@/pages/onboarding/OnboardingSuccessPage'));

const SuperAdminLoginPage = lazy(() => import('@/pages/superadmin/SuperAdminLoginPage'));
const SuperAdminDashboardPage = lazy(() => import('@/pages/superadmin/SuperAdminDashboardPage'));
const SuperAdminOrganizationsPage = lazy(() => import('@/pages/superadmin/OrganizationsPage'));
const SuperAdminOrgDetailPage = lazy(() => import('@/pages/superadmin/OrganizationDetailPage'));
const SuperAdminUsersPage = lazy(() => import('@/pages/superadmin/PlatformUsersPage'));
const SuperAdminUserDetailPage = lazy(() => import('@/pages/superadmin/PlatformUserDetailPage'));
const SuperAdminSubscriptionsPage = lazy(
  () => import('@/pages/superadmin/PlatformSubscriptionsPage'),
);
const SuperAdminPlansPage = lazy(() => import('@/pages/superadmin/PlatformPlansPage'));
const SuperAdminBillingPage = lazy(() => import('@/pages/superadmin/PlatformBillingPage'));
const SuperAdminUsagePage = lazy(() => import('@/pages/superadmin/PlatformUsagePage'));
const SuperAdminVoiceAIPage = lazy(() => import('@/pages/superadmin/PlatformVoiceAIPage'));
const SuperAdminWorkflowsPage = lazy(() => import('@/pages/superadmin/PlatformWorkflowsPage'));
const SuperAdminIntegrationsPage = lazy(
  () => import('@/pages/superadmin/PlatformIntegrationsPage'),
);
const SuperAdminModelsPage = lazy(() => import('@/pages/superadmin/PlatformModelsPage'));
const SuperAdminSupportPage = lazy(() => import('@/pages/superadmin/PlatformSupportPage'));
const SuperAdminSupportDetailPage = lazy(
  () => import('@/pages/superadmin/PlatformSupportDetailPage'),
);
const SuperAdminHealthPage = lazy(() => import('@/pages/superadmin/PlatformHealthPage'));
const SuperAdminIncidentsPage = lazy(() => import('@/pages/superadmin/PlatformIncidentsPage'));
const SuperAdminFeatureFlagsPage = lazy(
  () => import('@/pages/superadmin/PlatformFeatureFlagsPage'),
);
const SuperAdminAnnouncementsPage = lazy(
  () => import('@/pages/superadmin/PlatformAnnouncementsPage'),
);
const SuperAdminAuditLogsPage = lazy(() => import('@/pages/superadmin/PlatformAuditLogsPage'));
const SuperAdminSecurityPage = lazy(() => import('@/pages/superadmin/PlatformSecurityPage'));
const SuperAdminSettingsPage = lazy(() => import('@/pages/superadmin/PlatformSettingsPage'));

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
            <Route path="voice-ai" element={<AppLiveVoiceLabPage />} />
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
            <Route path="incidents/create" element={<AppCreateIncidentPage />} />
            <Route path="incidents/escalations" element={<AppEscalationsPage />} />
            <Route path="incidents/playbooks" element={<AppIncidentPlaybooksPage />} />
            <Route path="incidents/analytics" element={<AppIncidentAnalyticsPage />} />
            <Route path="incidents/:incidentId" element={<AppIncidentDetailPage />} />
            <Route path="incidents/:incidentId/edit" element={<AppEditIncidentPage />} />
            <Route path="incidents/:incidentId/recovery" element={<AppIncidentRecoveryPage />} />
            <Route path="incidents/:incidentId/timeline" element={<AppIncidentTimelinePage />} />
            <Route path="workflows" element={<AppWorkflowsPage />} />
            <Route path="workflows/create" element={<AppCreateWorkflowPage />} />
            <Route path="workflows/templates" element={<AppWorkflowTemplatesPage />} />
            <Route path="workflows/executions" element={<AppWorkflowExecutionsPage />} />
            <Route path="workflows/executions/:executionId" element={<AppExecutionDetailPage />} />
            <Route path="workflows/analytics" element={<AppWorkflowAnalyticsPage />} />
            <Route path="workflows/:workflowId" element={<AppWorkflowDetailPage />} />
            <Route path="workflows/:workflowId/editor" element={<AppWorkflowEditorPage />} />
            <Route path="workflows/:workflowId/settings" element={<AppWorkflowSettingsPage />} />
            <Route path="workflows/:workflowId/versions" element={<AppWorkflowVersionsPage />} />
            <Route
              path="workflows/:workflowId/executions"
              element={<AppWorkflowExecutionsPage />}
            />
            <Route path="knowledge-base" element={<AppKnowledgeBasePage />} />
            <Route path="knowledge-base/create" element={<AppCreateKnowledgeBasePage />} />
            <Route path="knowledge-base/upload" element={<AppDocumentUploadPage />} />
            <Route path="knowledge-base/playground" element={<AppRetrievalPlaygroundPage />} />
            <Route path="knowledge-base/analytics" element={<AppKnowledgeAnalyticsPage />} />
            <Route
              path="knowledge-base/documents/:documentId"
              element={<AppDocumentDetailPage />}
            />
            <Route
              path="knowledge-base/documents/:documentId/chunks"
              element={<AppDocumentChunksPage />}
            />
            <Route
              path="knowledge-base/documents/:documentId/versions"
              element={<AppDocumentVersionsPage />}
            />
            <Route
              path="knowledge-base/:knowledgeBaseId"
              element={<AppKnowledgeBaseDetailPage />}
            />
            <Route
              path="knowledge-base/:knowledgeBaseId/documents"
              element={<AppKnowledgeDocumentsPage />}
            />
            <Route
              path="knowledge-base/:knowledgeBaseId/settings"
              element={<AppKnowledgeSettingsPage />}
            />
            <Route
              path="knowledge-base/:knowledgeBaseId/agents"
              element={<AppAgentKnowledgeMappingPage />}
            />
            <Route path="approvals" element={<AppApprovalsPage />} />
            <Route path="approvals/:approvalId" element={<AppApprovalDetailPage />} />
            <Route path="analytics" element={<AppAnalyticsPage />} />
            <Route path="analytics/shipments" element={<ExecAnalyticsShipmentsPage />} />
            <Route path="analytics/fleet" element={<ExecAnalyticsFleetPage />} />
            <Route path="analytics/voice-agents" element={<ExecAnalyticsVoicePage />} />
            <Route path="analytics/incidents" element={<ExecAnalyticsIncidentsPage />} />
            <Route path="analytics/warehouses" element={<ExecAnalyticsWarehousesPage />} />
            <Route path="analytics/workflows" element={<ExecAnalyticsWorkflowsPage />} />
            <Route path="analytics/knowledge" element={<ExecAnalyticsKnowledgePage />} />
            <Route path="analytics/integrations" element={<ExecAnalyticsIntegrationsPage />} />
            <Route path="analytics/costs" element={<ExecAnalyticsCostsPage />} />
            <Route path="analytics/reports" element={<AppReportsPage />} />
            <Route path="analytics/reports/:reportId" element={<AppReportDetailPage />} />

            <Route path="predictions" element={<AppPredictionsPage />} />
            <Route path="predictions/shipments" element={<AppShipmentRiskPage />} />
            <Route
              path="predictions/shipments/:shipmentId"
              element={<AppShipmentRiskDetailPage />}
            />
            <Route path="predictions/maintenance" element={<AppMaintenancePredictionPage />} />
            <Route path="predictions/warehouse-delays" element={<AppWarehousePredictionPage />} />
            <Route path="predictions/forecasts" element={<AppForecastsPage />} />
            <Route path="predictions/recommendations" element={<AppRecommendationsPage />} />
            <Route path="predictions/models" element={<AppModelRegistryPage />} />

            <Route path="integrations" element={<AppIntegrationsPage />} />
            <Route path="integrations/marketplace" element={<AppIntegrationMarketplacePage />} />
            <Route path="integrations/connected" element={<AppConnectedApplicationsPage />} />
            <Route path="integrations/custom" element={<AppCustomIntegrationPage />} />
            <Route path="integrations/api" element={<AppAPIPlaygroundPage />} />
            <Route path="integrations/webhooks" element={<AppWebhooksPage />} />
            <Route path="integrations/webhooks/:webhookId" element={<AppWebhookDetailPage />} />
            <Route path="integrations/mcp" element={<AppMCPServersPage />} />
            <Route path="integrations/mcp/create" element={<AppCreateMCPServerPage />} />
            <Route path="integrations/mcp/:serverId" element={<AppMCPServerDetailPage />} />
            <Route path="integrations/logs" element={<AppIntegrationLogsPage />} />
            <Route path="integrations/analytics" element={<AppIntegrationAnalyticsPage />} />
            <Route
              path="integrations/catalog/:connectorId"
              element={<AppIntegrationDetailPage />}
            />
            <Route
              path="integrations/connections/:connectionId"
              element={<AppConnectionDetailPage />}
            />
            <Route
              path="integrations/connections/:connectionId/settings"
              element={<AppConnectionDetailPage />}
            />
            <Route path="team" element={<AppTeamPage />} />
            <Route path="team/members" element={<AppMembersPage />} />
            <Route path="team/members/:memberId" element={<AppMemberDetailPage />} />
            <Route path="team/invitations" element={<AppInvitationsPage />} />
            <Route path="team/roles" element={<AppRolesPage />} />
            <Route path="team/roles/create" element={<AppCreateRolePage />} />
            <Route path="team/roles/:roleId" element={<AppRoleDetailPage />} />
            <Route path="team/permissions" element={<AppPermissionMatrixPage />} />
            <Route path="team/departments" element={<AppDepartmentsPage />} />
            <Route path="team/departments/:departmentId" element={<AppDepartmentDetailPage />} />
            <Route path="team/branches" element={<AppBranchesPage />} />
            <Route path="team/branches/:branchId" element={<AppBranchDetailPage />} />
            <Route path="billing" element={<AppBillingPage />} />
            <Route path="billing/subscription" element={<AppSubscriptionPage />} />
            <Route path="billing/plans" element={<AppBillingPlansPage />} />
            <Route path="billing/usage" element={<AppBillingUsagePage />} />
            <Route path="billing/usage/voice" element={<AppVoiceUsagePage />} />
            <Route path="billing/usage/ai" element={<AppAIUsagePage />} />
            <Route path="billing/usage/workflows" element={<AppWorkflowUsagePage />} />
            <Route path="billing/invoices" element={<AppBillingInvoicesPage />} />
            <Route path="billing/invoices/:invoiceId" element={<AppBillingInvoiceDetailPage />} />
            <Route path="billing/payment-methods" element={<AppPaymentMethodsPage />} />
            <Route path="billing/transactions" element={<AppBillingTransactionsPage />} />
            <Route path="billing/estimator" element={<AppBillingEstimatorPage />} />
            <Route path="billing/alerts" element={<AppBillingAlertsPage />} />
            <Route path="billing/settings" element={<AppBillingSettingsPage />} />
            <Route path="audit-logs" element={<AppAuditLogsPage />} />
            <Route path="audit-logs/security" element={<AppAuditSecurityPage />} />
            <Route path="audit-logs/voice-agents" element={<AppAuditVoiceAgentsPage />} />
            <Route path="audit-logs/workflows" element={<AppAuditWorkflowsPage />} />
            <Route path="audit-logs/integrations" element={<AppAuditIntegrationsPage />} />
            <Route path="audit-logs/approvals" element={<AppAuditApprovalsPage />} />
            <Route path="audit-logs/data-access" element={<AppAuditDataAccessPage />} />
            <Route path="audit-logs/governance" element={<AppAuditGovernancePage />} />
            <Route path="audit-logs/exports" element={<AppAuditExportsPage />} />
            <Route path="audit-logs/:eventId" element={<AppAuditEventDetailPage />} />
            <Route path="settings" element={<AppSettingsPage />} />
            <Route path="settings/organization" element={<AppOrganizationSettingsPage />} />
            <Route path="settings/workspace" element={<AppWorkspaceSettingsPage />} />
            <Route path="settings/security" element={<AppSecuritySettingsPage />} />
            <Route path="settings/notifications" element={<AppNotificationSettingsPage />} />
            <Route path="settings/voice-ai" element={<AppVoiceAISettingsPage />} />
            <Route path="settings/approval-policies" element={<AppApprovalPoliciesPage />} />
            <Route path="settings/data-governance" element={<AppDataGovernancePage />} />
            <Route path="settings/preferences" element={<AppPreferencesPage />} />
            <Route path="profile" element={<AppProfilePage />} />
            <Route path="profile/security" element={<AppProfileSecurityPage />} />
            <Route path="profile/sessions" element={<AppSessionsPage />} />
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

          <Route path="/superadmin/login" element={<SuperAdminLoginPage />} />
          <Route path="/superadmin" element={<SuperAdminLayout />}>
            <Route index element={<Navigate to="/superadmin/dashboard" replace />} />
            <Route path="dashboard" element={<SuperAdminDashboardPage />} />
            <Route path="organizations" element={<SuperAdminOrganizationsPage />} />
            <Route path="organizations/:organizationId" element={<SuperAdminOrgDetailPage />} />
            <Route path="users" element={<SuperAdminUsersPage />} />
            <Route path="users/:userId" element={<SuperAdminUserDetailPage />} />
            <Route path="subscriptions" element={<SuperAdminSubscriptionsPage />} />
            <Route path="plans" element={<SuperAdminPlansPage />} />
            <Route path="billing" element={<SuperAdminBillingPage />} />
            <Route path="usage" element={<SuperAdminUsagePage />} />
            <Route path="voice-ai" element={<SuperAdminVoiceAIPage />} />
            <Route path="workflows" element={<SuperAdminWorkflowsPage />} />
            <Route path="integrations" element={<SuperAdminIntegrationsPage />} />
            <Route path="models" element={<SuperAdminModelsPage />} />
            <Route path="support" element={<SuperAdminSupportPage />} />
            <Route path="support/:ticketId" element={<SuperAdminSupportDetailPage />} />
            <Route path="system-health" element={<SuperAdminHealthPage />} />
            <Route path="incidents" element={<SuperAdminIncidentsPage />} />
            <Route path="feature-flags" element={<SuperAdminFeatureFlagsPage />} />
            <Route path="announcements" element={<SuperAdminAnnouncementsPage />} />
            <Route path="audit-logs" element={<SuperAdminAuditLogsPage />} />
            <Route path="security" element={<SuperAdminSecurityPage />} />
            <Route path="settings" element={<SuperAdminSettingsPage />} />
            <Route path="*" element={<Navigate to="/superadmin/dashboard" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </MotionConfig>
  );
}
