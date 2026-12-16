import { create } from 'zustand';
import { INITIAL_CALL_CAMPAIGNS, INITIAL_QUALITY_REVIEWS } from '@/data/campaigns.mock';
import { INITIAL_WORKSPACE_CALLS } from '@/data/conversations.mock';
import { mockCallSimulationService } from '@/services/mockCallSimulation.service';
import type { CallSimulationScenarioKey } from '@/data/callScenarios.mock';
import type { VoiceCall } from '@/types/call.types';
import type { CallCampaign } from '@/types/campaign.types';
import type { QualityReview } from '@/types/qualityReview.types';
import type { VoiceLanguage } from '@/types/onboarding.types';

/**
 * NOTE: Persists ONLY non-sensitive demo campaigns and quality reviews.
 * Stores zero real call recordings, phone numbers, credentials, or PII.
 */
const STORAGE_KEY = 'fleetvoice_conversations_studio_v1';

interface PersistedConversationPrefs {
  campaigns: CallCampaign[];
  qualityReviews: QualityReview[];
}

function readPrefs(): PersistedConversationPrefs | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedConversationPrefs;
    if (!Array.isArray(parsed.campaigns) || !Array.isArray(parsed.qualityReviews)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writePrefs(prefs: PersistedConversationPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors cleanly
  }
}

function cloneCalls(): VoiceCall[] {
  return INITIAL_WORKSPACE_CALLS.map((c) => ({
    ...c,
    metadata: { ...c.metadata },
    recording: { ...c.recording, timelineMarkers: [...c.recording.timelineMarkers] },
    summary: { ...c.summary },
    transcript: c.transcript.map((m) => ({ ...m })),
    toolExecutions: c.toolExecutions.map((t) => ({ ...t })),
    escalation: {
      ...c.escalation,
      timeline: c.escalation.timeline.map((e) => ({ ...e })),
    },
    notes: c.notes.map((n) => ({ ...n })),
  }));
}

export interface ConversationsStoreState {
  calls: VoiceCall[];
  campaigns: CallCampaign[];
  qualityReviews: QualityReview[];
  selectedLiveCallId: string | null;
  simulationStatus: 'idle' | 'running' | 'paused';
  simulationTick: number;
  isRefreshing: boolean;
  lastUpdatedLabel: string;

  selectLiveCall: (callId: string | null) => void;
  startSimulation: () => void;
  pauseSimulation: () => void;
  resetSimulation: () => void;
  refreshCalls: () => void;
  advanceSimulationTick: (workspaceId: string) => void;
  startDemoCall: (params: {
    workspaceId: string;
    scenarioKey?: CallSimulationScenarioKey;
    language?: VoiceLanguage;
  }) => VoiceCall;

  endSimulatedCall: (callId: string) => void;
  requestHumanTakeover: (callId: string, reason: string, actor: string) => void;
  acceptTakeover: (callId: string, operatorName: string) => void;
  assignDispatcher: (callId: string, operatorName: string) => void;
  addInternalNote: (callId: string, author: string, role: string, content: string) => void;
  markEscalated: (callId: string, reason: string, actor: string) => void;
  returnControlToAgent: (callId: string, actor: string) => void;
  completeSimulatedCall: (callId: string, actor: string) => void;

  submitQualityReview: (review: QualityReview) => void;
  createCampaign: (campaign: CallCampaign) => void;
  updateCampaign: (campaign: CallCampaign) => void;
  toggleCampaignStatus: (campaignId: string) => void;
  resetStore: () => void;
}

const restoredPrefs = readPrefs();

export const useConversationsStore = create<ConversationsStoreState>((set) => ({
  calls: cloneCalls(),
  campaigns: restoredPrefs?.campaigns ?? INITIAL_CALL_CAMPAIGNS.map((c) => ({ ...c })),
  qualityReviews: restoredPrefs?.qualityReviews ?? INITIAL_QUALITY_REVIEWS.map((q) => ({ ...q })),
  selectedLiveCallId: INITIAL_WORKSPACE_CALLS[0].id,
  simulationStatus: 'idle',
  simulationTick: 0,
  isRefreshing: false,
  lastUpdatedLabel: 'Seeded simulation snapshot',

  selectLiveCall: (selectedLiveCallId) => set({ selectedLiveCallId }),
  startSimulation: () => set({ simulationStatus: 'running' }),
  pauseSimulation: () => set({ simulationStatus: 'paused' }),

  resetSimulation: () =>
    set({
      calls: cloneCalls(),
      selectedLiveCallId: INITIAL_WORKSPACE_CALLS[0].id,
      simulationStatus: 'idle',
      simulationTick: 0,
      isRefreshing: false,
      lastUpdatedLabel: 'Reset to baseline snapshot',
    }),

  refreshCalls: () => {
    set({ isRefreshing: true });
    window.setTimeout(() => {
      set({
        isRefreshing: false,
        lastUpdatedLabel: `Refreshed ${new Date().toLocaleTimeString()} (Simulated)`,
      });
    }, 150);
  },

  advanceSimulationTick: (workspaceId) => {
    set((state) => {
      const nextTick = state.simulationTick + 1;
      const calls = state.calls.map((call) => {
        if (call.workspaceId !== workspaceId) return call;
        if (
          call.status === 'Queued' ||
          call.status === 'Ringing' ||
          call.status === 'Connected' ||
          call.status === 'In progress'
        ) {
          return mockCallSimulationService.computeNextCallTick(call, nextTick);
        }
        return call;
      });
      return {
        simulationTick: nextTick,
        calls,
        lastUpdatedLabel: `Live tick #${nextTick} (Simulated)`,
      };
    });
  },

  startDemoCall: (params) => {
    const created = mockCallSimulationService.createDemoVoiceCall(params);
    set((state) => ({
      calls: [created, ...state.calls],
      selectedLiveCallId: created.id,
      simulationStatus: 'running',
      lastUpdatedLabel: `Started simulated demo call ${created.id}`,
    }));
    return created;
  },

  endSimulatedCall: (callId) => {
    set((state) => ({
      calls: state.calls.map((c) =>
        c.id === callId
          ? {
              ...c,
              status: 'Completed',
              resolutionOutcome:
                c.resolutionOutcome === 'Unresolved' ? 'Resolved by AI' : c.resolutionOutcome,
              summary: {
                ...c.summary,
                finalOutcome: 'Simulated call ended by operator.',
              },
            }
          : c,
      ),
      lastUpdatedLabel: `Ended simulated call ${callId}`,
    }));
  },

  requestHumanTakeover: (callId, reason, actor) => {
    set((state) => ({
      calls: state.calls.map((c) => {
        if (c.id !== callId) return c;
        return {
          ...c,
          status: 'Human takeover requested',
          resolutionOutcome: 'Escalated',
          metadata: { ...c.metadata, escalationIndicator: true },
          escalation: {
            ...c.escalation,
            status: 'Takeover Requested',
            reason: reason.trim() || 'Operator takeover requested.',
            requestedAt: 'Just now (Sim)',
            timeline: [
              ...c.escalation.timeline,
              {
                id: `tl-${Date.now()}`,
                timestamp: 'Just now',
                event: `Human takeover requested: ${reason.trim() || 'Manual review'}`,
                actor,
              },
            ],
          },
        };
      }),
    }));
  },

  acceptTakeover: (callId, operatorName) => {
    set((state) => ({
      calls: state.calls.map((c) => {
        if (c.id !== callId) return c;
        return {
          ...c,
          status: 'Transferred',
          resolutionOutcome: 'Human assisted',
          escalation: {
            ...c.escalation,
            status: 'Accepted by Dispatcher',
            assignedOperator: operatorName,
            timeline: [
              ...c.escalation.timeline,
              {
                id: `tl-${Date.now()}`,
                timestamp: 'Just now',
                event: `Takeover accepted by ${operatorName} (Simulated)`,
                actor: operatorName,
              },
            ],
          },
        };
      }),
    }));
  },

  assignDispatcher: (callId, operatorName) => {
    set((state) => ({
      calls: state.calls.map((c) =>
        c.id === callId
          ? {
              ...c,
              escalation: {
                ...c.escalation,
                assignedOperator: operatorName,
                timeline: [
                  ...c.escalation.timeline,
                  {
                    id: `tl-${Date.now()}`,
                    timestamp: 'Just now',
                    event: `Assigned dispatcher ${operatorName}`,
                    actor: 'Operations Console',
                  },
                ],
              },
            }
          : c,
      ),
    }));
  },

  addInternalNote: (callId, author, role, content) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    set((state) => ({
      calls: state.calls.map((c) =>
        c.id === callId
          ? {
              ...c,
              notes: [
                {
                  id: `note-${Date.now()}`,
                  author,
                  role,
                  createdAt: 'Just now (Sim)',
                  content: trimmed,
                },
                ...c.notes,
              ],
            }
          : c,
      ),
    }));
  },

  markEscalated: (callId, reason, actor) => {
    set((state) => ({
      calls: state.calls.map((c) =>
        c.id === callId
          ? {
              ...c,
              resolutionOutcome: 'Escalated',
              metadata: { ...c.metadata, escalationIndicator: true },
              escalation: {
                ...c.escalation,
                status: 'Escalated',
                reason,
                timeline: [
                  ...c.escalation.timeline,
                  {
                    id: `tl-${Date.now()}`,
                    timestamp: 'Just now',
                    event: `Marked escalated: ${reason}`,
                    actor,
                  },
                ],
              },
            }
          : c,
      ),
    }));
  },

  returnControlToAgent: (callId, actor) => {
    set((state) => ({
      calls: state.calls.map((c) =>
        c.id === callId
          ? {
              ...c,
              status: 'In progress',
              escalation: {
                ...c.escalation,
                status: 'Returned to AI',
                timeline: [
                  ...c.escalation.timeline,
                  {
                    id: `tl-${Date.now()}`,
                    timestamp: 'Just now',
                    event: 'Control returned to simulated voice agent',
                    actor,
                  },
                ],
              },
            }
          : c,
      ),
    }));
  },

  completeSimulatedCall: (callId, actor) => {
    set((state) => ({
      calls: state.calls.map((c) =>
        c.id === callId
          ? {
              ...c,
              status: 'Completed',
              resolutionOutcome:
                c.escalation.status === 'Accepted by Dispatcher'
                  ? 'Human assisted'
                  : c.resolutionOutcome === 'Unresolved'
                    ? 'Resolved by AI'
                    : c.resolutionOutcome,
              escalation: {
                ...c.escalation,
                status: 'Resolved',
                timeline: [
                  ...c.escalation.timeline,
                  {
                    id: `tl-${Date.now()}`,
                    timestamp: 'Just now',
                    event: 'Conversation marked Completed (Simulated)',
                    actor,
                  },
                ],
              },
            }
          : c,
      ),
    }));
  },

  submitQualityReview: (review) => {
    set((state) => {
      const qualityReviews = [review, ...state.qualityReviews.filter((r) => r.id !== review.id)];
      writePrefs({ campaigns: state.campaigns, qualityReviews });
      return { qualityReviews };
    });
  },

  createCampaign: (campaign) => {
    set((state) => {
      const campaigns = [campaign, ...state.campaigns];
      writePrefs({ campaigns, qualityReviews: state.qualityReviews });
      return { campaigns };
    });
  },

  updateCampaign: (campaign) => {
    set((state) => {
      const campaigns = state.campaigns.map((c) => (c.id === campaign.id ? campaign : c));
      writePrefs({ campaigns, qualityReviews: state.qualityReviews });
      return { campaigns };
    });
  },

  toggleCampaignStatus: (campaignId) => {
    set((state) => {
      const campaigns = state.campaigns.map((c) => {
        if (c.id !== campaignId) return c;
        const nextStatus = c.status === 'Active' ? ('Paused' as const) : ('Active' as const);
        return { ...c, status: nextStatus, lastUpdated: 'Just now (Simulated)' };
      });
      writePrefs({ campaigns, qualityReviews: state.qualityReviews });
      return { campaigns };
    });
  },

  resetStore: () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    set({
      calls: cloneCalls(),
      campaigns: INITIAL_CALL_CAMPAIGNS.map((c) => ({ ...c })),
      qualityReviews: INITIAL_QUALITY_REVIEWS.map((q) => ({ ...q })),
      selectedLiveCallId: INITIAL_WORKSPACE_CALLS[0].id,
      simulationStatus: 'idle',
      simulationTick: 0,
      isRefreshing: false,
      lastUpdatedLabel: 'Seeded simulation snapshot',
    });
  },
}));
