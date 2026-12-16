import { RESERVED_WORKSPACE_SLUGS } from '@/data/onboarding.mock';
import type { OnboardingDraftSnapshot, OnboardingStepRoute } from '@/types/onboarding.types';

export interface SlugCheckResult {
  slug: string;
  available: boolean;
  reason: string;
}

export interface WorkspaceCreateResult {
  workspaceId: string;
  workspaceSlug: string;
  createdAtIso: string;
  simulated: true;
}

export interface OnboardingService {
  slugifyCompanyName: (name: string) => string;
  checkSlugAvailability: (slug: string) => Promise<SlugCheckResult>;
  createWorkspace: (snapshot: OnboardingDraftSnapshot) => Promise<WorkspaceCreateResult>;
  resolvePostVerificationRoute: (
    snapshot: OnboardingDraftSnapshot,
  ) => OnboardingStepRoute | '/workspace-preview';
}

export const mockOnboardingService: OnboardingService = {
  slugifyCompanyName(name: string): string {
    return name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);
  },

  async checkSlugAvailability(slug: string): Promise<SlugCheckResult> {
    const normalized = slug.trim().toLowerCase();
    if (normalized.length < 3) {
      return {
        slug: normalized,
        available: false,
        reason: 'Slug must be at least 3 characters.',
      };
    }
    if (RESERVED_WORKSPACE_SLUGS.includes(normalized)) {
      return {
        slug: normalized,
        available: false,
        reason: `"${normalized}" is reserved in this simulated directory. Try "${normalized}-fleet".`,
      };
    }
    return {
      slug: normalized,
      available: true,
      reason: `"${normalized}" is available (simulated check).`,
    };
  },

  async createWorkspace(snapshot: OnboardingDraftSnapshot): Promise<WorkspaceCreateResult> {
    const slug = snapshot.companyProfile.workspaceSlug || 'fleet-workspace';
    return {
      workspaceId: `ws-sim-${slug}`,
      workspaceSlug: slug,
      createdAtIso: new Date().toISOString(),
      simulated: true,
    };
  },

  resolvePostVerificationRoute(
    snapshot: OnboardingDraftSnapshot,
  ): OnboardingStepRoute | '/workspace-preview' {
    if (snapshot.isCompleted) {
      return '/workspace-preview';
    }
    const completed = new Set(snapshot.completedSteps);
    if (!completed.has('company')) return '/onboarding/company';
    if (!completed.has('fleet')) return '/onboarding/fleet';
    if (!completed.has('voice-ai')) return '/onboarding/voice-ai';
    if (!completed.has('team')) return '/onboarding/team';
    if (!completed.has('integrations')) return '/onboarding/integrations';
    return '/onboarding/review';
  },
};
