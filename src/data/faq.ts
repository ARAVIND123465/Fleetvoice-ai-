export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FAQ_ITEMS: ReadonlyArray<FaqItem> = [
  {
    id: 'integrations',
    question: 'Which logistics systems does FleetVoice AI connect to?',
    answer:
      'It connects to your TMS, telematics, warehouse management or CRM via APIs and webhooks, configured around authorized workflow rules.',
  },
  {
    id: 'languages',
    question: 'Which languages can drivers and customers speak on calls?',
    answer:
      'FleetVoice AI supports English, Tamil, Hindi and Kannada and can switch languages mid-call without restarting.',
  },
  {
    id: 'escalation',
    question: 'How do human escalation and recovery approval work?',
    answer:
      'When a breakdown or cost-bearing change requires dispatcher sign-off, the agent routes a structured summary and transcript for approval.',
  },
  {
    id: 'simulated-data',
    question: 'Is the data shown on this page live?',
    answer:
      'No. All call transcripts, route statuses, map pins, metrics and time-savings estimates on this page are simulated or illustrative examples.',
  },
];
