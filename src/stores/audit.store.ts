import { create } from 'zustand';
import { INITIAL_AUDIT_EVENTS, INITIAL_AUDIT_GOVERNANCE } from '@/data/auditLogs.mock';
import { createAppendOnlyAuditEvent } from '@/services/audit.service';
import type {
  AuditEvent,
  AuditFilterPreset,
  AuditGovernanceSettings,
  AuditReviewNote,
} from '@/types/audit.types';

function cloneEvents(): AuditEvent[] {
  return INITIAL_AUDIT_EVENTS.map((e) => {
    const copy = {
      ...e,
      sanitizedMetadata: { ...e.sanitizedMetadata },
      beforeFields: e.beforeFields ? { ...e.beforeFields } : undefined,
      afterFields: e.afterFields ? { ...e.afterFields } : undefined,
    };
    Object.freeze(copy);
    Object.freeze(copy.sanitizedMetadata);
    return copy;
  });
}

function cloneGovernance(): AuditGovernanceSettings[] {
  return INITIAL_AUDIT_GOVERNANCE.map((g) => ({ ...g }));
}

const DEFAULT_PRESETS: ReadonlyArray<AuditFilterPreset> = [
  {
    id: 'PRESET-SEC',
    name: 'High-Severity Security & Denials',
    category: 'Security',
    outcome: 'All',
    severity: 'High',
    search: '',
  },
  {
    id: 'PRESET-FAIL',
    name: 'Failed Workflows & Calls',
    category: 'All',
    outcome: 'Failed',
    severity: 'All',
    search: '',
  },
  {
    id: 'PRESET-CORR',
    name: 'KA-01 Breakdown Chain (CORR-KA01-904)',
    category: 'All',
    outcome: 'All',
    severity: 'All',
    search: 'CORR-KA01-904',
  },
];

export interface AuditStoreState {
  /** Append-only log; existing event payloads cannot be mutated or deleted via store actions. */
  events: ReadonlyArray<AuditEvent>;
  reviewNotes: AuditReviewNote[];
  governanceSettings: AuditGovernanceSettings[];
  filterPresets: AuditFilterPreset[];

  recordAuditEvent: (
    draft: Omit<
      AuditEvent,
      'id' | 'eventTimestampIso' | 'eventTimestampLabel' | 'sanitizedMetadata'
    > & {
      rawMetadata?: Record<string, string | number | boolean | undefined>;
    },
  ) => { accepted: boolean; duplicateBlocked: boolean; event?: AuditEvent };

  addReviewNote: (params: {
    eventId: string;
    workspaceId: string;
    authorName: string;
    authorRole: string;
    note: string;
  }) => AuditReviewNote | null;

  updateGovernanceSettings: (workspaceId: string, patch: Partial<AuditGovernanceSettings>) => void;

  saveFilterPreset: (preset: Omit<AuditFilterPreset, 'id'>) => AuditFilterPreset;
  resetAuditStore: () => void;
}

export const useAuditStore = create<AuditStoreState>((set, get) => ({
  events: cloneEvents(),
  reviewNotes: [
    {
      id: 'REV-101',
      eventId: 'AUD-1011',
      workspaceId: 'ws-primary',
      authorName: 'Aravindhan R.',
      authorRole: 'Organization Owner',
      note: 'Verified expected RBAC denial on read-only Analyst role during shift handover.',
      createdTimestampLabel: '10:02 IST · Dec 18',
    },
  ],
  governanceSettings: cloneGovernance(),
  filterPresets: [...DEFAULT_PRESETS],

  recordAuditEvent: (draft) => {
    const res = createAppendOnlyAuditEvent(get().events, draft);
    if (!res.accepted || !res.event) return res;

    set((state) => ({
      events: [res.event!, ...state.events],
    }));
    return res;
  },

  addReviewNote: ({ eventId, workspaceId, authorName, authorRole, note }) => {
    const trimmed = note.trim();
    if (trimmed.length < 3) return null;
    const entry: AuditReviewNote = {
      id: `REV-${Date.now().toString().slice(-4)}`,
      eventId,
      workspaceId,
      authorName,
      authorRole,
      note: trimmed,
      createdTimestampLabel: 'Just now (Separate Review Record)',
    };
    set((state) => ({ reviewNotes: [entry, ...state.reviewNotes] }));
    return entry;
  },

  updateGovernanceSettings: (workspaceId, patch) => {
    set((state) => ({
      governanceSettings: state.governanceSettings.map((g) =>
        g.workspaceId === workspaceId ? { ...g, ...patch } : g,
      ),
    }));
  },

  saveFilterPreset: (preset) => {
    const created: AuditFilterPreset = {
      ...preset,
      id: `PRESET-${Date.now().toString().slice(-4)}`,
    };
    set((state) => ({
      filterPresets: [...state.filterPresets, created],
    }));
    return created;
  },

  resetAuditStore: () =>
    set({
      events: cloneEvents(),
      reviewNotes: [
        {
          id: 'REV-101',
          eventId: 'AUD-1011',
          workspaceId: 'ws-primary',
          authorName: 'Aravindhan R.',
          authorRole: 'Organization Owner',
          note: 'Verified expected RBAC denial on read-only Analyst role during shift handover.',
          createdTimestampLabel: '10:02 IST · Dec 18',
        },
      ],
      governanceSettings: cloneGovernance(),
      filterPresets: [...DEFAULT_PRESETS],
    }),
}));
