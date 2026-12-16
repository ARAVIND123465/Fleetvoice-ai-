import { create } from 'zustand';
import { DEFAULT_MOCK_WORKSPACES } from '@/data/workspace.mock';
import { useOnboardingStore } from '@/stores/onboarding.store';
import type { WorkspaceSummary } from '@/types/workspace.types';

/**
 * NOTE: Workspace state scoping in this store is a frontend simulation.
 * Switching workspaces filters mock UI records by workspaceId, which is NOT
 * real multi-tenant data isolation.
 */
function buildInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'FV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

export interface WorkspaceStoreState {
  activeWorkspaceId: string;
  workspaces: WorkspaceSummary[];
  setActiveWorkspace: (workspaceId: string) => void;
  syncFromOnboarding: () => void;
  getActiveWorkspace: () => WorkspaceSummary;
}

export const useWorkspaceStore = create<WorkspaceStoreState>((set, get) => ({
  activeWorkspaceId: DEFAULT_MOCK_WORKSPACES[0].id,
  workspaces: [...DEFAULT_MOCK_WORKSPACES],

  setActiveWorkspace: (workspaceId) => {
    const exists = get().workspaces.some((w) => w.id === workspaceId);
    if (exists) {
      set({ activeWorkspaceId: workspaceId });
    }
  },

  syncFromOnboarding: () => {
    const onboarding = useOnboardingStore.getState();
    const companyName = onboarding.companyProfile.companyName?.trim();
    const workspaceName = onboarding.companyProfile.workspaceName?.trim();
    const workspaceSlug = onboarding.companyProfile.workspaceSlug?.trim();

    if (!companyName && !workspaceName) return;

    set((state) => {
      const updated = state.workspaces.map((ws) => {
        if (!ws.isFromOnboarding) return ws;
        const org = companyName || ws.organizationName;
        return {
          ...ws,
          organizationName: org,
          workspaceName: workspaceName || `${org} Operations`,
          workspaceSlug: workspaceSlug || ws.workspaceSlug,
          initials: buildInitials(org),
          vehicleCount: onboarding.fleetConfig.vehicleCount || ws.vehicleCount,
          driverCount: onboarding.fleetConfig.driverCount || ws.driverCount,
          defaultLanguage: onboarding.voicePreferences.defaultLanguage || ws.defaultLanguage,
          region: `${onboarding.companyProfile.city || onboarding.companyProfile.country || 'India'} · IST`,
        };
      });
      return { workspaces: updated };
    });
  },

  getActiveWorkspace: () => {
    const { workspaces, activeWorkspaceId } = get();
    return workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0];
  },
}));
