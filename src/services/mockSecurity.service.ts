import type { NotificationTopic, PasswordPolicyConfig } from '@/types/settings.types';

const COMMON_WEAK_PASSWORDS = new Set([
  'password',
  'password123',
  '12345678',
  'qwerty123',
  'admin1234',
  'fleetvoice123',
]);

/**
 * Evaluates a temporary test string solely in memory (never stores passwords).
 */
export function evaluatePasswordPolicyPreview(
  candidateSample: string,
  policy: PasswordPolicyConfig,
): { passes: boolean; checks: ReadonlyArray<{ label: string; ok: boolean }> } {
  const checks = [
    {
      label: `At least ${policy.minLength} characters`,
      ok: candidateSample.length >= policy.minLength,
    },
    {
      label: 'Not a known common password',
      ok:
        !policy.blockCommonPasswords ||
        !COMMON_WEAK_PASSWORDS.has(candidateSample.trim().toLowerCase()),
    },
    {
      label: 'No repeating single-character patterns',
      ok: candidateSample.length > 0 && !/^(.)\1+$/.test(candidateSample),
    },
  ];
  return {
    passes: checks.every((c) => c.ok),
    checks,
  };
}

export function validateSSOPlaceholderConfig(params: { organizationDomainPlaceholder: string }): {
  valid: boolean;
  error?: string;
} {
  const val = params.organizationDomainPlaceholder.trim();
  if (/-----BEGIN|PRIVATE KEY|client_secret|Bearer\s+/i.test(val) || val.includes('=')) {
    return {
      valid: false,
      error:
        'Do NOT enter private keys, certificates, or OAuth secrets — enter domain placeholder only.',
    };
  }
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(val)) {
    return {
      valid: false,
      error: 'Enter a valid domain placeholder (e.g., company-demo.example).',
    };
  }
  return { valid: true };
}

export function evaluateNotificationPreferenceUpdate(params: {
  topic: NotificationTopic;
  isMandatoryCritical: boolean;
  channel: 'inApp' | 'email' | 'sms' | 'whatsapp';
  nextValue: boolean;
}): { allowed: boolean; reason?: string } {
  if (params.isMandatoryCritical && params.channel === 'inApp' && !params.nextValue) {
    return {
      allowed: false,
      reason: `"${params.topic}" is a mandatory critical operational rule and in-app alerts cannot be muted.`,
    };
  }
  return { allowed: true };
}
