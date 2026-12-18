import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { TIMEZONE_OPTIONS } from '@/data/onboarding.mock';
import {
  workspaceSettingsSchema,
  type WorkspaceSettingsValues,
} from '@/schemas/organization.schema';
import type { WorkspaceSettings } from '@/types/organization.types';

export function WorkspaceSettingsForm({
  settings,
  canEdit,
  onSave,
}: {
  settings: WorkspaceSettings;
  canEdit: boolean;
  onSave: (values: WorkspaceSettingsValues) => void;
}): JSX.Element {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<WorkspaceSettingsValues>({
    resolver: zodResolver(workspaceSettingsSchema),
    defaultValues: {
      workspaceName: settings.workspaceName,
      workspaceDescription: settings.workspaceDescription,
      defaultLandingPage: settings.defaultLandingPage,
      defaultOperationalRegion: settings.defaultOperationalRegion,
      defaultTimeZone: settings.defaultTimeZone,
      dateFormat: settings.dateFormat,
      timeFormat: settings.timeFormat,
      weightUnit: settings.weightUnit,
      distanceUnit: settings.distanceUnit,
      currencyPreference: settings.currencyPreference,
      defaultLanguage: settings.defaultLanguage,
      desktopBannerAlerts: settings.desktopBannerAlerts,
    },
  });

  return (
    <form onSubmit={handleSubmit(onSave)} className="fv-card space-y-4 p-6 text-xs">
      <div className="rounded-xl border border-powder-deep/35 bg-powder-soft/30 p-3 text-navy">
        <strong>Workspace Isolation Notice:</strong> Updating preferences here updates only the
        active workspace inside the workspace switcher and leaves all other workspaces untouched.
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="space-y-1 font-semibold text-navy">
          <span>Workspace Display Name</span>
          <input
            type="text"
            aria-label="Workspace settings name"
            disabled={!canEdit}
            {...register('workspaceName')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          />
          {errors.workspaceName ? (
            <span className="block text-[11px] text-coral-deep">
              {errors.workspaceName.message}
            </span>
          ) : null}
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Default Landing Module</span>
          <select
            disabled={!canEdit}
            {...register('defaultLandingPage')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          >
            <option value="/app/dashboard">AI Operations Control Tower</option>
            <option value="/app/live-calls">Live Calls Monitor</option>
            <option value="/app/incidents">Incident Command Center</option>
            <option value="/app/shipments">Shipments Registry</option>
            <option value="/app/analytics">Executive Analytics</option>
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Default Operational Region</span>
          <select
            disabled={!canEdit}
            {...register('defaultOperationalRegion')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          >
            {['All Regions', 'Karnataka & South', 'Tamil Nadu', 'Telangana & Deccan', 'Kerala'].map(
              (r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ),
            )}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Default Time Zone</span>
          <select
            disabled={!canEdit}
            {...register('defaultTimeZone')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          >
            {TIMEZONE_OPTIONS.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Date &amp; Time Format</span>
          <select
            disabled={!canEdit}
            {...register('dateFormat')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          >
            <option value="DD/MM/YYYY">DD/MM/YYYY (24h)</option>
            <option value="YYYY-MM-DD">YYYY-MM-DD (ISO)</option>
            <option value="MM/DD/YYYY">MM/DD/YYYY (US)</option>
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Distance &amp; Weight Units</span>
          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Distance units"
              disabled={!canEdit}
              {...register('distanceUnit')}
              className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
            >
              <option value="km">km</option>
              <option value="miles">miles</option>
            </select>
            <select
              aria-label="Weight units"
              disabled={!canEdit}
              {...register('weightUnit')}
              className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
            >
              <option value="tonnes">tonnes</option>
              <option value="kg">kg</option>
              <option value="lbs">lbs</option>
            </select>
          </div>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Currency Label Preference</span>
          <select
            disabled={!canEdit}
            {...register('currencyPreference')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          >
            <option value="INR">INR (₹)</option>
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Default Language</span>
          <select
            disabled={!canEdit}
            {...register('defaultLanguage')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          >
            {(['English', 'Tamil', 'Hindi', 'Kannada'] as const).map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy sm:col-span-2">
          <span>Workspace Description</span>
          <textarea
            rows={2}
            disabled={!canEdit}
            {...register('workspaceDescription')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          />
        </label>
      </div>

      {canEdit ? (
        <div className="flex justify-end">
          <button type="submit" className="btn-primary inline-flex items-center gap-1.5 text-xs">
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save Workspace Settings
          </button>
        </div>
      ) : null}
    </form>
  );
}
