import { useState } from 'react';
import { ArrowLeft, PlusCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { VOICE_AGENT_TEMPLATES } from '@/data/agentTemplates.mock';
import type { AgentTemplate } from '@/types/voiceAgent.types';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { AgentTemplateCard } from '@/components/voice-agents/templates/AgentTemplateCard';
import { cn } from '@/lib/utils';

export default function AgentTemplatesPage(): JSX.Element {
  const navigate = useNavigate();
  const [previewTemplate, setPreviewTemplate] = useState<AgentTemplate | null>(null);

  const handleUseTemplate = (tpl: AgentTemplate): void => {
    navigate(`/app/voice-agents/create?template=${encodeURIComponent(tpl.id)}`);
  };

  return (
    <PageContainer className="max-w-[1340px]">
      <PageHeader
        eyebrow="Voice Agent Studio"
        title="Voice Agent Template Library"
        description="Start from logistics-specific agent blueprints with pre-configured multilingual greetings, business tools, and non-bypassable human approval safeguards. Original templates stay immutable."
        badgeLabel="9 Templates"
        badgeTone="powder"
        actions={
          <Link
            to="/app/voice-agents"
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Studio
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {VOICE_AGENT_TEMPLATES.map((template) => (
          <AgentTemplateCard
            key={template.id}
            template={template}
            onPreview={setPreviewTemplate}
            onUseTemplate={handleUseTemplate}
          />
        ))}
      </div>

      <Dialog
        open={Boolean(previewTemplate)}
        onOpenChange={(open) => (!open ? setPreviewTemplate(null) : undefined)}
      >
        <DialogContent className="max-h-[85vh] max-w-[600px] overflow-y-auto">
          {previewTemplate ? (
            <>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <StatusBadge tone="powder">{previewTemplate.category}</StatusBadge>
                <StatusBadge tone="coral">Immutable Template</StatusBadge>
              </div>
              <DialogTitle>{previewTemplate.name}</DialogTitle>
              <DialogDescription>{previewTemplate.businessPurpose}</DialogDescription>

              <div className="mt-4 space-y-4 text-xs">
                <div className="rounded-xl border border-navy/10 bg-frost/70 p-3.5">
                  <strong className="block text-navy">Example Simulated Conversation</strong>
                  <div className="mt-2 space-y-1.5">
                    {previewTemplate.exampleConversation.map((turn, idx) => (
                      <p key={idx} className="text-navy-muted">
                        <strong className="text-navy">{turn.speaker}: </strong>
                        {turn.line}
                      </p>
                    ))}
                  </div>
                </div>

                <div>
                  <strong className="block text-navy">Recommended Instructions</strong>
                  <p className="mt-1 rounded-xl border border-navy/10 bg-frost p-3 font-mono text-[11px] leading-relaxed text-navy">
                    {previewTemplate.recommendedConfig.instructions.systemInstructions}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-navy/10 bg-frost/70 p-3">
                    <strong className="block text-navy">Pre-enabled Business Tools</strong>
                    <ul className="mt-1.5 list-disc space-y-0.5 pl-4 font-mono text-[11px] text-navy-muted">
                      {previewTemplate.recommendedConfig.enabledToolIds.map((id) => (
                        <li key={id}>{id}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-xl border border-navy/10 bg-frost/70 p-3">
                    <strong className="block text-navy">Mandatory Approval Safeguards</strong>
                    <p className="mt-1 text-navy-muted">
                      {previewTemplate.recommendedConfig.safety.approvalRules.length} mandatory
                      human approval rules enforced.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewTemplate(null)}
                  className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleUseTemplate(previewTemplate);
                    setPreviewTemplate(null);
                  }}
                  className="btn-primary gap-1.5 text-xs"
                >
                  <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Create Agent from Template
                </button>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
