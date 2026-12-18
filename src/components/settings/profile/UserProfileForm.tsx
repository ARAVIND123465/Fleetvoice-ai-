import { useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { TIMEZONE_OPTIONS } from '@/data/onboarding.mock';
import type { VoiceLanguage } from '@/types/onboarding.types';
import type { UserPreference } from '@/types/settings.types';
import type { SimulatedUserProfile } from '@/types/workspace.types';

export function UserProfileForm({
  user,
  personalPref,
  onSaveProfile,
}: {
  user: SimulatedUserProfile;
  personalPref: UserPreference;
  onSaveProfile: (patch: {
    fullName: string;
    preferredLanguage: VoiceLanguage;
    compactDensity: boolean;
    desktopAlerts: boolean;
    jobTitle: string;
    timeZone: string;
    dateFormat: UserPreference['dateFormat'];
    reducedMotionOverride: boolean;
  }) => void;
}): JSX.Element {
  const [fullName, setFullName] = useState(user.fullName);
  const [jobTitle, setJobTitle] = useState(personalPref.jobTitle);
  const [preferredLanguage, setPreferredLanguage] = useState<VoiceLanguage>(user.preferredLanguage);
  const [timeZone, setTimeZone] = useState(personalPref.timeZone);
  const [dateFormat, setDateFormat] = useState<UserPreference['dateFormat']>(
    personalPref.dateFormat,
  );
  const [compactDensity, setCompactDensity] = useState(user.compactDensity);
  const [desktopAlerts, setDesktopAlerts] = useState(user.desktopAlerts);
  const [reducedMotionOverride, setReducedMotionOverride] = useState(
    personalPref.reducedMotionOverride,
  );
  const [saved, setSaved] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      fullName: fullName.trim() || user.fullName,
      preferredLanguage,
      compactDensity,
      desktopAlerts,
      jobTitle: jobTitle.trim() || personalPref.jobTitle,
      timeZone,
      dateFormat,
      reducedMotionOverride,
    });
    setSaved(true);
  };

  return (
    <form onSubmit={handleSubmit} className="fv-card space-y-5 p-6 text-xs">
      <div className="flex items-center gap-3 border-b border-navy/10 pb-4">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-navy font-display text-lg font-semibold text-frost">
          {user.initials}
        </span>
        <div>
          <h2 className="font-display text-lg font-semibold text-navy">{user.fullName}</h2>
          <p className="text-navy-muted">
            {user.workEmail} · {personalPref.departmentName}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="space-y-1 font-semibold text-navy">
          <span>Display Name</span>
          <input
            id="profile-display-name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Job Title</span>
          <input
            type="text"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Preferred Console Language</span>
          <select
            id="profile-language"
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value as VoiceLanguage)}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          >
            {(['English', 'Tamil', 'Hindi', 'Kannada'] as const).map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Personal Time Zone &amp; Date Format</span>
          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Personal time zone"
              value={timeZone}
              onChange={(e) => setTimeZone(e.target.value)}
              className="rounded-xl border border-navy/15 bg-frost/75 px-2.5 py-2 text-navy"
            >
              {TIMEZONE_OPTIONS.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
            <select
              aria-label="Personal date format"
              value={dateFormat}
              onChange={(e) => setDateFormat(e.target.value as UserPreference['dateFormat'])}
              className="rounded-xl border border-navy/15 bg-frost/75 px-2.5 py-2 text-navy"
            >
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
            </select>
          </div>
        </label>
      </div>

      <div className="space-y-2 rounded-xl border border-navy/10 bg-frost/60 p-4">
        <label className="flex items-center justify-between font-semibold text-navy">
          <span>Compact Table Density</span>
          <input
            type="checkbox"
            checked={compactDensity}
            onChange={(e) => setCompactDensity(e.target.checked)}
            className="accent-coral"
          />
        </label>

        <label className="flex items-center justify-between font-semibold text-navy">
          <span>In-App Breakdown Alert Badges</span>
          <input
            type="checkbox"
            checked={desktopAlerts}
            onChange={(e) => setDesktopAlerts(e.target.checked)}
            className="accent-coral"
          />
        </label>

        <label className="flex items-center justify-between font-semibold text-navy">
          <span>Reduced Motion UI Preference</span>
          <input
            type="checkbox"
            checked={reducedMotionOverride}
            onChange={(e) => setReducedMotionOverride(e.target.checked)}
            className="accent-coral"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-primary text-xs">
          Save Display Preferences
        </button>
        {saved ? (
          <span role="status" className="inline-flex items-center gap-1 font-semibold text-success">
            <Check className="h-4 w-4" aria-hidden="true" />
            Display preferences updated
          </span>
        ) : null}
      </div>
    </form>
  );
}
