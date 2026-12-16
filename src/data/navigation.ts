import type { PlaceholderPageInfo } from '@/components/common/PlaceholderDialog';

export type NavIconKey =
  | 'layers'
  | 'phone'
  | 'chart'
  | 'alert'
  | 'workflow'
  | 'message'
  | 'truck'
  | 'navigation'
  | 'package'
  | 'warehouse'
  | 'pin'
  | 'play'
  | 'book'
  | 'life-buoy'
  | 'help';

export interface NavDropdownItem {
  id: string;
  label: string;
  description: string;
  icon: NavIconKey;
  to?: string;
  placeholder?: PlaceholderPageInfo;
}

export interface NavDropdownGroup {
  id: 'product' | 'solutions' | 'resources';
  label: string;
  matchPrefix?: string;
  items: ReadonlyArray<NavDropdownItem>;
}

export interface NavDirectLink {
  id: 'integrations' | 'pricing';
  label: string;
  to: string;
}

export const SIGN_IN_PLACEHOLDER: PlaceholderPageInfo = {
  title: 'Sign In to FleetVoice AI',
  category: 'Simulated Auth Preview',
  description:
    'Fleet operator authentication and single sign-on are not connected in this front-end preview. Simulate email verification below to start or resume onboarding.',
  showSimulateVerify: true,
};

export const NAV_DROPDOWNS: ReadonlyArray<NavDropdownGroup> = [
  {
    id: 'product',
    label: 'Product',
    matchPrefix: '/product',
    items: [
      {
        id: 'product-overview',
        label: 'Product Overview',
        description: 'How FleetVoice AI connects voice calls to logistics workflows.',
        icon: 'layers',
        to: '/product',
      },
      {
        id: 'voice-agents',
        label: 'Voice AI Agents',
        description: 'Multilingual outbound and inbound calls for drivers, depots and customers.',
        icon: 'phone',
        to: '/product/voice-agents',
      },
      {
        id: 'fleet-intelligence',
        label: 'Fleet Intelligence',
        description: 'Simulated fleet map, shipment tracking and operational risk insights.',
        icon: 'chart',
        to: '/product/fleet-intelligence',
      },
      {
        id: 'exception-management',
        label: 'Exception Management',
        description: 'Detect route delays and breakdowns early and coordinate recovery.',
        icon: 'alert',
        to: '/product/exception-management',
      },
      {
        id: 'workflow-automation',
        label: 'Workflow Automation',
        description: 'Trigger dispatch updates, depot handoffs and ETA notifications.',
        icon: 'workflow',
        to: '/product/automation',
      },
      {
        id: 'conversation-intelligence',
        label: 'Conversation Intelligence',
        description: 'Inspect call history, transcripts, summaries and action timelines.',
        icon: 'message',
        to: '/product/conversations',
      },
    ],
  },
  {
    id: 'solutions',
    label: 'Solutions',
    matchPrefix: '/solutions',
    items: [
      {
        id: 'solutions-overview',
        label: 'All Industry Solutions',
        description: 'Explore logistics workflows tailored to every transport model.',
        icon: 'layers',
        to: '/solutions',
      },
      {
        id: 'fleet-operators',
        label: 'Fleet Operators',
        description: 'Automate scheduled driver check-ins and roadside breakdown coordination.',
        icon: 'truck',
        to: '/solutions#fleet-operators',
      },
      {
        id: 'transportation-companies',
        label: 'Transportation Companies',
        description: 'Reduce manual dispatch phone time across regional and national corridors.',
        icon: 'navigation',
        to: '/solutions#transportation',
      },
      {
        id: 'freight-and-cargo',
        label: 'Freight and Cargo',
        description: 'Keep linehaul shipments moving with immediate depot coordination.',
        icon: 'package',
        to: '/solutions#freight-cargo',
      },
      {
        id: 'warehouse-operations',
        label: 'Warehouse Operations',
        description: 'Coordinate dock arrivals, gate check-ins and late-load rescheduling.',
        icon: 'warehouse',
        to: '/solutions#warehouse',
      },
      {
        id: 'last-mile-delivery',
        label: 'Last-Mile Delivery',
        description: 'Confirm revised delivery ETAs and reschedule windows with customers.',
        icon: 'pin',
        to: '/solutions#last-mile',
      },
    ],
  },
  {
    id: 'resources',
    label: 'Resources',
    matchPrefix: '/demo',
    items: [
      {
        id: 'product-demo',
        label: 'Product Demo',
        description: 'Interactive multi-scenario simulated call and approval walkthrough.',
        icon: 'play',
        to: '/demo',
      },
      {
        id: 'documentation',
        label: 'Documentation',
        description: 'API, webhook and TMS integration guides for logistics teams.',
        icon: 'book',
        placeholder: {
          title: 'Documentation',
          category: 'Resource Placeholder',
          description:
            'Technical integration guides, webhook schemas, and TMS connector references will live here when documentation is published.',
        },
      },
      {
        id: 'help-center',
        label: 'Help Center',
        description: 'Setup checklists, call script templates and escalation playbooks.',
        icon: 'life-buoy',
        placeholder: {
          title: 'Help Center',
          category: 'Resource Placeholder',
          description:
            'Operator onboarding guides, escalation rules, and support articles are represented as a placeholder in this front-end preview.',
        },
      },
      {
        id: 'faqs',
        label: 'FAQs',
        description: 'Answers on supported languages, system integrations and human handoffs.',
        icon: 'help',
        to: '/#faq',
      },
    ],
  },
];

export const NAV_DIRECT_LINKS: ReadonlyArray<NavDirectLink> = [
  { id: 'integrations', label: 'Integrations', to: '/integrations' },
  { id: 'pricing', label: 'Pricing', to: '/pricing' },
];
