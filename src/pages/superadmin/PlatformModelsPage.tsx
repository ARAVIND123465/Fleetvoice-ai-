import { PageHeader } from '@/components/shared/PageHeader';
import { AIUsageModelPanel } from '@/components/superadmin/AIUsageModelPanel';
import { PlatformGuard } from '@/components/superadmin/PlatformGuard';

export default function PlatformModelsPage(): JSX.Element {
  return (
    <PlatformGuard permission="platform.models.view" areaName="AI Model Configurations">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Model Routing Registry"
          title="AI & Voice Model Management"
          description="Configure simulated STT, LLM reasoning, neural TTS, and RAG embedding profiles with estimated direct cost benchmarks."
          badgeLabel="Simulated Model Catalog"
          badgeTone="powder"
        />
        <AIUsageModelPanel />
      </div>
    </PlatformGuard>
  );
}
