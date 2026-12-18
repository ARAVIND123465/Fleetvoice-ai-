import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePermissions, useWorkspaceSettings } from '@/hooks';
import { useSettingsStore } from '@/stores/settings.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { MFAPreview } from '@/components/settings/security/MFAPreview';

export default function ProfileSecurityPage(): JSX.Element {
  const { activeWorkspace, sessionUser } = usePermissions();
  const { activeMFAPreview, activePasswordPolicy } = useWorkspaceSettings();
  const toggleMFAMethodPreview = useSettingsStore((s) => s.toggleMFAMethodPreview);
  const setMFAEnforcement = useSettingsStore((s) => s.setMFAEnforcement);

  return (
    <PageContainer className="max-w-[1200px] space-y-6">
      <PageHeader
        eyebrow={`${sessionUser.workEmail} · Personal Security`}
        title="Account Security Preview"
        description="Review your simulated MFA enrollment preview and password policy summary. Real credentials, passkeys, and secret keys live strictly in backend Phase 9."
        badgeLabel="No Real Secrets Stored"
        badgeTone="powder"
        actions={
          <>
            <Link
              to="/app/profile"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              My Profile
            </Link>
            <Link to="/app/profile/sessions" className="btn-primary text-xs">
              Active Sessions →
            </Link>
          </>
        }
      />

      <MFAPreview
        mfa={activeMFAPreview}
        canManage={true}
        onToggleMethod={(method) =>
          toggleMFAMethodPreview(activeWorkspace.id, method, sessionUser.fullName)
        }
        onChangeEnforcement={(enf) =>
          setMFAEnforcement(activeWorkspace.id, enf, sessionUser.fullName)
        }
      />

      <section className="fv-card space-y-2 p-5 text-xs">
        <strong className="font-display text-base font-semibold text-navy">
          Organization Password Requirement Summary
        </strong>
        <p className="text-navy-muted">
          Minimum Length: <strong>{activePasswordPolicy.minLength} chars</strong> · Common Password
          Check:{' '}
          <strong>{activePasswordPolicy.blockCommonPasswords ? 'Enabled' : 'Disabled'}</strong> ·
          Arbitrary Periodic Expiry: <strong>Disabled by default</strong>.
        </p>
      </section>
    </PageContainer>
  );
}
