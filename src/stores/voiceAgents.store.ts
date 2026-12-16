import { create } from 'zustand';
import { INITIAL_TEST_HISTORY, INITIAL_VOICE_AGENTS } from '@/data/agentScenarios.mock';
import {
  bumpVersionString,
  cloneAgentConfig,
  mockVoiceAgentService,
} from '@/services/mockVoiceAgent.service';
import type { TestConversation } from '@/types/agentTest.types';
import type { AgentConfiguration, AgentVersion, VoiceAgent } from '@/types/voiceAgent.types';

/**
 * NOTE: Stores ONLY non-sensitive simulated Voice Agent configuration fixtures
 * in localStorage (no API keys, passwords, tokens, or real customer PII).
 */
const STORAGE_KEY = 'fleetvoice_voice_agents_studio_v1';

interface PersistedStudioSnapshot {
  agents: VoiceAgent[];
  testHistory: TestConversation[];
}

function readFromStorage(): PersistedStudioSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedStudioSnapshot;
    if (!Array.isArray(parsed.agents)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeToStorage(snapshot: PersistedStudioSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore quota errors cleanly
  }
}

function seedState(): PersistedStudioSnapshot {
  const restored = readFromStorage();
  if (restored && restored.agents.length > 0) {
    return restored;
  }
  return {
    agents: INITIAL_VOICE_AGENTS.map((a) => ({
      ...a,
      config: cloneAgentConfig(a.config),
      versions: a.versions.map((v) => ({ ...v, snapshot: cloneAgentConfig(v.snapshot) })),
    })),
    testHistory: INITIAL_TEST_HISTORY.map((t) => ({ ...t })),
  };
}

export interface VoiceAgentsStoreState {
  agents: VoiceAgent[];
  testHistory: TestConversation[];

  createAgent: (agent: VoiceAgent) => void;
  saveAgentDraft: (params: {
    agentId: string;
    name: string;
    description: string;
    category: VoiceAgent['category'];
    config: AgentConfiguration;
  }) => void;
  duplicateAgent: (agentId: string) => VoiceAgent | null;
  publishAgent: (agentId: string, authorName: string, changeSummary: string) => boolean;
  pauseAgent: (agentId: string) => void;
  resumeAgent: (agentId: string) => void;
  archiveAgent: (agentId: string) => void;
  deleteDraftAgent: (agentId: string) => boolean;
  restoreVersion: (agentId: string, versionNumber: string, authorName: string) => boolean;
  createNewDraftFromPublished: (agentId: string) => void;
  recordTestRun: (run: TestConversation) => void;
  resetStudio: () => void;
}

const initial = seedState();

export const useVoiceAgentsStore = create<VoiceAgentsStoreState>((set, get) => ({
  agents: initial.agents,
  testHistory: initial.testHistory,

  createAgent: (agent) => {
    set((state) => {
      const agents = [agent, ...state.agents];
      writeToStorage({ agents, testHistory: state.testHistory });
      return { agents };
    });
  },

  saveAgentDraft: ({ agentId, name, description, category, config }) => {
    set((state) => {
      const agents = state.agents.map((agent) => {
        if (agent.id !== agentId) return agent;
        // Editing a published agent transitions working draft cleanly while keeping published snapshot immutable
        const nextDraftVersion =
          agent.status === 'Published'
            ? bumpVersionString(agent.publishedVersionNumber ?? agent.draftVersionNumber, true)
            : agent.draftVersionNumber;

        return {
          ...agent,
          name: name.trim(),
          description: description.trim(),
          category,
          status: agent.status === 'Published' ? ('Draft' as const) : agent.status,
          draftVersionNumber: nextDraftVersion,
          hasUnsavedDraft: false,
          lastUpdated: 'Just now (Simulated Draft)',
          config: cloneAgentConfig(config),
        };
      });
      writeToStorage({ agents, testHistory: state.testHistory });
      return { agents };
    });
  },

  duplicateAgent: (agentId) => {
    const source = get().agents.find((a) => a.id === agentId);
    if (!source) return null;
    const copy: VoiceAgent = {
      ...source,
      id: `agt-copy-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: `${source.name} (Copy)`,
      status: 'Draft',
      draftVersionNumber: 'v1.0-draft',
      publishedVersionNumber: null,
      simulatedConversationsCount: 0,
      lastUpdated: 'Just now (Duplicated)',
      hasUnsavedDraft: false,
      config: cloneAgentConfig(source.config),
      versions: [],
    };
    set((state) => {
      const agents = [copy, ...state.agents];
      writeToStorage({ agents, testHistory: state.testHistory });
      return { agents };
    });
    return copy;
  },

  publishAgent: (agentId, authorName, changeSummary) => {
    const target = get().agents.find((a) => a.id === agentId);
    if (!target) return false;
    const validation = mockVoiceAgentService.validatePublish(target);
    if (!validation.valid) return false;

    const releaseNumber = target.publishedVersionNumber
      ? bumpVersionString(target.publishedVersionNumber, false)
      : 'v1.0';

    const newVersion: AgentVersion = {
      versionNumber: releaseNumber,
      status: 'Published',
      createdAt: new Date().toLocaleString([], {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      createdBy: authorName,
      changeSummary: changeSummary.trim() || 'Simulated configuration release.',
      snapshot: cloneAgentConfig(target.config),
    };

    set((state) => {
      const agents = state.agents.map((agent) => {
        if (agent.id !== agentId) return agent;
        const archivedPrev = agent.versions.map((v) =>
          v.status === 'Published' ? { ...v, status: 'Archived' as const } : v,
        );
        return {
          ...agent,
          status: 'Published' as const,
          draftVersionNumber: releaseNumber,
          publishedVersionNumber: releaseNumber,
          hasUnsavedDraft: false,
          lastUpdated: 'Just now (Published Sim)',
          versions: [newVersion, ...archivedPrev],
        };
      });
      writeToStorage({ agents, testHistory: state.testHistory });
      return { agents };
    });

    return true;
  },

  pauseAgent: (agentId) => {
    set((state) => {
      const agents = state.agents.map((a) =>
        a.id === agentId
          ? { ...a, status: 'Paused' as const, lastUpdated: 'Just now (Paused Sim)' }
          : a,
      );
      writeToStorage({ agents, testHistory: state.testHistory });
      return { agents };
    });
  },

  resumeAgent: (agentId) => {
    set((state) => {
      const agents = state.agents.map((a) =>
        a.id === agentId
          ? {
              ...a,
              status: a.publishedVersionNumber ? ('Published' as const) : ('Draft' as const),
              lastUpdated: 'Just now (Resumed Sim)',
            }
          : a,
      );
      writeToStorage({ agents, testHistory: state.testHistory });
      return { agents };
    });
  },

  archiveAgent: (agentId) => {
    set((state) => {
      const agents = state.agents.map((a) =>
        a.id === agentId
          ? { ...a, status: 'Archived' as const, lastUpdated: 'Just now (Archived Sim)' }
          : a,
      );
      writeToStorage({ agents, testHistory: state.testHistory });
      return { agents };
    });
  },

  deleteDraftAgent: (agentId) => {
    const target = get().agents.find((a) => a.id === agentId);
    if (!target || target.status !== 'Draft') return false;
    set((state) => {
      const agents = state.agents.filter((a) => a.id !== agentId);
      writeToStorage({ agents, testHistory: state.testHistory });
      return { agents };
    });
    return true;
  },

  restoreVersion: (agentId, versionNumber, authorName) => {
    const target = get().agents.find((a) => a.id === agentId);
    const version = target?.versions.find((v) => v.versionNumber === versionNumber);
    if (!target || !version) return false;

    const restoredVersionLabel = bumpVersionString(target.draftVersionNumber, true);
    const auditSnapshot: AgentVersion = {
      versionNumber: restoredVersionLabel,
      status: 'Draft',
      createdAt: new Date().toLocaleString([], {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      createdBy: authorName,
      changeSummary: `Restored draft from immutable snapshot ${version.versionNumber}.`,
      snapshot: cloneAgentConfig(version.snapshot),
    };

    set((state) => {
      const agents = state.agents.map((a) =>
        a.id === agentId
          ? {
              ...a,
              status: 'Draft' as const,
              draftVersionNumber: restoredVersionLabel,
              lastUpdated: `Restored from ${versionNumber} (Sim)`,
              config: cloneAgentConfig(version.snapshot),
              versions: [auditSnapshot, ...a.versions],
            }
          : a,
      );
      writeToStorage({ agents, testHistory: state.testHistory });
      return { agents };
    });
    return true;
  },

  createNewDraftFromPublished: (agentId) => {
    set((state) => {
      const agents = state.agents.map((a) => {
        if (a.id !== agentId) return a;
        return {
          ...a,
          status: 'Draft' as const,
          draftVersionNumber: bumpVersionString(
            a.publishedVersionNumber ?? a.draftVersionNumber,
            true,
          ),
          lastUpdated: 'New draft branched (Sim)',
        };
      });
      writeToStorage({ agents, testHistory: state.testHistory });
      return { agents };
    });
  },

  recordTestRun: (run) => {
    set((state) => {
      const testHistory = [run, ...state.testHistory].slice(0, 30);
      const agents = state.agents.map((a) =>
        a.id === run.agentId
          ? { ...a, simulatedConversationsCount: a.simulatedConversationsCount + 1 }
          : a,
      );
      writeToStorage({ agents, testHistory });
      return { agents, testHistory };
    });
  },

  resetStudio: () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    const freshAgents = mockVoiceAgentService.getDefaultSeedAgents();
    const freshHistory = INITIAL_TEST_HISTORY.map((t) => ({ ...t }));
    set({ agents: freshAgents, testHistory: freshHistory });
  },
}));
