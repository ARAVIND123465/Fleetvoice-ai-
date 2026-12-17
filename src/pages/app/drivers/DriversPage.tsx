import { PageContainer } from '@/components/shared/PageContainer';
import { DriverOverview } from '@/components/drivers/overview/DriverOverview';

export default function DriversPage(): JSX.Element {
  return (
    <PageContainer className="max-w-[1360px]">
      <DriverOverview />
    </PageContainer>
  );
}
