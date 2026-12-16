import { useMemo, useState } from 'react';
import { ArrowLeft, Eye, Pause, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useConversationsStore } from '@/stores/conversations.store';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { CallCampaign } from '@/types/campaign.types';
import { CampaignConfigurationForm } from '@/components/conversations/campaigns/CampaignConfigurationForm';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

export default function CallCampaignsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allCampaigns = useConversationsStore((s) => s.campaigns);
  const createCampaign = useConversationsStore((s) => s.createCampaign);
  const updateCampaign = useConversationsStore((s) => s.updateCampaign);
  const toggleCampaignStatus = useConversationsStore((s) => s.toggleCampaignStatus);
  const allAgents = useVoiceAgentsStore((s) => s.agents);

  const workspaceCampaigns = useMemo(
    () => allCampaigns.filter((c) => c.workspaceId === activeWorkspace.id),
    [allCampaigns, activeWorkspace.id],
  );
  const workspaceAgents = useMemo(
    () => allAgents.filter((a) => a.workspaceId === activeWorkspace.id),
    [allAgents, activeWorkspace.id],
  );

  const [editingCampaign, setEditingCampaign] = useState<CallCampaign | null>(null);
  const [previewCampaign, setPreviewCampaign] = useState<CallCampaign | null>(null);

  return (
    <PageContainer className="max-w-[1340px]">
      <PageHeader
        eyebrow={`Outbound Automation Preview · ${activeWorkspace.workspaceName}`}
        title="Outbound Call Campaigns"
        description="Configure simulated outbound check-in, ETA, warehouse, and POD campaign previews. No actual scheduling or bulk calling is executed."
        badgeLabel="Simulated Preview"
        badgeTone="coral"
        actions={
          <Link
            to="/app/conversations"
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Conversation History
          </Link>
        }
      />

      <CampaignConfigurationForm
        workspaceId={activeWorkspace.id}
        agents={workspaceAgents}
        initialCampaign={editingCampaign}
        onCancel={editingCampaign ? () => setEditingCampaign(null) : undefined}
        onSave={(cmp) => {
          if (editingCampaign) {
            updateCampaign(cmp);
            setEditingCampaign(null);
          } else {
            createCampaign(cmp);
          }
        }}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {workspaceCampaigns.map((cmp) => (
          <article key={cmp.id} className="fv-card flex flex-col justify-between gap-3 p-5 text-xs">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusBadge tone="powder">{cmp.campaignType}</StatusBadge>
                <StatusBadge
                  tone={
                    cmp.status === 'Active' ? 'success' : cmp.status === 'Paused' ? 'coral' : 'navy'
                  }
                >
                  {cmp.status}
                </StatusBadge>
              </div>
              <h3 className="mt-2.5 font-display text-lg font-semibold text-navy">{cmp.name}</h3>
              <p className="mt-1 text-navy-muted">
                Agent: <strong className="text-navy">{cmp.assignedAgentName}</strong> · Language:{' '}
                <strong className="text-navy">{cmp.preferredLanguage}</strong>
              </p>
              <dl className="mt-3 space-y-1 rounded-xl border border-navy/10 bg-frost/70 p-3 text-[11px]">
                <div className="flex justify-between gap-2">
                  <dt className="text-navy-muted">Target Group</dt>
                  <dd className="font-semibold text-navy">{cmp.targetDriverGroup}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-navy-muted">Schedule</dt>
                  <dd className="font-semibold text-navy">{cmp.scheduleLabel}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-navy-muted">Operating Hours</dt>
                  <dd className="font-semibold text-navy">{cmp.operatingHours}</dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 pt-3">
              <span className="text-[11px] text-navy-muted">{cmp.lastUpdated}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewCampaign(cmp)}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-navy/15 bg-frost px-2.5 font-semibold text-navy hover:bg-powder-soft"
                >
                  <Eye className="h-3 w-3" aria-hidden="true" />
                  Preview
                </button>
                <button
                  type="button"
                  onClick={() => setEditingCampaign(cmp)}
                  className="min-h-[32px] rounded-lg border border-navy/15 bg-surface px-2.5 font-semibold text-navy hover:bg-frost"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => toggleCampaignStatus(cmp.id)}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-navy px-2.5 font-semibold text-frost hover:bg-navy-mid"
                >
                  {cmp.status === 'Active' ? (
                    <>
                      <Pause className="h-3 w-3" aria-hidden="true" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3" aria-hidden="true" /> Activate (Sim)
                    </>
                  )}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      <Dialog
        open={Boolean(previewCampaign)}
        onOpenChange={(open) => (!open ? setPreviewCampaign(null) : undefined)}
      >
        <DialogContent className="max-w-[500px]">
          {previewCampaign ? (
            <>
              <div className="mb-2">
                <StatusBadge tone="coral">Simulated Outbound Campaign</StatusBadge>
              </div>
              <DialogTitle>{previewCampaign.name}</DialogTitle>
              <DialogDescription>
                Frontend configuration summary. No telephony dialing is performed.
              </DialogDescription>
              <dl className="mt-4 space-y-2 rounded-2xl border border-navy/10 bg-frost/70 p-4 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-navy-muted">Assigned Agent</dt>
                  <dd className="font-bold text-navy">{previewCampaign.assignedAgentName}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-navy-muted">Retry Policy</dt>
                  <dd className="font-semibold text-navy">{previewCampaign.retryPreferences}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-navy-muted">Time Zone</dt>
                  <dd className="font-semibold text-navy">{previewCampaign.timeZone}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-navy-muted">Consent Notice</dt>
                  <dd className="font-semibold text-navy">{previewCampaign.consentRequirement}</dd>
                </div>
              </dl>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
