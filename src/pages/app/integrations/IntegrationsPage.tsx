import { PageContainer } from '@/components/shared/PageContainer';
import { IntegrationDashboard } from '@/components/integrations/dashboard/IntegrationDashboard';

export default function IntegrationsPage(): JSX.Element {
  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <IntegrationDashboard />
    </PageContainer>
  );
}
