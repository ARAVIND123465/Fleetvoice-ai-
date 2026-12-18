import { PageContainer } from '@/components/shared/PageContainer';
import { BillingDashboard } from '@/components/billing/dashboard/BillingDashboard';

export default function BillingPage(): JSX.Element {
  return (
    <PageContainer className="max-w-[1440px]">
      <BillingDashboard />
    </PageContainer>
  );
}
