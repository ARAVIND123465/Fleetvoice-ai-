import { PageContainer } from '@/components/shared/PageContainer';
import { FleetOverview } from '@/components/fleet/overview/FleetOverview';

export default function FleetPage(): JSX.Element {
  return (
    <PageContainer className="max-w-[1360px]">
      <FleetOverview />
    </PageContainer>
  );
}
