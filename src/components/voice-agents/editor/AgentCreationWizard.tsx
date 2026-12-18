import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Save } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { VOICE_AGENT_TEMPLATES } from '@/data/agentTemplates.mock';
import { agentIdentitySchema } from '@/schemas/voiceAgent.schema';
import { cloneAgentConfig, mockVoiceAgentService } from '@/services/mockVoiceAgent.service';
import { useOrganizationStore } from '@/stores/organization.store';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { AgentConfiguration, AgentTemplate } from '@/types/voiceAgent.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { InstructionsEditor } from '@/components/voice-agents/configuration/InstructionsEditor';
import { KnowledgeSourceSelector } from '@/components/voice-agents/configuration/KnowledgeSourceSelector';
import { LanguageSelector } from '@/components/voice-agents/configuration/LanguageSelector';
import { SafetyConfigurationPanel } from '@/components/voice-agents/configuration/SafetyConfigurationPanel';
import { BusinessToolRegistry } from '@/components/voice-agents/tools/BusinessToolRegistry';
import { cn } from '@/lib/utils';

const WIZARD_STEPS = [
  'Agent identity',
  'Voice and language',
  'Agent instructions',
  'Business tools',
  'Knowledge base',
  'Safety and escalation',
  'Review and test',
] as const;

interface AgentCreationWizardProps {
  initialTemplateId?: string;
}

export function AgentCreationWizard({ initialTemplateId }: AgentCreationWizardProps): JSX.Element {
  const navigate = useNavigate();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const createAgent = useVoiceAgentsStore((s) => s.createAgent);
  const orgDefaults = useOrganizationStore(
    (s) => s.orgSettings.find((o) => o.workspaceId === activeWorkspace.id)?.voiceAIDefaults,
  );

  const defaultTemplate: AgentTemplate =
    VOICE_AGENT_TEMPLATES.find((t) => t.id === initialTemplateId) ??
    VOICE_AGENT_TEMPLATES.find((t) => t.id === 'tpl-custom') ??
    VOICE_AGENT_TEMPLATES[0];

  const [step, setStep] = useState<number>(0);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(defaultTemplate.id);
  const [name, setName] = useState<string>(
    initialTemplateId ? `${defaultTemplate.name} (Custom)` : '',
  );
  const [description, setDescription] = useState<string>(
    initialTemplateId ? defaultTemplate.description : '',
  );
  const [config, setConfig] = useState<AgentConfiguration>(() => {
    const base = cloneAgentConfig(defaultTemplate.recommendedConfig);
    if (orgDefaults && (!initialTemplateId || initialTemplateId === 'tpl-custom')) {
      base.voice = {
        ...base.voice,
        defaultLanguage: orgDefaults.defaultLanguage,
        supportedLanguages: [...orgDefaults.enabledLanguages],
      };
    }
    return base;
  });
  const [stepError, setStepError] = useState<string | null>(null);
  const [hasUnsaved, setHasUnsaved] = useState<boolean>(false);

  const activeTemplate =
    VOICE_AGENT_TEMPLATES.find((t) => t.id === selectedTemplateId) ?? defaultTemplate;

  const handleTemplateSwitch = (templateId: string): void => {
    const nextTpl = VOICE_AGENT_TEMPLATES.find((t) => t.id === templateId) ?? defaultTemplate;
    setSelectedTemplateId(nextTpl.id);
    setConfig(cloneAgentConfig(nextTpl.recommendedConfig));
    if (!name.trim()) {
      setName(`${nextTpl.name} Draft`);
    }
    if (!description.trim()) {
      setDescription(nextTpl.description);
    }
    setHasUnsaved(true);
  };

  const validateCurrentStep = (): boolean => {
    setStepError(null);
    if (step === 0) {
      const res = agentIdentitySchema.safeParse({
        name,
        description,
        category: activeTemplate.category,
      });
      if (!res.success) {
        setStepError(res.error.issues[0]?.message ?? 'Complete required identity fields.');
        return false;
      }
    }
    if (step === 1 && config.voice.supportedLanguages.length === 0) {
      setStepError('Select at least one supported language.');
      return false;
    }
    if (step === 2 && config.instructions.systemInstructions.trim().length < 30) {
      setStepError('System instructions must be at least 30 characters.');
      return false;
    }
    return true;
  };

  const handleNext = (): void => {
    if (!validateCurrentStep()) return;
    setStep((s) => Math.min(WIZARD_STEPS.length - 1, s + 1));
  };

  const handleBack = (): void => {
    setStepError(null);
    setStep((s) => Math.max(0, s - 1));
  };

  const persistNewAgent = (targetRouteSuffix: '' | '/test'): void => {
    const identityCheck = agentIdentitySchema.safeParse({
      name,
      description,
      category: activeTemplate.category,
    });
    if (!identityCheck.success) {
      setStep(0);
      setStepError(identityCheck.error.issues[0]?.message ?? 'Enter a valid agent name.');
      return;
    }

    const created = mockVoiceAgentService.instantiateFromTemplate({
      template: activeTemplate,
      workspaceId: activeWorkspace.id,
      name,
      description,
      customConfig: config,
    });
    createAgent(created);
    navigate(`/app/voice-agents/${created.id}${targetRouteSuffix}`);
  };

  return (
    <div className="space-y-5">
      {/* Progress Indicator */}
      <div className="fv-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-navy">
            Step {step + 1} of {WIZARD_STEPS.length}: {WIZARD_STEPS[step]}
            {orgDefaults ? (
              <span className="ml-2 font-normal text-navy-muted">
                · Seeded from Org Defaults ({orgDefaults.defaultLanguage})
              </span>
            ) : null}
          </span>
          <div className="flex items-center gap-2">
            {hasUnsaved ? <StatusBadge tone="coral">Unsaved Wizard Draft</StatusBadge> : null}
            <span className="font-mono text-xs font-semibold text-navy-muted">
              {Math.round(((step + 1) / WIZARD_STEPS.length) * 100)}%
            </span>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-7 gap-1.5" role="list" aria-label="Wizard steps">
          {WIZARD_STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                if (idx <= step || validateCurrentStep()) {
                  setStep(idx);
                }
              }}
              className={cn(
                'rounded-lg px-2 py-1.5 text-left text-[10px] font-bold transition-colors',
                idx === step
                  ? 'bg-navy text-frost'
                  : idx < step
                    ? 'bg-powder-soft text-navy'
                    : 'bg-frost text-navy-muted',
              )}
            >
              <span className="block">{idx + 1}.</span>
              <span className="hidden truncate sm:block">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Step Card */}
      <div className="fv-card space-y-5 p-6">
        {stepError ? (
          <div
            role="alert"
            className="rounded-xl border border-coral-deep/30 bg-coral-soft/70 p-3 text-xs font-semibold text-coral-ink"
          >
            {stepError}
          </div>
        ) : null}

        {step === 0 ? (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="wiz-template"
                className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
              >
                Starting Template (Immutable Blueprint)
              </label>
              <select
                id="wiz-template"
                value={selectedTemplateId}
                onChange={(e) => handleTemplateSwitch(e.target.value)}
                className="mt-1.5 min-h-[40px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
              >
                {VOICE_AGENT_TEMPLATES.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.name} ({tpl.category})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="wiz-agent-name"
                className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
              >
                Agent Name *
              </label>
              <input
                id="wiz-agent-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setHasUnsaved(true);
                }}
                placeholder="e.g., NH-44 Night Breakdown Coordinator"
                className="mt-1.5 min-h-[40px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs text-navy"
              />
            </div>

            <div>
              <label
                htmlFor="wiz-agent-desc"
                className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
              >
                Operational Description *
              </label>
              <textarea
                id="wiz-agent-desc"
                rows={3}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setHasUnsaved(true);
                }}
                placeholder="Describe which logistics calls, drivers, or incidents this agent handles…"
                className="mt-1.5 w-full rounded-xl border border-navy/15 bg-frost p-3 text-xs text-navy"
              />
            </div>
          </div>
        ) : null}

        {step === 1 ? (
          <LanguageSelector
            voice={config.voice}
            onChange={(patch) => {
              setConfig((prev) => ({ ...prev, voice: { ...prev.voice, ...patch } }));
              setHasUnsaved(true);
            }}
          />
        ) : null}

        {step === 2 ? (
          <InstructionsEditor
            instructions={config.instructions}
            hasUnsavedDraft={hasUnsaved}
            onResetToTemplate={() =>
              setConfig((prev) => ({
                ...prev,
                instructions: { ...activeTemplate.recommendedConfig.instructions },
              }))
            }
            onChange={(patch) => {
              setConfig((prev) => ({
                ...prev,
                instructions: { ...prev.instructions, ...patch },
              }));
              setHasUnsaved(true);
            }}
          />
        ) : null}

        {step === 3 ? (
          <BusinessToolRegistry
            enabledToolIds={config.enabledToolIds}
            onToggleTool={(toolId) => {
              setConfig((prev) => ({
                ...prev,
                enabledToolIds: prev.enabledToolIds.includes(toolId)
                  ? prev.enabledToolIds.filter((id) => id !== toolId)
                  : [...prev.enabledToolIds, toolId],
              }));
              setHasUnsaved(true);
            }}
          />
        ) : null}

        {step === 4 ? (
          <KnowledgeSourceSelector
            selectedIds={config.knowledgeSourceIds}
            onToggleSource={(docId) => {
              setConfig((prev) => ({
                ...prev,
                knowledgeSourceIds: prev.knowledgeSourceIds.includes(docId)
                  ? prev.knowledgeSourceIds.filter((id) => id !== docId)
                  : [...prev.knowledgeSourceIds, docId],
              }));
              setHasUnsaved(true);
            }}
          />
        ) : null}

        {step === 5 ? (
          <SafetyConfigurationPanel
            safety={config.safety}
            onChange={(patch) => {
              setConfig((prev) => ({ ...prev, safety: { ...prev.safety, ...patch } }));
              setHasUnsaved(true);
            }}
          />
        ) : null}

        {step === 6 ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-success">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold text-navy">
                Review Draft Configuration
              </h2>
            </div>

            <dl className="grid grid-cols-1 gap-3 rounded-2xl border border-navy/10 bg-frost/75 p-4 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-navy-muted">Agent Name &amp; Category</dt>
                <dd className="font-bold text-navy">
                  {name} · {activeTemplate.category}
                </dd>
              </div>
              <div>
                <dt className="text-navy-muted">Languages</dt>
                <dd className="font-bold text-navy">
                  Default: {config.voice.defaultLanguage} (
                  {config.voice.supportedLanguages.join(', ')})
                </dd>
              </div>
              <div>
                <dt className="text-navy-muted">Enabled Business Tools</dt>
                <dd className="font-bold text-navy">{config.enabledToolIds.length} tools</dd>
              </div>
              <div>
                <dt className="text-navy-muted">Knowledge Sources &amp; Safety</dt>
                <dd className="font-bold text-navy">
                  {config.knowledgeSourceIds.length} docs · Mandatory human approvals enforced
                </dd>
              </div>
            </dl>
          </div>
        ) : null}

        {/* Footer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-navy/10 pt-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={step === 0}
              onClick={handleBack}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-frost px-3.5 text-xs font-bold text-navy disabled:opacity-45"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back
            </button>

            <button
              type="button"
              onClick={() => persistNewAgent('')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-bold text-navy hover:bg-powder-soft"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              Save Draft
            </button>
          </div>

          {step < WIZARD_STEPS.length - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className="btn-primary min-h-[38px] gap-1.5 px-4 py-2 text-xs"
            >
              Continue
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => persistNewAgent('')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-frost px-4 text-xs font-bold text-navy hover:bg-powder-soft"
              >
                Create &amp; Open Editor
              </button>
              <button
                type="button"
                onClick={() => persistNewAgent('/test')}
                className="btn-primary min-h-[38px] gap-1.5 px-4 py-2 text-xs"
              >
                Create &amp; Open Test Playground
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
