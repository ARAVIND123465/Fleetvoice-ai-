export interface PricingTier {
  id: string;
  name: string;
  description: string;
  priceLabel: string;
  featured: boolean;
  ctaLabel: string;
  features: ReadonlyArray<string>;
}

export const PRICING_TIERS: ReadonlyArray<PricingTier> = [
  {
    id: 'starter',
    name: 'Starter',
    description: 'For small transportation businesses.',
    priceLabel: 'Custom',
    featured: false,
    ctaLabel: 'Get Started',
    features: [
      'Automated driver check-ins or ETA calls',
      'Two supported languages',
      'Webhook and email notifications',
    ],
  },
  {
    id: 'professional',
    name: 'Professional',
    description: 'For growing fleet operations.',
    priceLabel: 'Custom',
    featured: true,
    ctaLabel: 'Book a Demo',
    features: [
      'Breakdown, delay and warehouse workflows',
      'English, Tamil, Hindi and Kannada',
      'TMS, telematics and dispatcher handoffs',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    description: 'For large logistics organizations.',
    priceLabel: 'Custom',
    featured: false,
    ctaLabel: 'Contact Sales',
    features: [
      'Dedicated telephony capacity',
      'Role-based approval and security review',
      'Custom system integrations and onboarding',
    ],
  },
];
