import type {
  AgentKnowledgeMapping,
  ChunkingConfiguration,
  EmbeddingConfiguration,
  KnowledgeBase,
  KnowledgeCategory,
  KnowledgeGap,
  KnowledgeSource,
  KnowledgeSourceType,
  RetrievalConfiguration,
  VectorIndexConfiguration,
} from '@/types/knowledgeBase.types';

export const DEFAULT_CHUNKING_CONFIG: ChunkingConfiguration = {
  strategy: 'Section-based chunking',
  chunkSizeChars: 800,
  chunkOverlapChars: 120,
  preserveSectionHeadings: true,
  preserveDocumentMetadata: true,
  languagePreference: 'English',
};

export const DEFAULT_EMBEDDING_CONFIG: EmbeddingConfiguration = {
  provider: 'Google Gemini',
  modelIdentifier: 'text-embedding-004 (Planned)',
  dimensionPlaceholder: 768,
  statusLabel: 'Planned Integration (No Keys Required)',
};

export const DEFAULT_VECTOR_INDEX_CONFIG: VectorIndexConfiguration = {
  vectorDatabase: 'PostgreSQL with pgvector',
  indexName: 'fv_ops_kb_index_preview',
  indexingStrategy: 'HNSW Balanced (Planned)',
  similarityMetric: 'Cosine (Preview)',
  metadataFilteringEnabled: true,
};

function makeRetrievalConfig(category: KnowledgeCategory): RetrievalConfiguration {
  return {
    topK: 4,
    minRelevanceThreshold: 0.35,
    maxContextSizeChars: 3200,
    searchStrategy: 'Keyword search',
    metadataFilters: ['corridorTag', 'department'],
    languageFilters: ['English', 'Tamil', 'Hindi', 'Kannada'],
    categoryFilters: [category],
    publishedOnly: true,
    requireCitations: true,
    fallbackBehavior: 'Insufficient information human review',
  };
}

function makeKb(params: {
  id: string;
  workspaceId: string;
  name: string;
  description: string;
  category: KnowledgeCategory;
  owner: string;
  connectedAgentIds: string[];
  linkedLegacySourceIds?: string[];
  sourceTypes?: KnowledgeSourceType[];
  publicationStatus?: KnowledgeBase['publicationStatus'];
}): KnowledgeBase {
  return {
    id: params.id,
    workspaceId: params.workspaceId,
    name: params.name,
    description: params.description,
    category: params.category,
    primaryLanguage: 'English',
    supportedLanguages: ['English', 'Tamil', 'Hindi', 'Kannada'],
    owner: params.owner,
    accessPreference: 'Managers & Dispatchers',
    requireDocumentReview: true,
    publicationStatus: params.publicationStatus ?? 'Published',
    sourceTypes: params.sourceTypes ?? [
      'Standard Operating Procedure',
      'PDF Document',
      'FAQ Collection',
    ],
    linkedLegacySourceIds: params.linkedLegacySourceIds ?? [],
    connectedAgentIds: params.connectedAgentIds,
    lastUpdated: 'Dec 18, 2026',
    chunkingConfig: { ...DEFAULT_CHUNKING_CONFIG },
    embeddingConfig: { ...DEFAULT_EMBEDDING_CONFIG },
    vectorIndexConfig: {
      ...DEFAULT_VECTOR_INDEX_CONFIG,
      indexName: `${params.id.toLowerCase().replace(/[^a-z0-9]/g, '_')}_preview`,
    },
    retrievalConfig: makeRetrievalConfig(params.category),
    governance: {
      workspaceAccessScope: 'Active Workspace Only',
      viewerRoles: [
        'Organization Owner',
        'Organization Admin',
        'Operations Manager',
        'Dispatcher',
        'Viewer',
      ],
      editorRoles: ['Organization Owner', 'Organization Admin', 'Operations Manager'],
      reviewerRoles: ['Organization Owner', 'Operations Manager', 'Fleet Manager'],
      publisherRoles: ['Organization Owner', 'Organization Admin'],
      permittedAgentIds: params.connectedAgentIds,
      permittedCategories: [params.category],
      reviewCycleDays: 90,
      autoFlagPromptInjection: true,
    },
  };
}

export const INITIAL_KNOWLEDGE_BASES: ReadonlyArray<KnowledgeBase> = [
  makeKb({
    id: 'KB-101',
    workspaceId: 'ws-primary',
    name: 'Fleet Operations SOPs',
    description:
      'Core dispatch check-in windows, shift handover checklists, and regional hub protocols.',
    category: 'Fleet Operations SOPs',
    owner: 'Aravindhan R.',
    connectedAgentIds: ['agt-checkin-02'],
    linkedLegacySourceIds: ['kb-driver-sop-02'],
  }),
  makeKb({
    id: 'KB-102',
    workspaceId: 'ws-primary',
    name: 'Driver Safety Guidelines',
    description:
      'Mandatory highway stoppage verification, reflective hazard placement, and driver safety first rules.',
    category: 'Driver Safety Guidelines',
    owner: 'Deepak K.',
    connectedAgentIds: ['agt-breakdown-01', 'agt-checkin-02'],
    linkedLegacySourceIds: ['kb-policy-01'],
  }),
  makeKb({
    id: 'KB-103',
    workspaceId: 'ws-primary',
    name: 'Vehicle Breakdown Recovery',
    description:
      'NH-44 & NH-48 roadside breakdown recovery procedures, standby swaps, and dispatcher approval gates.',
    category: 'Vehicle Breakdown Recovery',
    owner: 'Aravindhan R.',
    connectedAgentIds: ['agt-breakdown-01'],
    linkedLegacySourceIds: ['kb-breakdown-03'],
  }),
  makeKb({
    id: 'KB-104',
    workspaceId: 'ws-primary',
    name: 'Shipment Management Policies',
    description:
      'SLA windows, cargo classification rules, temperature thresholds, and high-value transit controls.',
    category: 'Shipment Management Policies',
    owner: 'Priya N.',
    connectedAgentIds: ['agt-eta-04'],
    linkedLegacySourceIds: ['kb-shipment-04'],
  }),
  makeKb({
    id: 'KB-105',
    workspaceId: 'ws-primary',
    name: 'Warehouse Procedures',
    description:
      'Gate B dock dwell escalation rules, pallet staging guidelines, and yard bay reassignment steps.',
    category: 'Warehouse Procedures',
    owner: 'Meena S.',
    connectedAgentIds: ['agt-depot-03'],
    linkedLegacySourceIds: ['kb-warehouse-05'],
  }),
  makeKb({
    id: 'KB-106',
    workspaceId: 'ws-primary',
    name: 'Customer Support Policies',
    description:
      'Outbound ETA revision limits, customer notification wording, and supervisor override thresholds.',
    category: 'Customer Support Policies',
    owner: 'Priya N.',
    connectedAgentIds: ['agt-eta-04'],
    linkedLegacySourceIds: ['kb-customer-06'],
  }),
  makeKb({
    id: 'KB-107',
    workspaceId: 'ws-primary',
    name: 'Delivery Confirmation Procedures',
    description:
      'POD validation checklist, short-receipt exception logging, and receiver sign-off protocols.',
    category: 'Delivery Confirmation Procedures',
    owner: 'Meena S.',
    connectedAgentIds: ['agt-eta-04'],
  }),
  makeKb({
    id: 'KB-108',
    workspaceId: 'ws-primary',
    name: 'Incident Escalation Policies',
    description:
      'Severity matrix, unresolved call fallback rules, and mandatory human escalation SLAs.',
    category: 'Incident Escalation Policies',
    owner: 'Deepak K.',
    connectedAgentIds: ['agt-breakdown-01', 'agt-eta-04'],
    linkedLegacySourceIds: ['kb-escalation-07'],
  }),
  makeKb({
    id: 'KB-109',
    workspaceId: 'ws-primary',
    name: 'Vehicle Maintenance Guidelines',
    description:
      'Preventive odometer service intervals, axle inspections, and workshop release sign-offs.',
    category: 'Vehicle Maintenance Guidelines',
    owner: 'Aravindhan R.',
    connectedAgentIds: [],
    publicationStatus: 'Draft',
  }),
  makeKb({
    id: 'KB-110',
    workspaceId: 'ws-primary',
    name: 'Freight Booking Policies',
    description:
      'Carrier qualification rules, toll & detention fee structures, and rate card exceptions.',
    category: 'Freight Booking Policies',
    owner: 'Priya N.',
    connectedAgentIds: [],
  }),
  makeKb({
    id: 'KB-111',
    workspaceId: 'ws-primary',
    name: 'Company General Knowledge',
    description:
      'Depot directory, shift desk phone trees, and regional holiday logistics advisories.',
    category: 'Company General Knowledge',
    owner: 'Meena S.',
    connectedAgentIds: ['agt-checkin-02'],
  }),
  makeKb({
    id: 'KB-201',
    workspaceId: 'ws-west-freight',
    name: 'West Hub Freight & Linehaul SOPs',
    description: 'Pune–Mumbai–Nashik corridor linehaul check-in and toll documentation rules.',
    category: 'Freight Booking Policies',
    owner: 'Sanjay P.',
    connectedAgentIds: ['agt-west-01'],
  }),
  makeKb({
    id: 'KB-301',
    workspaceId: 'ws-coldchain',
    name: 'Kerala Cold-Chain Reefer Safety Manual',
    description: 'Thermal excursion response playbooks (+2C limit) and chilled cross-dock SOPs.',
    category: 'Driver Safety Guidelines',
    owner: 'Lakshmi V.',
    connectedAgentIds: ['agt-cold-01'],
  }),
];

export const KNOWLEDGE_SOURCE_CARDS: ReadonlyArray<{
  type: KnowledgeSourceType;
  badge: string;
  description: string;
  isPreviewOnly: boolean;
}> = [
  {
    type: 'PDF Document',
    badge: 'Simulated Upload',
    description:
      'Policy manuals & signed SOP handbooks (10 MB frontend memory limit, bundled preview extraction).',
    isPreviewOnly: true,
  },
  {
    type: 'DOCX Document',
    badge: 'Simulated Upload',
    description: 'Editable depot operational procedures with section heading preservation.',
    isPreviewOnly: true,
  },
  {
    type: 'TXT File',
    badge: 'Local Memory',
    description: 'Plain-text safety checklists and quick dispatcher scripts.',
    isPreviewOnly: false,
  },
  {
    type: 'Markdown File',
    badge: 'Structured Text',
    description: 'Structured Markdown playbooks with clean section-based splitting.',
    isPreviewOnly: false,
  },
  {
    type: 'CSV File',
    badge: 'Structured Table',
    description: 'Depot dock schedules, hub codes, and corridor contact directories.',
    isPreviewOnly: true,
  },
  {
    type: 'Manual Text Entry',
    badge: 'Direct Editor',
    description: 'Author policy drafts directly in browser memory before submitting for review.',
    isPreviewOnly: false,
  },
  {
    type: 'FAQ Collection',
    badge: 'Q&A Registry',
    description: 'Approved multilingual Q&A pairs for consistent voice agent responses.',
    isPreviewOnly: false,
  },
  {
    type: 'Website URL Preview',
    badge: 'Config Preview Only',
    description:
      'Planned public carrier portal reference. Does not crawl external websites in frontend mode.',
    isPreviewOnly: true,
  },
  {
    type: 'Internal Policy Document',
    badge: 'Governed Policy',
    description: 'Mandatory compliance & human-approval escalation mandates.',
    isPreviewOnly: false,
  },
  {
    type: 'Standard Operating Procedure',
    badge: 'Step-by-Step SOP',
    description: 'Sequential emergency, dock dwell, and delivery verification workflows.',
    isPreviewOnly: false,
  },
];

export const INITIAL_KNOWLEDGE_SOURCES: ReadonlyArray<KnowledgeSource> = [
  {
    id: 'SRC-101',
    knowledgeBaseId: 'KB-103',
    sourceType: 'Standard Operating Procedure',
    label: 'NH-44 Breakdown Recovery Handbook (PDF Fixture)',
    locationOrNote: 'Bundled demo fixture · No remote cloud storage',
    isSimulationPreviewOnly: true,
    lastSyncedLabel: 'Dec 18, 2026',
  },
  {
    id: 'SRC-102',
    knowledgeBaseId: 'KB-106',
    sourceType: 'Website URL Preview',
    label: 'Carrier SLA Advisory Portal Reference (Preview)',
    locationOrNote: 'https://carrier-portal.example/sla-policy (Not crawled)',
    isSimulationPreviewOnly: true,
    lastSyncedLabel: 'Preview config only',
  },
];

export const INITIAL_AGENT_KNOWLEDGE_MAPPINGS: ReadonlyArray<AgentKnowledgeMapping> = [
  {
    agentId: 'agt-breakdown-01',
    workspaceId: 'ws-primary',
    attachedKnowledgeBaseIds: ['KB-102', 'KB-103', 'KB-108'],
    retrievalPriority: 1,
    permittedCategories: [
      'Driver Safety Guidelines',
      'Vehicle Breakdown Recovery',
      'Incident Escalation Policies',
    ],
    preferredLanguage: 'Tamil',
    requireCitations: true,
    publishedOnly: true,
  },
  {
    agentId: 'agt-depot-03',
    workspaceId: 'ws-primary',
    attachedKnowledgeBaseIds: ['KB-105', 'KB-107'],
    retrievalPriority: 2,
    permittedCategories: ['Warehouse Procedures', 'Delivery Confirmation Procedures'],
    preferredLanguage: 'Hindi',
    requireCitations: true,
    publishedOnly: true,
  },
  {
    agentId: 'agt-eta-04',
    workspaceId: 'ws-primary',
    attachedKnowledgeBaseIds: ['KB-106', 'KB-104', 'KB-107'],
    retrievalPriority: 1,
    permittedCategories: [
      'Customer Support Policies',
      'Shipment Management Policies',
      'Delivery Confirmation Procedures',
    ],
    preferredLanguage: 'English',
    requireCitations: true,
    publishedOnly: true,
  },
  {
    agentId: 'agt-checkin-02',
    workspaceId: 'ws-primary',
    attachedKnowledgeBaseIds: ['KB-101', 'KB-102', 'KB-111'],
    retrievalPriority: 2,
    permittedCategories: [
      'Fleet Operations SOPs',
      'Driver Safety Guidelines',
      'Company General Knowledge',
    ],
    preferredLanguage: 'Kannada',
    requireCitations: true,
    publishedOnly: true,
  },
  {
    agentId: 'agt-west-01',
    workspaceId: 'ws-west-freight',
    attachedKnowledgeBaseIds: ['KB-201'],
    retrievalPriority: 1,
    permittedCategories: ['Freight Booking Policies'],
    preferredLanguage: 'Hindi',
    requireCitations: true,
    publishedOnly: true,
  },
  {
    agentId: 'agt-cold-01',
    workspaceId: 'ws-coldchain',
    attachedKnowledgeBaseIds: ['KB-301'],
    retrievalPriority: 1,
    permittedCategories: ['Driver Safety Guidelines'],
    preferredLanguage: 'English',
    requireCitations: true,
    publishedOnly: true,
  },
];

export const INITIAL_KNOWLEDGE_GAPS: ReadonlyArray<KnowledgeGap> = [
  {
    id: 'GAP-501',
    workspaceId: 'ws-primary',
    question:
      'What is the overnight reefers shore-power plugin procedure at Chennai Ennore port gate?',
    missingTopic: 'Port Gate Reefer Shore-Power Protocol',
    relatedAgentId: 'agt-breakdown-01',
    relatedAgentName: 'FleetVoice Breakdown Agent',
    relatedConversationId: 'CONV-704',
    suggestedCategory: 'Warehouse Procedures',
    assignedOwner: 'Meena S.',
    status: 'Open',
    reportedAt: 'Today, 11:20 IST',
  },
  {
    id: 'GAP-502',
    workspaceId: 'ws-primary',
    question:
      'What alternate hill route is approved for GVW > 16T trucks during Nilgiri monsoon closure?',
    missingTopic: 'Monsoon GVW Hill Diversion Rules',
    relatedAgentId: 'agt-eta-04',
    relatedAgentName: 'FleetVoice ETA Coordinator',
    relatedConversationId: 'CONV-709',
    suggestedCategory: 'Shipment Management Policies',
    assignedOwner: 'Aravindhan R.',
    status: 'Open',
    reportedAt: 'Yesterday, 17:45 IST',
  },
  {
    id: 'GAP-503',
    workspaceId: 'ws-west-freight',
    question: 'Does JNPT empty container drop slot allow 2-hour grace without demurrage waiver?',
    missingTopic: 'JNPT Container Grace Window Policy',
    relatedAgentId: 'agt-west-01',
    relatedAgentName: 'FleetVoice West Freight Agent',
    relatedConversationId: 'CONV-812',
    suggestedCategory: 'Freight Booking Policies',
    assignedOwner: 'Sanjay P.',
    status: 'Open',
    reportedAt: 'Dec 16, 2026',
  },
];
