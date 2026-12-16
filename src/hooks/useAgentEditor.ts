import { useCallback, useEffect, useState } from 'react';
import { VOICE_AGENT_TEMPLATES } from '@/data/agentTemplates.mock';
import { cloneAgentConfig, mockVoiceAgentService } from '@/services/mockVoiceAgent.service';
import { useAuthStore } from '@/stores/auth.store';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import type { AgentCategory, AgentConfiguration, VoiceAgent } from '@/types/voiceAgent.types';

export function useAgentEditor(agent: VoiceAgent | undefined) {
  const saveAgentDraft = useVoiceAgentsStore((s) => s.saveAgentDraft);
  const publishAgent = useVoiceAgentsStore((s) => s.publishAgent);
  const operatorName = useAuthStore((s) => s.user.fullName);

  const [name, setName] = useState<string>(agent?.name ?? '');
  const [description, setDescription] = useState<string>(agent?.description ?? '');
  const [category, setCategory] = useState<AgentCategory>(agent?.category ?? 'Custom');
  const [config, setConfig] = useState<AgentConfiguration>(() =>
    agent
      ? cloneAgentConfig(agent.config)
      : cloneAgentConfig(VOICE_AGENT_TEMPLATES[0].recommendedConfig),
  );
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Sync local buffer when agentId changes or restore version changes snapshot
  useEffect(() => {
    if (!agent) return;
    setName(agent.name);
    setDescription(agent.description);
    setCategory(agent.category);
    setConfig(cloneAgentConfig(agent.config));
    setIsDirty(false);
    setValidationErrors([]);
  }, [agent?.id, agent?.lastUpdated]); // eslint-disable-line react-hooks/exhaustive-deps

  const updateConfig = useCallback((updater: (prev: AgentConfiguration) => AgentConfiguration) => {
    setConfig((prev) => updater(prev));
    setIsDirty(true);
    setSaveNotice(null);
  }, []);

  const handleMetaChange = useCallback(
    (patch: { name?: string; description?: string; category?: AgentCategory }) => {
      if (patch.name !== undefined) setName(patch.name);
      if (patch.description !== undefined) setDescription(patch.description);
      if (patch.category !== undefined) setCategory(patch.category);
      setIsDirty(true);
      setSaveNotice(null);
    },
    [],
  );

  const resetInstructionsToTemplate = useCallback(() => {
    if (!agent) return;
    const tpl = VOICE_AGENT_TEMPLATES.find((t) => t.id === agent.templateId);
    if (!tpl) return;
    updateConfig((prev) => ({
      ...prev,
      instructions: { ...tpl.recommendedConfig.instructions },
    }));
  }, [agent, updateConfig]);

  const validateDraft = useCallback((): string[] => {
    if (!agent) return ['Agent not found.'];
    const candidate: VoiceAgent = {
      ...agent,
      name,
      description,
      category,
      config,
    };
    const res = mockVoiceAgentService.validatePublish(candidate);
    setValidationErrors(res.errors);
    return res.errors;
  }, [agent, name, description, category, config]);

  const handleSaveDraft = useCallback((): boolean => {
    if (!agent) return false;
    const errors = validateDraft();
    // Allow saving draft even if non-blocking, but require name/instructions basic sanity
    if (name.trim().length < 3) {
      return false;
    }
    saveAgentDraft({
      agentId: agent.id,
      name,
      description,
      category,
      config,
    });
    setIsDirty(false);
    setSaveNotice(
      errors.length === 0
        ? 'Draft saved cleanly (Simulated)'
        : 'Draft saved with validation reminders',
    );
    return true;
  }, [agent, name, description, category, config, saveAgentDraft, validateDraft]);

  const handlePublish = useCallback(
    (changeSummary: string): boolean => {
      if (!agent) return false;
      const errors = validateDraft();
      if (errors.length > 0) return false;

      if (isDirty) {
        saveAgentDraft({
          agentId: agent.id,
          name,
          description,
          category,
          config,
        });
      }
      const ok = publishAgent(agent.id, operatorName, changeSummary);
      if (ok) {
        setIsDirty(false);
        setSaveNotice('Published immutable snapshot (Frontend Simulation)');
      }
      return ok;
    },
    [
      agent,
      isDirty,
      name,
      description,
      category,
      config,
      operatorName,
      publishAgent,
      saveAgentDraft,
      validateDraft,
    ],
  );

  return {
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
  };
}
