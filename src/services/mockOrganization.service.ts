import type {
  AdministrativeActionType,
  AdministrativeActivityEvent,
} from '@/types/organization.types';
import type { OrganizationMember } from '@/types/team.types';

export function redactSensitiveValue(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '[redacted]';
  // Redact email addresses partially (preserve domain context only)
  const emailRedacted = trimmed.replace(
    /([a-zA-Z0-9._%+-]{2})[a-zA-Z0-9._%+-]*@([a-zA-Z0-9.-]+)/g,
    '$1****@$2',
  );
  // Redact token-like or secret-like strings
  return emailRedacted.replace(
    /\b(sk-|pk_|xoxb-|ghp_|Bearer\s+)[A-Za-z0-9._-]+/gi,
    '[REDACTED_SECRET]',
  );
}

export function createAdminActivityEvent(params: {
  workspaceId: string;
  actorId: string;
  actorName: string;
  actionType: AdministrativeActionType;
  targetEntity: string;
  previousValueSummary: string;
  updatedValueSummary: string;
  outcome?: AdministrativeActivityEvent['outcome'];
}): AdministrativeActivityEvent {
  return {
    id: `AEV-${Date.now().toString().slice(-5)}-${Math.floor(Math.random() * 90 + 10)}`,
    workspaceId: params.workspaceId,
    actorId: params.actorId,
    actorName: params.actorName,
    actionType: params.actionType,
    targetEntity: redactSensitiveValue(params.targetEntity),
    timestampIso: new Date().toISOString(),
    previousValueSummary: redactSensitiveValue(params.previousValueSummary),
    updatedValueSummary: redactSensitiveValue(params.updatedValueSummary),
    outcome: params.outcome ?? 'Succeeded (Simulated)',
  };
}

const ALLOWED_LOGO_TYPES = new Set(['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp']);

export function validateLogoPreviewFile(file: { type: string; sizeBytes: number }): {
  valid: boolean;
  error?: string;
} {
  if (!ALLOWED_LOGO_TYPES.has(file.type)) {
    return {
      valid: false,
      error: 'Unsupported image format. Choose PNG, JPEG, SVG, or WebP for local preview.',
    };
  }
  if (file.sizeBytes > 1_572_864) {
    return {
      valid: false,
      error: 'Logo preview file must be 1.5 MB or smaller.',
    };
  }
  return { valid: true };
}

export function validateApprovalPolicyRule(params: {
  disallowSelfApproval: boolean;
  cannotBypassSafetyRestrictions: boolean;
}): { valid: boolean; error?: string } {
  if (!params.disallowSelfApproval) {
    return {
      valid: false,
      error:
        'Separation of duties requires self-approval to remain disabled on operational policies.',
    };
  }
  if (!params.cannotBypassSafetyRestrictions) {
    return {
      valid: false,
      error: 'Organization policies cannot bypass mandatory safety verification restrictions.',
    };
  }
  return { valid: true };
}

export function validateOwnershipTransfer(params: {
  members: ReadonlyArray<OrganizationMember>;
  fromMemberId: string;
  toMemberId: string;
}): { valid: boolean; error?: string; targetMember?: OrganizationMember } {
  if (params.fromMemberId === params.toMemberId) {
    return {
      valid: false,
      error: 'Select a different active member to receive simulated ownership.',
    };
  }
  const target = params.members.find((m) => m.id === params.toMemberId);
  if (!target) {
    return { valid: false, error: 'Target member not found in active workspace.' };
  }
  if (target.status !== 'Active') {
    return {
      valid: false,
      error: `Cannot transfer organization ownership to "${target.fullName}" while status is "${target.status}".`,
    };
  }
  return { valid: true, targetMember: target };
}
