import { PageContainer } from '@/components/shared/PageContainer';
import { TrackingDashboard } from '@/components/tracking/map/TrackingDashboard';

export default function LiveTrackingPage(): JSX.Element {
  return (
    <PageContainer className="max-w-[1360px]">
      <TrackingDashboard />
    </PageContainer>
  );
}
