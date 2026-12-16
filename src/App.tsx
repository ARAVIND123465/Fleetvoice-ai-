import { lazy } from 'react';
import { MotionConfig } from 'framer-motion';
import { Route, Routes } from 'react-router-dom';
import { PublicLayout } from '@/layouts/PublicLayout';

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
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

export default function App(): JSX.Element {
  return (
    <MotionConfig reducedMotion="user">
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
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </MotionConfig>
  );
}
