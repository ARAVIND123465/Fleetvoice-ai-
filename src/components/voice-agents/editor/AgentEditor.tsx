import { Suspense, lazy, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Play, Rocket, Save } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAgentEditor } from '@/hooks';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { AgentCategory, VoiceAgent } from '@/types/voiceAgent.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { CallSettingsPanel } from '@/components/voice-agents/configuration/CallSettingsPanel';
import { InstructionsEditor } from '@/components/voice-agents/configuration/InstructionsEditor';
import { KnowledgeSourceSelector } from '@/components/voice-agents/configuration/KnowledgeSourceSelector';
import { LanguageSelector } from '@/components/voice-agents/configuration/LanguageSelector';
import { ModelConfigurationPanel } from '@/components/voice-agents/configuration/ModelConfigurationPanel';
import { SafetyConfigurationPanel } from '@/components/voice-agents/configuration/SafetyConfigurationPanel';
import { VoiceProfileSelector } from '@/components/voice-agents/configuration/VoiceProfileSelector';
import { AgentStatusBadge } from '@/components/voice-agents/management/AgentStatusBadge';
import { TestingPlayground } from '@/components/voice-agents/playground/TestingPlayground';
import { BusinessToolRegistry } from '@/components/voice-agents/tools/BusinessToolRegistry';
import { PublishConfirmationDialog } from '@/components/voice-agents/versions/PublishConfirmationDialog';
import { VersionHistory } from '@/components/voice-agents/versions/VersionHistory';
import { AgentConfigurationTabs, type AgentEditorTabId } from './AgentConfigurationTabs';

const AgentAnalyticsPanel = lazy(() =>
  import('@/components/voice-agents/analytics/AgentAnalyticsPanel').then((mod) => ({
    default: mod.AgentAnalyticsPanel,
  })),
);

const CATEGORY_OPTIONS: ReadonlyArray<AgentCategory> = [
  'Driver Check-in',
  'Breakdown Assistance',
  'Shipment Tracking',
  'Warehouse Coordination',
  'Customer Support',
  'Delivery Confirmation',
  'Freight Booking',
  'Incident Escalation',
  'Custom',
];

interface AgentEditorProps {
  agent: VoiceAgent;
  initialTab?: AgentEditorTabId;
}

export function AgentEditor({ agent, initialTab = 'general' }: AgentEditorProps): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const storedAgents = useVoiceAgentsStore((s) => s.agents);
  const allAgents = useMemo(
    () => storedAgents.filter((a) => a.workspaceId === activeWorkspace.id),
    [storedAgents, activeWorkspace.id],
  );

  const [activeTab, setActiveTab] = useState<AgentEditorTabId>(initialTab);
  const [publishOpen, setPublishOpen] = useState(false);

  const {
    name,
    description,
    category,
    config,
    isDirty,
    validationErrors,
    saveNotice,
    updateConfig,
    handleMetaChange,
    resetInstructionsToTemplate,
    validateDraft,
    handleSaveDraft,
    handlePublish,
  } = useAgentEditor(agent);

  const openPublishDialog = (): void => {
    validateDraft();
    setPublishOpen(true);
  };

  return (
    <div className="space-y-5">
      {/* Sticky Top Action Bar */}
      <div className="fv-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <AgentStatusBadge status={agent.status} />
          <span className="font-mono text-xs font-bold text-navy">{agent.draftVersionNumber}</span>
          {isDirty || agent.hasUnsavedDraft ? (
            <StatusBadge tone="coral">Unsaved Changes</StatusBadge>
          ) : null}
          {saveNotice ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-success">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {saveNotice}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSaveDraft}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-frost px-3.5 text-xs font-bold text-navy hover:bg-powder-soft"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save Draft
          </button>

          <Link
            to={`/app/voice-agents/${agent.id}/test`}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-bold text-navy hover:bg-powder-soft"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            Test Agent
          </Link>

          <button
            type="button"
            onClick={openPublishDialog}
            className="btn-primary min-h-[38px] gap-1.5 px-4 py-2 text-xs"
          >
            <Rocket className="h-3.5 w-3.5" aria-hidden="true" />
            Publish (Sim)
          </button>
        </div>
      </div>

      {validationErrors.length > 0 ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-coral-deep/30 bg-coral-soft/65 p-4 text-xs text-coral-ink"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <strong className="block font-bold">Configuration Validation Issues</strong>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              {validationErrors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      {/* Split Workspace: Configuration Editor Left + Testing / Live Summary Right */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.35fr_1fr] xl:items-start">
        <div className="fv-card space-y-5 p-5">
          <AgentConfigurationTabs activeTab={activeTab} onSelectTab={setActiveTab} />

          <div className="min-h-[340px]">
            {activeTab === 'general' ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="ed-agent-name"
                      className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
                    >
                      Agent Name
                    </label>
                    <input
                      id="ed-agent-name"
                      type="text"
                      value={name}
                      onChange={(e) => handleMetaChange({ name: e.target.value })}
                      className="mt-1.5 min-h-[40px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="ed-agent-category"
                      className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
                    >
                      Agent Category
                    </label>
                    <select
                      id="ed-agent-category"
                      value={category}
                      onChange={(e) =>
                        handleMetaChange({ category: e.target.value as AgentCategory })
                      }
                      className="mt-1.5 min-h-[40px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
                    >
                      {CATEGORY_OPTIONS.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="ed-agent-desc"
                    className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
                  >
                    Agent Description
                  </label>
                  <textarea
                    id="ed-agent-desc"
                    rows={3}
                    value={description}
                    onChange={(e) => handleMetaChange({ description: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-navy/15 bg-frost p-3 text-xs text-navy"
                  />
                </div>

                <dl className="grid grid-cols-1 gap-3 rounded-2xl border border-navy/10 bg-frost/70 p-4 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="text-navy-muted">Assigned Workspace</dt>
                    <dd className="mt-0.5 font-bold text-navy">{activeWorkspace.workspaceName}</dd>
                  </div>
                  <div>
                    <dt className="text-navy-muted">Published Snapshot</dt>
                    <dd className="mt-0.5 font-mono font-bold text-navy">
                      {agent.publishedVersionNumber ?? 'Not published'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-navy-muted">Enabled Languages &amp; Tools</dt>
                    <dd className="mt-0.5 font-bold text-navy">
                      {config.voice.supportedLanguages.length} languages ·{' '}
                      {config.enabledToolIds.length} tools
                    </dd>
                  </div>
                </dl>
              </div>
            ) : null}

            {activeTab === 'voice' ? (
              <div className="space-y-6">
                <LanguageSelector
                  voice={config.voice}
                  onChange={(patch) =>
                    updateConfig((prev) => ({
                      ...prev,
                      voice: { ...prev.voice, ...patch },
                    }))
                  }
                />
                <VoiceProfileSelector
                  voice={config.voice}
                  onChange={(patch) =>
                    updateConfig((prev) => ({
                      ...prev,
                      voice: { ...prev.voice, ...patch },
                    }))
                  }
                />
              </div>
            ) : null}

            {activeTab === 'instructions' ? (
              <InstructionsEditor
                instructions={config.instructions}
                hasUnsavedDraft={isDirty}
                onResetToTemplate={resetInstructionsToTemplate}
                onChange={(patch) =>
                  updateConfig((prev) => ({
                    ...prev,
                    instructions: { ...prev.instructions, ...patch },
                  }))
                }
              />
            ) : null}

            {activeTab === 'model' ? (
              <ModelConfigurationPanel
                model={config.model}
                onChange={(patch) =>
                  updateConfig((prev) => ({
                    ...prev,
                    model: { ...prev.model, ...patch },
                  }))
                }
              />
            ) : null}

            {activeTab === 'tools' ? (
              <BusinessToolRegistry
                enabledToolIds={config.enabledToolIds}
                onToggleTool={(toolId) =>
                  updateConfig((prev) => {
                    const exists = prev.enabledToolIds.includes(toolId);
                    return {
                      ...prev,
                      enabledToolIds: exists
                        ? prev.enabledToolIds.filter((id) => id !== toolId)
                        : [...prev.enabledToolIds, toolId],
                    };
                  })
                }
              />
            ) : null}

            {activeTab === 'knowledge' ? (
              <KnowledgeSourceSelector
                selectedIds={config.knowledgeSourceIds}
                onToggleSource={(docId) =>
                  updateConfig((prev) => {
                    const exists = prev.knowledgeSourceIds.includes(docId);
                    return {
                      ...prev,
                      knowledgeSourceIds: exists
                        ? prev.knowledgeSourceIds.filter((id) => id !== docId)
                        : [...prev.knowledgeSourceIds, docId],
                    };
                  })
                }
              />
            ) : null}

            {activeTab === 'call-settings' ? (
              <CallSettingsPanel
                settings={config.callSettings}
                onChange={(patch) =>
                  updateConfig((prev) => ({
                    ...prev,
                    callSettings: { ...prev.callSettings, ...patch },
                  }))
                }
              />
            ) : null}

            {activeTab === 'safety' ? (
              <SafetyConfigurationPanel
                safety={config.safety}
                onChange={(patch) =>
                  updateConfig((prev) => ({
                    ...prev,
                    safety: { ...prev.safety, ...patch },
                  }))
                }
              />
            ) : null}

            {activeTab === 'versions' ? <VersionHistory agent={agent} /> : null}

            {activeTab === 'analytics' ? (
              <Suspense
                fallback={
                  <div
                    className="h-48 animate-pulse rounded-2xl bg-frost"
                    aria-label="Loading analytics"
                  />
                }
              >
                <AgentAnalyticsPanel agent={agent} />
              </Suspense>
            ) : null}
          </div>
        </div>

        {/* Right Side Panel: Live Polar Night Testing Playground */}
        <div className="xl:sticky xl:top-20">
          <TestingPlayground
            agents={allAgents.length > 0 ? allAgents : [agent]}
            initialAgent={{ ...agent, name, description, category, config }}
          />
        </div>
      </div>

      <PublishConfirmationDialog
        open={publishOpen}
        agentName={name || agent.name}
        validationErrors={validationErrors}
        onCancel={() => setPublishOpen(false)}
        onConfirmPublish={(summary) => {
          const ok = handlePublish(summary);
          if (ok) {
            setPublishOpen(false);
          }
        }}
      />
    </div>
  );
}
