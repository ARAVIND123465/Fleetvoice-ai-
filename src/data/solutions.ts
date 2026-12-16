export interface IndustrySolutionItem {
  id: string;
  anchorId: string;
  title: string;
  problem: string;
  solution: string;
  capabilities: ReadonlyArray<{ label: string; to: string }>;
  scenarioTitle: string;
  scenarioDetail: string;
}

export const INDUSTRY_SOLUTIONS: ReadonlyArray<IndustrySolutionItem> = [
  {
    id: 'fleet-operators',
    anchorId: 'fleet-operators',
    title: 'Fleet operators',
    problem:
      'Dispatchers spend hours calling drivers for routine location check-ins and chasing breakdown updates manually across language barriers.',
    solution:
      'FleetVoice AI runs scheduled outbound check-ins and handles inbound breakdown reports, logging verified vehicle status directly to dispatch.',
    capabilities: [
      { label: 'Voice AI Agents', to: '/product/voice-agents' },
      { label: 'Exception Management', to: '/product/exception-management' },
    ],
    scenarioTitle: 'Simulated scenario · Highway breakdown triage',
    scenarioDetail:
      'When truck KA-01 stops on NH-44, the agent verifies the driver in Tamil, logs incident #SIM-402, and queues Salem depot recovery for dispatcher approval.',
  },
  {
    id: 'transportation',
    anchorId: 'transportation',
    title: 'Transportation companies',
    problem:
      'Multi-lane carriers juggle hundreds of shipments daily where delayed updates cause missed delivery appointments and high inbound support volume.',
    solution:
      'Automated exception workflows detect ETA slippage early, confirm root causes with drivers, and update customers proactively.',
    capabilities: [
      { label: 'Workflow Automation', to: '/product/automation' },
      { label: 'Fleet Intelligence', to: '/product/fleet-intelligence' },
    ],
    scenarioTitle: 'Simulated scenario · Corridor delay coordination',
    scenarioDetail:
      'A 35-minute toll delay on TN-09 triggers a call to confirm road status, patches the TMS ETA, and confirms receiver availability for 5:30 PM.',
  },
  {
    id: 'freight-cargo',
    anchorId: 'freight-cargo',
    title: 'Freight and cargo businesses',
    problem:
      'Long-haul freight relays break down when intermediate depots or partner carriers miss handoff timings without timely phone confirmation.',
    solution:
      'Voice agents coordinate relay arrival times across hubs, verify shipment IDs, and escalate cost-impacting changes for dispatcher sign-off.',
    capabilities: [
      { label: 'Exception Management', to: '/product/exception-management' },
      { label: 'Conversation Intelligence', to: '/product/conversations' },
    ],
    scenarioTitle: 'Simulated scenario · Linehaul relay handoff',
    scenarioDetail:
      'An inbound relay delay triggers a depot notification call in Hindi, preserving the outbound dock transfer slot without manual back-and-forth.',
  },
  {
    id: 'warehouse',
    anchorId: 'warehouse',
    title: 'Warehouse operations',
    problem:
      'Unexpected truck arrivals and long gate queues create dock bottlenecks while dispatchers wait on hold to confirm bay assignments.',
    solution:
      'FleetVoice AI phones receiving docks to confirm late arrivals, reassign dock bays, and log yard detention timestamps automatically.',
    capabilities: [
      { label: 'Voice AI Agents', to: '/product/voice-agents' },
      { label: 'Workflow Automation', to: '/product/automation' },
    ],
    scenarioTitle: 'Simulated scenario · Gate dwell resolution',
    scenarioDetail:
      'After MH-12 waits 45 minutes at Gate B, the agent calls the dock supervisor, secures Bay 4, and notifies the driver to pull forward.',
  },
  {
    id: 'last-mile',
    anchorId: 'last-mile',
    title: 'Last-mile delivery',
    problem:
      'Failed deliveries and locked gates force costly re-attempts when customers cannot be reached quickly in their preferred language.',
    solution:
      'Multilingual voice calls confirm delivery windows ahead of arrival and rebook failed attempts on the spot.',
    capabilities: [
      { label: 'Voice AI Agents', to: '/product/voice-agents' },
      { label: 'Conversation Intelligence', to: '/product/conversations' },
    ],
    scenarioTitle: 'Simulated scenario · Same-call slot reschedule',
    scenarioDetail:
      'When a receiver gate is closed, the agent calls the contact in Kannada or English and books a confirmed 9:00 AM next-day slot.',
  },
  {
    id: 'cold-chain',
    anchorId: 'cold-chain',
    title: 'Cold-chain logistics',
    problem:
      'Reefer stops and delayed unloading windows put temperature-sensitive loads at risk if dispatchers are not alerted immediately.',
    solution:
      'High-priority exception triggers phone drivers within minutes of an alert, verify reefer status, and escalate immediately for priority recovery.',
    capabilities: [
      { label: 'Fleet Intelligence', to: '/product/fleet-intelligence' },
      { label: 'Exception Management', to: '/product/exception-management' },
    ],
    scenarioTitle: 'Simulated scenario · Priority dock escalation',
    scenarioDetail:
      'A reefer delay alert initiates immediate driver verification and secures priority cold-dock unloading with dispatcher approval.',
  },
];
