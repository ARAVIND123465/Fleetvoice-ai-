import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePlanEntitlements } from '@/hooks/usePlanEntitlements';
import { useBillingStore } from '@/stores/billing.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { BillingRole } from '@/types/billing.types';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { BillingPermissionGuard } from '@/components/billing/entitlements/BillingPermissionGuard';
import { BillingProfileForm } from '@/components/billing/settings/BillingProfileForm';

const MOCK_BILLING_ROLES: ReadonlyArray<BillingRole> = [
  'Organization Owner',
  'Organization Administrator',
  'Billing Administrator',
  'Finance Viewer',
  'Operations Manager',
  'Standard Member',
];

export default function BillingSettingsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const { effectiveBillingRole, canBillingAction } = usePlanEntitlements();

  const profiles = useBillingStore((s) => s.profiles);
  const updateBillingProfile = useBillingStore((s) => s.updateBillingProfile);
  const mockBillingRoleOverride = useBillingStore((s) => s.mockBillingRoleOverride);
  const setMockBillingRoleOverride = useBillingStore((s) => s.setMockBillingRoleOverride);

  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const profile = useMemo(
    () => profiles.find((p) => p.workspaceId === activeWorkspace.id) ?? profiles[0],
    [profiles, activeWorkspace.id],
  );

  const canManageProfile = canBillingAction('manage:billing-profile');

  return (
    <PageContainer className="max-w-[1280px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Role: ${effectiveBillingRole}`}
        title="Organization Billing Profile & Roles"
        description="Maintain placeholder billing addresses, currency labels, and PO references cleanly. Includes a mock billing role preview selector."
        badgeLabel="Simulation Preferences"
        badgeTone="powder"
        actions={
          <>
            <Link
              to="/app/billing"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Billing Overview
            </Link>
            <Link
              to="/app/settings"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              Organization Settings
            </Link>
            <Link to="/pricing" className="btn-primary text-xs">
              Public Pricing
            </Link>
          </>
        }
      />

      {savedBanner ? (
        <div
          role="status"
          className="rounded-2xl border border-success/30 bg-success-soft px-4 py-3 text-xs font-semibold text-success"
        >
          {savedBanner}
        </div>
      ) : null}

      <section className="fv-card flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
        <div>
          <strong className="text-navy">
            Mock Billing Role Preview Selector (Presentation Control Only)
          </strong>
          <p className="text-[11px] text-navy-muted">
            Preview read-only Finance Viewer, Operations Manager, Billing Administrator, or Standard
            Member restrictions.
          </p>
        </div>
        <select
          aria-label="Preview billing role permission"
          value={mockBillingRoleOverride ?? ''}
          onChange={(e) =>
            setMockBillingRoleOverride(e.target.value ? (e.target.value as BillingRole) : null)
          }
          className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 font-semibold text-navy"
        >
          <option value="">Inherit Organization Role ({effectiveBillingRole})</option>
          {MOCK_BILLING_ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </section>

      <BillingPermissionGuard
        permission="manage:billing-profile"
        fallbackText="Read-only billing role active. Billing profile modifications are restricted to Organization Owner, Organization Administrator, or Billing Administrator."
      >
        {null}
      </BillingPermissionGuard>

      <BillingProfileForm
        key={profile.workspaceId}
        profile={profile}
        canEdit={canManageProfile}
        onSaveProfile={(vals) => {
          updateBillingProfile(activeWorkspace.id, vals);
          setSavedBanner(
            `Updated demonstration billing settings for ${vals.organizationBillingName}.`,
          );
        }}
      />
    </PageContainer>
  );
}
