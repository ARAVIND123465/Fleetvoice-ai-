import type { PlaceholderPageInfo } from '@/components/common/PlaceholderDialog';

export interface FooterLinkItem {
  label: string;
  to?: string;
  placeholder?: PlaceholderPageInfo;
}

export interface FooterColumn {
  heading: string;
  links: ReadonlyArray<FooterLinkItem>;
}

export const FOOTER_COLUMNS: ReadonlyArray<FooterColumn> = [
  {
    heading: 'Product',
    links: [
      { label: 'Product Overview', to: '/product' },
      { label: 'Voice AI Agents', to: '/product/voice-agents' },
      { label: 'Fleet Intelligence', to: '/product/fleet-intelligence' },
      { label: 'Workflow Automation', to: '/product/automation' },
      { label: 'Integrations', to: '/integrations' },
    ],
  },
  {
    heading: 'Solutions',
    links: [
      { label: 'All Solutions', to: '/solutions' },
      { label: 'Transportation', to: '/solutions#transportation' },
      { label: 'Freight and Cargo', to: '/solutions#freight-cargo' },
      { label: 'Warehouse Operations', to: '/solutions#warehouse' },
      { label: 'Last-Mile Delivery', to: '/solutions#last-mile' },
    ],
  },
  {
    heading: 'Resources',
    links: [
      { label: 'Product Demo', to: '/demo' },
      {
        label: 'Documentation',
        placeholder: {
          title: 'Documentation',
          category: 'Resource Placeholder',
          description:
            'Technical integration guides, webhook schemas, and TMS connector references will live here when documentation is published.',
        },
      },
      {
        label: 'Help Center',
        placeholder: {
          title: 'Help Center',
          category: 'Resource Placeholder',
          description:
            'Operator onboarding guides, escalation rules, and support articles are represented as a placeholder in this front-end preview.',
        },
      },
      { label: 'FAQs', to: '/#faq' },
    ],
  },
  {
    heading: 'Company',
    links: [
      {
        label: 'About',
        placeholder: {
          title: 'About FleetVoice AI',
          category: 'Company Placeholder',
          description:
            'FleetVoice AI builds multilingual voice agents for logistics operations, helping fleets coordinate driver calls, shipment delays, and breakdowns.',
        },
      },
      {
        label: 'Contact',
        placeholder: {
          title: 'Contact FleetVoice AI',
          category: 'Company Placeholder',
          description:
            'Reach the team at hello@example.com or visit the interactive demo to walk through your fleet workflows.',
        },
      },
      { label: 'Pricing', to: '/pricing' },
      { label: 'Book a Demo', to: '/demo' },
    ],
  },
  {
    heading: 'Legal',
    links: [
      {
        label: 'Privacy Policy',
        placeholder: {
          title: 'Privacy Policy',
          category: 'Legal Placeholder',
          description:
            'The FleetVoice AI privacy notice and call recording retention policy will be published here prior to production launch.',
        },
      },
      {
        label: 'Terms of Service',
        placeholder: {
          title: 'Terms of Service',
          category: 'Legal Placeholder',
          description:
            'Standard enterprise service terms for FleetVoice AI deployments will be hosted on this page.',
        },
      },
      {
        label: 'Security',
        placeholder: {
          title: 'Security & Compliance',
          category: 'Legal Placeholder',
          description:
            'Details on telephony encryption, access controls, and data handling reviews are available during enterprise onboarding.',
        },
      },
    ],
  },
];
