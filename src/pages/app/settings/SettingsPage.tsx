import { Bell, Building2, Database, Globe, Mic, Shield, ShieldCheck, Sliders } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useOrganization } from '@/hooks/useOrganization';
import { useWorkspaceSettings } from '@/hooks/useWorkspaceSettings';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { SettingsNavLayout } from '@/components/settings/SettingsNavLayout';

const SETTING_SECTIONS = [
  {
    title: 'Organization Profile',
    description: 'Company details, workspace slug, industry, time zone, and local logo preview.',
    to: '/app/settings/organization',
    icon: Building2,
  },
  {
    title: 'Workspace Preferences',
    description: 'Landing module, distance/weight units, date formatting, and regional defaults.',
    to: '/app/settings/workspace',
    icon: Globe,
  },
  {
    title: 'Voice AI Defaults',
    description:
      'Multilingual defaults (EN/TA/HI/KN), call duration limits, consent & escalation rules.',
    to: '/app/settings/voice-ai',
    icon: Mic,
  },
  {
    title: 'Approval Policies',
    description: 'Single/multi-stage authorization rules, self-approval blocks, and timeouts.',
    to: '/app/settings/approval-policies',
    icon: ShieldCheck,
  },
  {
    title: 'Security Center',
    description:
      'Password preferences, MFA preview enrollment, and planned OIDC/SAML SSO blueprints.',
    to: '/app/settings/security',
    icon: Shield,
  },
  {
    title: 'Data Governance',
    description:
      'Recording/transcript retention preferences, redaction, and deletion review disclosures.',
    to: '/app/settings/data-governance',
    icon: Database,
  },
  {
    title: 'Notification Preferences',
    description: 'Per-channel preferences with mandatory critical breakdown/incident rule guards.',
    to: '/app/settings/notifications',
    icon: Bell,
  },
  {
    title: 'Regional & UI Preferences',
    description: 'Active branch scope preview, table density, and display controls.',
    to: '/app/settings/preferences',
    icon: Sliders,
  },
] as const;

export default function SettingsPage(): JSX.Element {
  const { activeWorkspace, orgSettings } = useOrganization();
  const { activeWorkspaceSettings } = useWorkspaceSettings();

  return (
    <PageContainer className="max-w-[1440px]">
      <SettingsNavLayout>
        <PageHeader
          eyebrow={`${activeWorkspace.organizationName} · Governance`}
          title="Workspace Settings"
          description={`Configure organization defaults, Voice AI baseline settings, approval guardrails, security previews, and data governance for ${activeWorkspaceSettings.workspaceName}.`}
          badgeLabel="Simulated Configuration"
          badgeTone="powder"
        />

        <section className="grid grid-cols-1 gap-4 text-xs md:grid-cols-2">
          {SETTING_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            return (
              <Link
                key={sec.to}
                to={sec.to}
                className="fv-card flex items-start gap-3 p-5 transition-colors hover:border-powder-deep/50"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-powder-soft text-navy">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <strong className="block font-display text-base font-semibold text-navy">
                    {sec.title}
                  </strong>
                  <p className="mt-1 text-navy-muted">{sec.description}</p>
                </div>
              </Link>
            );
          })}
        </section>

        <section className="fv-card flex flex-wrap items-center justify-between gap-3 p-5 text-xs">
          <div>
            <strong className="text-navy">
              Active Organization Slug: /{orgSettings.workspaceSlug}
            </strong>
            <p className="text-navy-muted">
              Default language: {orgSettings.defaultLanguage} · Billing plan: {activeWorkspace.plan}
            </p>
          </div>
          <Link to="/app/billing/settings" className="btn-primary text-xs">
            Billing Profile &amp; Roles →
          </Link>
        </section>
      </SettingsNavLayout>
    </PageContainer>
  );
}
