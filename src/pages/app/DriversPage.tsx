import { ModulePreview } from '@/components/shared/ModulePreview';

export default function DriversPage(): JSX.Element {
  return (
    <ModulePreview
      eyebrow="Logistics Operations"
      title="Drivers"
      purpose="Maintain driver contact rosters, preferred spoken languages, verification rules, and scheduled voice check-in windows."
      highlights={[
        { label: 'Language Profiles', value: 'Multilingual Routing' },
        { label: 'Check-In Windows', value: 'Shift-Aware' },
        { label: 'Compliance', value: 'Verification Rules' },
      ]}
      plannedCapabilities={[
        'Assign primary and fallback languages per driver so calls start in their native tongue.',
        'Configure automated driver check-in cadences aligned with regional corridor legs.',
        'Store last verified contact status and preferred escalation contacts.',
        'Review driver responsiveness and completed check-in logs across shifts.',
      ]}
    />
  );
}
