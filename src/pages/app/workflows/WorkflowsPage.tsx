import { PageContainer } from '@/components/shared/PageContainer';
import { WorkflowDashboard } from '@/components/workflows/dashboard/WorkflowDashboard';

export default function WorkflowsPage(): JSX.Element {
  return (
    <PageContainer className="max-w-[1360px]">
      <WorkflowDashboard />
    </PageContainer>
  );
}
