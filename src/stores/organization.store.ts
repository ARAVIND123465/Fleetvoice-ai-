import { create } from 'zustand';
import {
  INITIAL_ADMIN_ACTIVITY_EVENTS,
  INITIAL_APPROVAL_POLICIES,
  INITIAL_ORG_SETTINGS,
  INITIAL_WORKSPACE_SETTINGS,
} from '@/data/administration.mock';
import type { ApprovalPolicyFormValues } from '@/schemas/approvalPolicy.schema';
import type {
  OrganizationProfileSettingsValues,
  VoiceAIDefaultsValues,
  WorkspaceSettingsValues,
} from '@/schemas/organization.schema';
import {
  createAdminActivityEvent,
  validateApprovalPolicyRule,
} from '@/services/mockOrganization.service';
import type {
  AdministrativeActionType,
  AdministrativeActivityEvent,
  OrganizationSettings,
  OwnershipTransferPreview,
  WorkspaceSettings,
} from '@/types/organization.types';
import type { ApprovalPolicy, ApprovalStage } from '@/types/settings.types';
import { useAuditStore } from './audit.store';
import { useOnboardingStore } from './onboarding.store';
import { useWorkspaceStore } from './workspace.store';

function cloneOrgSettings(): OrganizationSettings[] {
  return INITIAL_ORG_SETTINGS.map((o) => ({
    ...o,
    voiceAIDefaults: {
      ...o.voiceAIDefaults,
      enabledLanguages: [...o.voiceAIDefaults.enabledLanguages],
    },
  }));
}

function cloneWorkspaceSettings(): WorkspaceSettings[] {
  return INITIAL_WORKSPACE_SETTINGS.map((w) => ({ ...w }));
}

function clonePolicies(): ApprovalPolicy[] {
  return INITIAL_APPROVAL_POLICIES.map((p) => ({
    ...p,
    stages: p.stages.map((s) => ({ ...s })),
  }));
}

function cloneEvents(): AdministrativeActivityEvent[] {
  return INITIAL_ADMIN_ACTIVITY_EVENTS.map((e) => ({ ...e }));
}

export interface OrganizationStoreState {
  orgSettings: OrganizationSettings[];
  workspaceSettings: WorkspaceSettings[];
  approvalPolicies: ApprovalPolicy[];
  activityEvents: AdministrativeActivityEvent[];
  ownershipTransfers: OwnershipTransferPreview[];

  recordAdminActivity: (params: {
    workspaceId: string;
    actorId: string;
    actorName: string;
    actionType: AdministrativeActionType;
    targetEntity: string;
    previousValueSummary: string;
    updatedValueSummary: string;
    outcome?: AdministrativeActivityEvent['outcome'];
  }) => void;

  syncFromOnboardingOrg: () => void;

  updateOrganizationSettings: (
    workspaceId: string,
    values: OrganizationProfileSettingsValues,
    actorName: string,
    logoPatch?: { logoPreviewDataUrl: string | null; logoFileName: string | null },
  ) => void;

  updateVoiceAIDefaults: (
    workspaceId: string,
    values: VoiceAIDefaultsValues,
    actorName: string,
  ) => void;

  updateWorkspaceSettings: (
    workspaceId: string,
    values: WorkspaceSettingsValues,
    actorName: string,
  ) => void;

  createApprovalPolicy: (
    workspaceId: string,
    values: ApprovalPolicyFormValues,
    roleNameById: ReadonlyMap<string, string>,
    actorName: string,
  ) => { ok: boolean; policy?: ApprovalPolicy; error?: string };

  toggleApprovalPolicyStatus: (policyId: string, actorName: string) => void;
  recordOwnershipTransfer: (entry: OwnershipTransferPreview) => void;
  resetOrganizationStore: () => void;
}

export const useOrganizationStore = create<OrganizationStoreState>((set, get) => ({
  orgSettings: cloneOrgSettings(),
  workspaceSettings: cloneWorkspaceSettings(),
  approvalPolicies: clonePolicies(),
  activityEvents: cloneEvents(),
  ownershipTransfers: [],

  recordAdminActivity: (params) => {
    const evt = createAdminActivityEvent(params);
    set((state) => ({
      activityEvents: [evt, ...state.activityEvents].slice(0, 80),
    }));

    useAuditStore.getState().recordAuditEvent({
      workspaceId: params.workspaceId,
      organizationId: `ORG-${params.workspaceId.toUpperCase()}`,
      actorId: params.actorId,
      actorType: 'Human user',
      actorDisplayName: params.actorName,
      actorRole: 'Organization Administrator',
      eventCategory: 'Organization Administration',
      actionType: params.actionType,
      moduleLabel: 'Organization Administration',
      targetEntityType: 'OrganizationEntity',
      targetEntityId: params.targetEntity,
      eventSource: 'Organization Settings & Team UI',
      outcome: params.outcome === 'Blocked by Guardrail' ? 'Denied' : 'Succeeded',
      severity: params.outcome === 'Blocked by Guardrail' ? 'High' : 'Info',
      previousValueSummary: params.previousValueSummary,
      updatedValueSummary: params.updatedValueSummary,
      correlationId: `CORR-ADM-${evt.id}`,
      idempotencyKey: `idem-${evt.id}`,
    });
  },

  syncFromOnboardingOrg: () => {
    const ob = useOnboardingStore.getState();
    const companyName = ob.companyProfile.companyName?.trim();
    if (!companyName) return;

    set((state) => ({
      orgSettings: state.orgSettings.map((o) =>
        o.workspaceId !== 'ws-primary'
          ? o
          : {
              ...o,
              organizationName: companyName,
              workspaceDisplayName:
                ob.companyProfile.workspaceName?.trim() || o.workspaceDisplayName,
              workspaceSlug: ob.companyProfile.workspaceSlug?.trim() || o.workspaceSlug,
              industry: ob.companyProfile.industryType || o.industry,
              companySize: ob.companyProfile.companySize || o.companySize,
              city: ob.companyProfile.city || o.city,
              state: ob.companyProfile.state || o.state,
              country: ob.companyProfile.country || o.country,
              timeZone: ob.companyProfile.timeZone || o.timeZone,
            },
      ),
    }));
  },

  updateOrganizationSettings: (workspaceId, values, actorName, logoPatch) => {
    const prev = get().orgSettings.find((o) => o.workspaceId === workspaceId);
    set((state) => ({
      orgSettings: state.orgSettings.map((o) =>
        o.workspaceId === workspaceId
          ? {
              ...o,
              ...values,
              logoPreviewDataUrl: logoPatch ? logoPatch.logoPreviewDataUrl : o.logoPreviewDataUrl,
              logoFileName: logoPatch ? logoPatch.logoFileName : o.logoFileName,
            }
          : o,
      ),
    }));

    // Keep workspace switcher aligned for this single workspace only
    useWorkspaceStore.setState((wsState) => ({
      workspaces: wsState.workspaces.map((w) =>
        w.id === workspaceId
          ? {
              ...w,
              organizationName: values.organizationName,
              workspaceName: values.workspaceDisplayName,
              workspaceSlug: values.workspaceSlug,
              defaultLanguage: values.defaultLanguage,
            }
          : w,
      ),
    }));

    get().recordAdminActivity({
      workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'organization.settings_changed',
      targetEntity: values.organizationName,
      previousValueSummary: prev
        ? `${prev.organizationName} (${prev.workspaceSlug})`
        : 'Previous profile',
      updatedValueSummary: `${values.organizationName} (${values.workspaceSlug}) · ${values.defaultLanguage}`,
    });
  },

  updateVoiceAIDefaults: (workspaceId, values, actorName) => {
    set((state) => ({
      orgSettings: state.orgSettings.map((o) =>
        o.workspaceId === workspaceId ? { ...o, voiceAIDefaults: { ...values } } : o,
      ),
    }));

    get().recordAdminActivity({
      workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'organization.settings_changed',
      targetEntity: 'Voice AI Organization Defaults',
      previousValueSummary: 'Previous Voice AI default settings',
      updatedValueSummary: `Default: ${values.defaultLanguage} · Limit: ${values.defaultCallDurationLimitMinutes}m · Approval required: ${values.requireApprovalForSensitiveActions}`,
    });
  },

  updateWorkspaceSettings: (workspaceId, values, actorName) => {
    const prev = get().workspaceSettings.find((w) => w.workspaceId === workspaceId);
    set((state) => ({
      workspaceSettings: state.workspaceSettings.map((w) =>
        w.workspaceId === workspaceId ? { ...w, ...values } : w,
      ),
    }));

    useWorkspaceStore.setState((wsState) => ({
      workspaces: wsState.workspaces.map((w) =>
        w.id === workspaceId
          ? {
              ...w,
              workspaceName: values.workspaceName,
              defaultLanguage: values.defaultLanguage,
              region: `${values.defaultOperationalRegion} · IST`,
            }
          : w,
      ),
    }));

    get().recordAdminActivity({
      workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'organization.settings_changed',
      targetEntity: `Workspace Preferences · ${values.workspaceName}`,
      previousValueSummary: prev
        ? `${prev.dateFormat} · ${prev.currencyPreference}`
        : 'Previous preferences',
      updatedValueSummary: `${values.dateFormat} · ${values.weightUnit}/${values.distanceUnit} · ${values.currencyPreference}`,
    });
  },

  createApprovalPolicy: (workspaceId, values, roleNameById, actorName) => {
    const check = validateApprovalPolicyRule({
      disallowSelfApproval: values.disallowSelfApproval,
      cannotBypassSafetyRestrictions: values.cannotBypassSafetyRestrictions,
    });
    if (!check.valid) {
      return { ok: false, error: check.error };
    }

    const stages: ApprovalStage[] = [
      {
        stageOrder: 1,
        stageLabel: 'Primary Authorization Stage',
        approverRoleId: values.primaryApproverRoleId,
        approverRoleName:
          roleNameById.get(values.primaryApproverRoleId) ?? values.primaryApproverRoleId,
        timeoutMinutes: values.timeoutMinutes,
      },
    ];

    if (values.mode === 'Multi-stage' && values.secondaryApproverRoleId) {
      stages.push({
        stageOrder: 2,
        stageLabel: 'Secondary Escalation Verification',
        approverRoleId: values.secondaryApproverRoleId,
        approverRoleName:
          roleNameById.get(values.secondaryApproverRoleId) ?? values.secondaryApproverRoleId,
        timeoutMinutes: values.timeoutMinutes * 2,
      });
    }

    const policy: ApprovalPolicy = {
      id: `POL-${Date.now().toString().slice(-4)}`,
      workspaceId,
      policyName: values.policyName,
      actionCategory: values.actionCategory,
      mode: values.mode,
      stages,
      applicableRegion: values.applicableRegion,
      applicableDepartmentId: values.applicableDepartmentId,
      thresholdAmountLabel: values.thresholdAmountLabel,
      timeoutMinutes: values.timeoutMinutes,
      escalationRoleName: values.escalationRoleName,
      disallowSelfApproval: true,
      cannotBypassSafetyRestrictions: true,
      status: 'Active',
    };

    set((state) => ({
      approvalPolicies: [policy, ...state.approvalPolicies],
    }));

    get().recordAdminActivity({
      workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'approval_policy.updated',
      targetEntity: `${policy.id} · ${policy.policyName}`,
      previousValueSummary: 'None',
      updatedValueSummary: `${policy.mode} · ${policy.actionCategory} · No self-approval`,
    });

    return { ok: true, policy };
  },

  toggleApprovalPolicyStatus: (policyId, actorName) => {
    const target = get().approvalPolicies.find((p) => p.id === policyId);
    if (!target) return;
    const nextStatus = target.status === 'Active' ? 'Paused' : 'Active';

    set((state) => ({
      approvalPolicies: state.approvalPolicies.map((p) =>
        p.id === policyId ? { ...p, status: nextStatus } : p,
      ),
    }));

    get().recordAdminActivity({
      workspaceId: target.workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'approval_policy.updated',
      targetEntity: `${target.id} · ${target.policyName}`,
      previousValueSummary: `Status: ${target.status}`,
      updatedValueSummary: `Status: ${nextStatus}`,
    });
  },

  recordOwnershipTransfer: (entry) => {
    set((state) => ({
      ownershipTransfers: [entry, ...state.ownershipTransfers],
    }));

    get().recordAdminActivity({
      workspaceId: entry.workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName: entry.fromMemberName,
      actionType: 'ownership.transfer_simulated',
      targetEntity: `${entry.fromMemberName} -> ${entry.toMemberName}`,
      previousValueSummary: `Owner: ${entry.fromMemberName}`,
      updatedValueSummary: `Simulated Transfer Owner: ${entry.toMemberName}`,
    });
  },

  resetOrganizationStore: () =>
    set({
      orgSettings: cloneOrgSettings(),
      workspaceSettings: cloneWorkspaceSettings(),
      approvalPolicies: clonePolicies(),
      activityEvents: cloneEvents(),
      ownershipTransfers: [],
    }),
}));
