import { PageContainer } from '@/components/shared/PageContainer';
import { ShipmentOverview } from '@/components/shipments/management/ShipmentOverview';

export default function ShipmentsPage(): JSX.Element {
  return (
    <PageContainer className="max-w-[1360px]">
      <ShipmentOverview />
    </PageContainer>
  );
}
