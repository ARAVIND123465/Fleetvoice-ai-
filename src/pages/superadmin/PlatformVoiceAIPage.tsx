import { Bot } from 'lucide-react';
import { useSuperAdminStore } from '@/stores/superAdmin.store';
import { PageHeader } from '@/components/shared/PageHeader';
import { PlatformGuard } from '@/components/superadmin/PlatformGuard';

export default function PlatformVoiceAIPage(): JSX.Element {
  const organizations = useSuperAdminStore((s) => s.organizations);
  const totalAgents = organizations.reduce((s, o) => s + o.activeAgents, 0);
  const totalCalls = organizations.reduce((s, o) => s + o.monthlyCallVolume, 0);

  return (
    <PlatformGuard permission="platform.voice_ai.view" areaName="Voice AI Infrastructure Ops">
      <div className="space-y-6 text-xs">
        <PageHeader
          eyebrow="Voice Runtime Telemetry"
          title="Voice AI Infrastructure Operations"
          description="Monitor simulated multilingual call capacity, ASR/TTS acoustic latencies, and aggregate published agents across tenants without accessing audio recordings."
          badgeLabel="Simulated · Zero Recordings"
          badgeTone="powder"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="fv-card p-5">
            <span className="text-[10px] font-bold uppercase text-navy-muted">
              Active Published Agents (Sim)
            </span>
            <strong className="mt-1 flex items-center gap-2 font-display text-2xl text-navy">
              <Bot className="h-5 w-5 text-coral-deep" aria-hidden="true" />
              {totalAgents}
            </strong>
          </div>
          <div className="fv-card p-5">
            <span className="text-[10px] font-bold uppercase text-navy-muted">
              Monthly Voice Sessions (Sim)
            </span>
            <strong className="mt-1 block font-display text-2xl text-navy">
              {totalCalls.toLocaleString()}
            </strong>
          </div>
          <div className="fv-card p-5">
            <span className="text-[10px] font-bold uppercase text-navy-muted">
              Supported Platform Languages
            </span>
            <strong className="mt-1 block font-display text-lg text-navy">
              English · Tamil · Hindi · Kannada
            </strong>
          </div>
        </div>
      </div>
    </PlatformGuard>
  );
}
