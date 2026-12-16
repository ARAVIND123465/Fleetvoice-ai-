export interface ComparisonRow {
  feature: string;
  starter: string;
  professional: string;
  enterprise: string;
}

export const PRICING_COMPARISON_ROWS: ReadonlyArray<ComparisonRow> = [
  {
    feature: 'Voice agent workflows',
    starter: 'Check-ins or ETA updates',
    professional: 'Breakdowns, delays & warehouse',
    enterprise: 'Custom multi-region workflows',
  },
  {
    feature: 'Supported languages',
    starter: 'Any 2 languages',
    professional: 'English, Tamil, Hindi, Kannada',
    enterprise: 'All 4 + custom dialect tuning',
  },
  {
    feature: 'Organization workspace',
    starter: 'Single dispatch team',
    professional: 'Multi-depot role access',
    enterprise: 'Multi-org & approval policies',
  },
  {
    feature: 'Logistics integrations',
    starter: 'Webhooks & email summaries',
    professional: 'TMS, telematics & WMS APIs',
    enterprise: 'Custom ERP, CRM & MCP bridges',
  },
  {
    feature: 'Human escalation & approval',
    starter: 'Email / webhook handoff',
    professional: 'Dispatcher approval queue',
    enterprise: 'Custom escalation playbooks',
  },
  {
    feature: 'Support & onboarding',
    starter: 'Standard email support',
    professional: 'Guided workflow onboarding',
    enterprise: 'Dedicated engineering support',
  },
];

export const PRICING_FAQ_ITEMS: ReadonlyArray<{ id: string; question: string; answer: string }> = [
  {
    id: 'how-billing-works',
    question: 'How does usage-based billing work?',
    answer:
      'Pricing scales with monthly voice call volume, workflow complexity and the number of connected fleet systems. Exact commercial terms are scoped during a demo.',
  },
  {
    id: 'custom-tiers',
    question: 'Why do all plans show Custom pricing?',
    answer:
      'Fleet sizes, call lengths and TMS or telematics integration requirements vary widely across operators, so every deployment is quoted directly without generic tier lock-in.',
  },
  {
    id: 'start-small',
    question: 'Can we start with one workflow before expanding?',
    answer:
      'Yes. Most teams begin with Starter on a single corridor or check-in workflow and add breakdown coordination or warehouse workflows later.',
  },
];
