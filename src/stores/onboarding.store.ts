import { create } from 'zustand';
import { ONBOARDING_STEPS } from '@/data/onboarding.mock';
import type {
  CompanyProfileData,
  FleetConfigurationData,
  OnboardingDraftSnapshot,
  OnboardingStepId,
  OnboardingStepRoute,
  TeamInvitation,
  VoicePreferencesData,
} from '@/types/onboarding.types';

/**
 * NOTE: Client-side route guards and localStorage draft persistence in this store
 * are frontend UX conveniences only and are NOT production security controls.
 * Only non-sensitive mock configuration is stored locally (never passwords,
 * authentication tokens, API keys, or real customer PII).
 */
const STORAGE_KEY = 'fleetvoice_onboarding_draft_v1';

const DEFAULT_FLEET_CONFIG: FleetConfigurationData = {
  vehicleCount: 25,
  driverCount: 30,
  monthlyShipments: 600,
  operationalRegions: ['South India'],
  ownershipType: 'Company-owned fleet',
  vehicleCategories: ['Heavy trucks', 'Light commercial vehicles'],
};

const DEFAULT_VOICE_PREFS: VoicePreferencesData = {
  languages: ['English', 'Tamil'],
  defaultLanguage: 'English',
  useCases: ['Driver check-ins', 'Vehicle breakdown reporting', 'Customer ETA updates'],
  communicationChannels: ['Outbound calls', 'Inbound calls'],
  escalationPreference: 'Escalate exceptions exceeding 45-minute delay or cost impact',
  operatingHours: '24/7 Continuous Operations',
  requireSensitiveApproval: true,
  recordingConsent: 'Play automated recording notice at call start',
};

const DEFAULT_COMPANY_PROFILE: Partial<CompanyProfileData> = {
  companyName: '',
  workspaceName: '',
  workspaceSlug: '',
  industryType: 'Fleet operator',
  website: '',
  businessEmail: '',
  businessPhone: '',
  country: 'India',
  state: '',
  city: '',
  timeZone: 'Asia/Kolkata (IST, UTC+05:30)',
  companySize: '11–50 employees',
};

interface PersistedNonSensitiveDraft {
  currentStep: OnboardingStepId;
  completedSteps: OnboardingStepId[];
  companySummary: {
    companyName?: string;
    workspaceName?: string;
    workspaceSlug?: string;
    industryType?: CompanyProfileData['industryType'];
    country?: string;
    state?: string;
    city?: string;
    timeZone?: string;
    companySize?: string;
  };
  fleetConfig: FleetConfigurationData;
  voicePreferences: VoicePreferencesData;
  selectedIntegrations: string[];
  isCompleted: boolean;
  emailVerified: boolean;
}

function readDraftFromStorage(): Partial<OnboardingDraftSnapshot> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedNonSensitiveDraft;
    return {
      currentStep: parsed.currentStep,
      completedSteps: parsed.completedSteps,
      companyProfile: {
        ...DEFAULT_COMPANY_PROFILE,
        ...parsed.companySummary,
      },
      fleetConfig: parsed.fleetConfig,
      voicePreferences: parsed.voicePreferences,
      selectedIntegrations: parsed.selectedIntegrations,
      isCompleted: parsed.isCompleted,
      emailVerified: parsed.emailVerified,
    };
  } catch {
    return null;
  }
}

function writeDraftToStorage(snapshot: OnboardingDraftSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    const safePayload: PersistedNonSensitiveDraft = {
      currentStep: snapshot.currentStep,
      completedSteps: snapshot.completedSteps,
      // Persist only non-sensitive workspace configuration (omit email/phone/PII)
      companySummary: {
        companyName: snapshot.companyProfile.companyName,
        workspaceName: snapshot.companyProfile.workspaceName,
        workspaceSlug: snapshot.companyProfile.workspaceSlug,
        industryType: snapshot.companyProfile.industryType,
        country: snapshot.companyProfile.country,
        state: snapshot.companyProfile.state,
        city: snapshot.companyProfile.city,
        timeZone: snapshot.companyProfile.timeZone,
        companySize: snapshot.companyProfile.companySize,
      },
      fleetConfig: snapshot.fleetConfig,
      voicePreferences: snapshot.voicePreferences,
      selectedIntegrations: snapshot.selectedIntegrations,
      isCompleted: snapshot.isCompleted,
      emailVerified: snapshot.emailVerified,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safePayload));
  } catch {
    // Ignore storage quota errors in restricted environments.
  }
}

export interface OnboardingStoreState extends OnboardingDraftSnapshot {
  lastSavedAt: string | null;
  setCurrentStep: (step: OnboardingStepId) => void;
  setCompanyProfile: (data: Partial<CompanyProfileData>, markComplete?: boolean) => void;
  setFleetConfig: (data: FleetConfigurationData, markComplete?: boolean) => void;
  setVoicePreferences: (data: VoicePreferencesData, markComplete?: boolean) => void;
  addTeamInvitation: (invite: Omit<TeamInvitation, 'id'>) => void;
  removeTeamInvitation: (id: string) => void;
  markTeamStepComplete: () => void;
  toggleIntegration: (integrationId: string) => void;
  markIntegrationsStepComplete: () => void;
  simulateEmailVerification: () => OnboardingStepRoute | '/workspace-preview';
  completeOnboarding: () => void;
  saveDraft: () => void;
  restoreDraft: () => boolean;
  resetOnboarding: () => void;
  canAccessStep: (step: OnboardingStepId) => boolean;
  getEarliestIncompleteRoute: () => OnboardingStepRoute;
}

function uniqueCompleted(
  existing: OnboardingStepId[],
  addition?: OnboardingStepId,
): OnboardingStepId[] {
  if (!addition) return existing;
  return existing.includes(addition) ? existing : [...existing, addition];
}

function buildInitialState(): OnboardingDraftSnapshot {
  const restored = readDraftFromStorage();
  return {
    currentStep: restored?.currentStep ?? 'company',
    completedSteps: restored?.completedSteps ?? [],
    companyProfile: restored?.companyProfile ?? { ...DEFAULT_COMPANY_PROFILE },
    fleetConfig: restored?.fleetConfig ?? { ...DEFAULT_FLEET_CONFIG },
    voicePreferences: restored?.voicePreferences ?? { ...DEFAULT_VOICE_PREFS },
    teamInvitations: [],
    selectedIntegrations: restored?.selectedIntegrations ?? ['tms-dispatch', 'gps-telematics'],
    isCompleted: restored?.isCompleted ?? false,
    emailVerified: restored?.emailVerified ?? false,
  };
}

export const useOnboardingStore = create<OnboardingStoreState>((set, get) => ({
  ...buildInitialState(),
  lastSavedAt: null,

  setCurrentStep: (step) => {
    set({ currentStep: step });
  },

  setCompanyProfile: (data, markComplete = false) => {
    set((state) => {
      const next: OnboardingDraftSnapshot = {
        ...state,
        companyProfile: { ...state.companyProfile, ...data },
        completedSteps: uniqueCompleted(state.completedSteps, markComplete ? 'company' : undefined),
      };
      writeDraftToStorage(next);
      return {
        companyProfile: next.companyProfile,
        completedSteps: next.completedSteps,
        lastSavedAt: new Date().toLocaleTimeString(),
      };
    });
  },

  setFleetConfig: (data, markComplete = false) => {
    set((state) => {
      const next: OnboardingDraftSnapshot = {
        ...state,
        fleetConfig: data,
        completedSteps: uniqueCompleted(state.completedSteps, markComplete ? 'fleet' : undefined),
      };
      writeDraftToStorage(next);
      return {
        fleetConfig: next.fleetConfig,
        completedSteps: next.completedSteps,
        lastSavedAt: new Date().toLocaleTimeString(),
      };
    });
  },

  setVoicePreferences: (data, markComplete = false) => {
    set((state) => {
      const next: OnboardingDraftSnapshot = {
        ...state,
        voicePreferences: data,
        completedSteps: uniqueCompleted(
          state.completedSteps,
          markComplete ? 'voice-ai' : undefined,
        ),
      };
      writeDraftToStorage(next);
      return {
        voicePreferences: next.voicePreferences,
        completedSteps: next.completedSteps,
        lastSavedAt: new Date().toLocaleTimeString(),
      };
    });
  },

  addTeamInvitation: (invite) => {
    set((state) => ({
      teamInvitations: [
        ...state.teamInvitations,
        {
          ...invite,
          id: `inv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        },
      ],
    }));
  },

  removeTeamInvitation: (id) => {
    set((state) => ({
      teamInvitations: state.teamInvitations.filter((item) => item.id !== id),
    }));
  },

  markTeamStepComplete: () => {
    set((state) => {
      const next: OnboardingDraftSnapshot = {
        ...state,
        completedSteps: uniqueCompleted(state.completedSteps, 'team'),
      };
      writeDraftToStorage(next);
      return { completedSteps: next.completedSteps };
    });
  },

  toggleIntegration: (integrationId) => {
    set((state) => {
      const exists = state.selectedIntegrations.includes(integrationId);
      const selectedIntegrations = exists
        ? state.selectedIntegrations.filter((id) => id !== integrationId)
        : [...state.selectedIntegrations, integrationId];
      const next: OnboardingDraftSnapshot = { ...state, selectedIntegrations };
      writeDraftToStorage(next);
      return { selectedIntegrations };
    });
  },

  markIntegrationsStepComplete: () => {
    set((state) => {
      const next: OnboardingDraftSnapshot = {
        ...state,
        completedSteps: uniqueCompleted(state.completedSteps, 'integrations'),
      };
      writeDraftToStorage(next);
      return { completedSteps: next.completedSteps };
    });
  },

  simulateEmailVerification: () => {
    const state = get();
    const next: OnboardingDraftSnapshot = { ...state, emailVerified: true };
    writeDraftToStorage(next);
    set({ emailVerified: true });

    if (state.isCompleted) {
      return '/workspace-preview';
    }
    return state.getEarliestIncompleteRoute();
  },

  completeOnboarding: () => {
    set((state) => {
      const allDone: OnboardingStepId[] = [
        'company',
        'fleet',
        'voice-ai',
        'team',
        'integrations',
        'review',
      ];
      const next: OnboardingDraftSnapshot = {
        ...state,
        currentStep: 'success',
        completedSteps: allDone,
        isCompleted: true,
        emailVerified: true,
      };
      writeDraftToStorage(next);
      return {
        currentStep: 'success',
        completedSteps: allDone,
        isCompleted: true,
        emailVerified: true,
      };
    });
  },

  saveDraft: () => {
    const state = get();
    writeDraftToStorage(state);
    set({ lastSavedAt: new Date().toLocaleTimeString() });
  },

  restoreDraft: () => {
    const restored = readDraftFromStorage();
    if (!restored) return false;
    set((state) => ({
      ...state,
      ...restored,
    }));
    return true;
  },

  resetOnboarding: () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    set({
      currentStep: 'company',
      completedSteps: [],
      companyProfile: { ...DEFAULT_COMPANY_PROFILE },
      fleetConfig: { ...DEFAULT_FLEET_CONFIG },
      voicePreferences: { ...DEFAULT_VOICE_PREFS },
      teamInvitations: [],
      selectedIntegrations: ['tms-dispatch', 'gps-telematics'],
      isCompleted: false,
      emailVerified: false,
      lastSavedAt: null,
    });
  },

  canAccessStep: (step) => {
    const { completedSteps, isCompleted } = get();
    if (isCompleted || step === 'company') return true;
    if (step === 'success') return isCompleted;

    // Required steps must be completed in order before advancing
    const done = new Set(completedSteps);
    if (step === 'fleet') return done.has('company');
    if (step === 'voice-ai') return done.has('company') && done.has('fleet');
    if (step === 'team' || step === 'integrations' || step === 'review') {
      return done.has('company') && done.has('fleet') && done.has('voice-ai');
    }
    return true;
  },

  getEarliestIncompleteRoute: () => {
    const { completedSteps } = get();
    const done = new Set(completedSteps);
    for (const def of ONBOARDING_STEPS) {
      if (!done.has(def.id)) {
        return def.route;
      }
    }
    return '/onboarding/review';
  },
}));
