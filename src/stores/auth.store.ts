import { create } from 'zustand';
import type { VoiceLanguage } from '@/types/onboarding.types';
import type { OrganizationRole, SimulatedUserProfile } from '@/types/workspace.types';

/**
 * NOTE: Simulated frontend authentication session store.
 * Stores no real credentials, passwords, or JWTs. Frontend route guards
 * using this state are UX helpers only and do not enforce real security.
 */
const DEFAULT_USER: SimulatedUserProfile = {
  fullName: 'Aravindhan R.',
  workEmail: 'aravindhan@fleetvoice-demo.example',
  initials: 'AR',
  role: 'Organization Owner',
  preferredLanguage: 'English',
  compactDensity: false,
  desktopAlerts: true,
};

export interface AuthStoreState {
  isAuthenticated: boolean;
  user: SimulatedUserProfile;
  signInSimulated: (overrides?: Partial<SimulatedUserProfile>) => void;
  signOutSimulated: () => void;
  setSimulatedRole: (role: OrganizationRole) => void;
  updateProfilePreferences: (prefs: {
    fullName?: string;
    preferredLanguage?: VoiceLanguage;
    compactDensity?: boolean;
    desktopAlerts?: boolean;
  }) => void;
}

function buildInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'FV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

export const useAuthStore = create<AuthStoreState>((set) => ({
  isAuthenticated: false,
  user: { ...DEFAULT_USER },

  signInSimulated: (overrides) => {
    set((state) => {
      const nextName = overrides?.fullName ?? state.user.fullName;
      return {
        isAuthenticated: true,
        user: {
          ...state.user,
          ...overrides,
          initials: overrides?.initials ?? buildInitials(nextName),
        },
      };
    });
  },

  signOutSimulated: () => {
    set({
      isAuthenticated: false,
    });
  },

  setSimulatedRole: (role) => {
    set((state) => ({
      user: {
        ...state.user,
        role,
      },
    }));
  },

  updateProfilePreferences: (prefs) => {
    set((state) => {
      const nextName = prefs.fullName ?? state.user.fullName;
      return {
        user: {
          ...state.user,
          ...prefs,
          initials: buildInitials(nextName),
        },
      };
    });
  },
}));
