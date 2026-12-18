import { PageContainer } from '@/components/shared/PageContainer';
import { IncidentCommandCenter } from '@/components/incidents/overview/IncidentCommandCenter';

export default function IncidentsPage(): JSX.Element {
  return (
    <PageContainer className="max-w-[1360px]">
      <IncidentCommandCenter />
    </PageContainer>
  );
}
