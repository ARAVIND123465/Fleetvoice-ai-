import { INITIAL_VOICE_AGENTS, TEST_SCENARIOS } from '@/data/agentScenarios.mock';
import { VOICE_AGENT_TEMPLATES } from '@/data/agentTemplates.mock';
import { validateAgentForPublish } from '@/schemas/voiceAgent.schema';
import type { AgentAnalytics, TestConversation } from '@/types/agentTest.types';
import type {
  AgentConfiguration,
  AgentTemplate,
  AgentVersion,
  VoiceAgent,
} from '@/types/voiceAgent.types';

export interface VersionDiffEntry {
  field: string;
  previousValue: string;
  nextValue: string;
}

export function cloneAgentConfig(config: AgentConfiguration): AgentConfiguration {
  return JSON.parse(JSON.stringify(config)) as AgentConfiguration;
}

export function bumpVersionString(current: string, isDraft: boolean): string {
  const clean = current.replace(/-draft$/, '').replace(/^v/, '');
  const parts = clean.split('.').map((p) => Number.parseInt(p, 10) || 0);
  const major = parts[0] ?? 1;
  const minor = (parts[1] ?? 0) + 1;
  return isDraft ? `v${major}.${minor}-draft` : `v${major}.${minor}`;
}

export const mockVoiceAgentService = {
  instantiateFromTemplate(params: {
    template: AgentTemplate;
    workspaceId: string;
    name: string;
    description: string;
    customConfig?: AgentConfiguration;
  }): VoiceAgent {
    const configSnapshot = cloneAgentConfig(
      params.customConfig ?? params.template.recommendedConfig,
    );
    const id = `agt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    return {
      id,
      workspaceId: params.workspaceId,
      templateId: params.template.id,
      name: params.name.trim(),
      description: params.description.trim(),
      category: params.template.category,
      status: 'Draft',
      draftVersionNumber: 'v1.0-draft',
      publishedVersionNumber: null,
      simulatedConversationsCount: 0,
      lastUpdated: 'Just now (Simulated)',
      hasUnsavedDraft: false,
      config: configSnapshot,
      versions: [],
    };
  },

  validatePublish(agent: VoiceAgent) {
    return validateAgentForPublish(agent);
  },

  compareVersions(left: AgentVersion, right: AgentVersion): VersionDiffEntry[] {
    const diffs: VersionDiffEntry[] = [];
    const a = left.snapshot;
    const b = right.snapshot;

    if (a.voice.defaultLanguage !== b.voice.defaultLanguage) {
      diffs.push({
        field: 'Default Language',
        previousValue: a.voice.defaultLanguage,
        nextValue: b.voice.defaultLanguage,
      });
    }
    if (a.voice.supportedLanguages.join(', ') !== b.voice.supportedLanguages.join(', ')) {
      diffs.push({
        field: 'Supported Languages',
        previousValue: a.voice.supportedLanguages.join(', '),
        nextValue: b.voice.supportedLanguages.join(', '),
      });
    }
    if (a.model.provider !== b.model.provider || a.model.modelId !== b.model.modelId) {
      diffs.push({
        field: 'Planned AI Model',
        previousValue: `${a.model.provider} · ${a.model.modelId}`,
        nextValue: `${b.model.provider} · ${b.model.modelId}`,
      });
    }
    if (a.instructions.systemInstructions !== b.instructions.systemInstructions) {
      diffs.push({
        field: 'System Instructions',
        previousValue: `${a.instructions.systemInstructions.length} chars`,
        nextValue: `${b.instructions.systemInstructions.length} chars`,
      });
    }
    if (a.enabledToolIds.join(',') !== b.enabledToolIds.join(',')) {
      diffs.push({
        field: 'Enabled Business Tools',
        previousValue: `${a.enabledToolIds.length} tools`,
        nextValue: `${b.enabledToolIds.length} tools`,
      });
    }
    if (a.knowledgeSourceIds.join(',') !== b.knowledgeSourceIds.join(',')) {
      diffs.push({
        field: 'Knowledge Sources',
        previousValue: `${a.knowledgeSourceIds.length} docs`,
        nextValue: `${b.knowledgeSourceIds.length} docs`,
      });
    }
    if (a.callSettings.maxCallDurationSec !== b.callSettings.maxCallDurationSec) {
      diffs.push({
        field: 'Max Call Duration',
        previousValue: `${a.callSettings.maxCallDurationSec}s`,
        nextValue: `${b.callSettings.maxCallDurationSec}s`,
      });
    }

    return diffs;
  },

  computeAnalytics(agent: VoiceAgent, testRuns: ReadonlyArray<TestConversation>): AgentAnalytics {
    const agentRuns = testRuns.filter((t) => t.agentId === agent.id);
    const total = Math.max(1, agentRuns.length);
    const completed = agentRuns.filter((t) => t.status === 'Completed').length;
    const escalated = agentRuns.filter((t) => t.status === 'Escalated').length;
    const failed = agentRuns.filter((t) => t.status === 'Failed').length;

    const allTools = agentRuns.flatMap((t) => t.toolExecutions);
    const succeededTools = allTools.filter((te) => te.status === 'Succeeded').length;
    const toolSuccessRatePct =
      allTools.length > 0 ? Math.round((succeededTools / allTools.length) * 100) : 100;

    const approvalCount = allTools.filter((te) => te.requiresApproval).length;
    const humanApprovalFrequencyPct =
      allTools.length > 0 ? Math.round((approvalCount / allTools.length) * 100) : 0;

    const avgDurationSec =
      agentRuns.length > 0
        ? Math.round(agentRuns.reduce((acc, r) => acc + r.durationSec, 0) / agentRuns.length)
        : 18;
    const avgLatencyMs =
      agentRuns.length > 0
        ? Math.round(agentRuns.reduce((acc, r) => acc + r.avgLatencyMs, 0) / agentRuns.length)
        : 380;

    const languages = ['English', 'Tamil', 'Hindi', 'Kannada'] as const;
    const languageSeries = languages.map((lang) => ({
      language: lang,
      count: agentRuns.filter((r) => r.language === lang).length,
    }));

    return {
      totalConversations: agentRuns.length,
      completedConversations: completed,
      escalatedConversations: escalated,
      failedConversations: failed,
      avgDurationSec,
      avgLatencyMs,
      toolSuccessRatePct,
      humanApprovalFrequencyPct,
      volumeSeries: [
        { label: 'Run Group A', conversations: Math.max(1, Math.ceil(total / 2)), completed },
        { label: 'Run Group B', conversations: agentRuns.length, completed },
      ],
      outcomeSeries: [
        { outcome: 'Completed', count: completed },
        { outcome: 'Escalated', count: escalated },
        { outcome: 'Failed', count: failed },
      ],
      languageSeries,
      toolUsageSeries: [
        { status: 'Succeeded', count: succeededTools },
        {
          status: 'Awaiting approval',
          count: allTools.filter((te) => te.status === 'Awaiting approval').length,
        },
        {
          status: 'Failed / Rejected',
          count: allTools.filter((te) => te.status === 'Failed' || te.status === 'Rejected').length,
        },
      ],
    };
  },

  getDefaultSeedAgents(): VoiceAgent[] {
    return INITIAL_VOICE_AGENTS.map((a) => ({
      ...a,
      config: cloneAgentConfig(a.config),
      versions: a.versions.map((v) => ({ ...v, snapshot: cloneAgentConfig(v.snapshot) })),
    }));
  },

  getDefaultTemplate(): AgentTemplate {
    return VOICE_AGENT_TEMPLATES[0];
  },

  getScenarios() {
    return TEST_SCENARIOS;
  },
};
