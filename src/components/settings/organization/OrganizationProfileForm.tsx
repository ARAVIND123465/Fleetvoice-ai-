import { useState, type ChangeEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ImagePlus, Save } from 'lucide-react';
import { useForm } from 'react-hook-form';
import {
  COMPANY_SIZE_OPTIONS,
  COUNTRY_OPTIONS,
  INDUSTRY_OPTIONS,
  TIMEZONE_OPTIONS,
} from '@/data/onboarding.mock';
import {
  organizationProfileSettingsSchema,
  type OrganizationProfileSettingsValues,
} from '@/schemas/organization.schema';
import { validateLogoPreviewFile } from '@/services/mockOrganization.service';
import type { OrganizationSettings } from '@/types/organization.types';

export function OrganizationProfileForm({
  settings,
  canEdit,
  onSave,
}: {
  settings: OrganizationSettings;
  canEdit: boolean;
  onSave: (
    values: OrganizationProfileSettingsValues,
    logoPatch?: { logoPreviewDataUrl: string | null; logoFileName: string | null },
  ) => void;
}): JSX.Element {
  const [logoPreview, setLogoPreview] = useState<string | null>(settings.logoPreviewDataUrl);
  const [logoFileName, setLogoFileName] = useState<string | null>(settings.logoFileName);
  const [logoError, setLogoError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<OrganizationProfileSettingsValues>({
    resolver: zodResolver(organizationProfileSettingsSchema),
    defaultValues: {
      organizationName: settings.organizationName,
      workspaceDisplayName: settings.workspaceDisplayName,
      workspaceSlug: settings.workspaceSlug,
      industry: settings.industry,
      companySize: settings.companySize,
      demoBusinessEmail: settings.demoBusinessEmail,
      demoBusinessPhone: settings.demoBusinessPhone,
      website: settings.website,
      country: settings.country,
      state: settings.state,
      city: settings.city,
      timeZone: settings.timeZone,
      defaultLanguage: settings.defaultLanguage,
      description: settings.description,
    },
  });

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setLogoError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateLogoPreviewFile({ type: file.type, sizeBytes: file.size });
    if (!check.valid) {
      setLogoError(check.error ?? 'Invalid image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoPreview(reader.result);
        setLogoFileName(file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <form
      onSubmit={handleSubmit((vals) =>
        onSave(vals, { logoPreviewDataUrl: logoPreview, logoFileName }),
      )}
      className="fv-card space-y-5 p-6 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-navy/10 pb-4">
        <div className="flex items-center gap-3">
          {logoPreview ? (
            <img
              src={logoPreview}
              alt={`${settings.organizationName} local logo preview`}
              className="h-12 w-12 rounded-xl border border-navy/15 object-cover"
            />
          ) : (
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-navy font-display text-base font-bold text-frost">
              {settings.organizationName.slice(0, 2).toUpperCase()}
            </span>
          )}
          <div>
            <strong className="block font-display text-base text-navy">
              Local Logo Preview (Browser Only)
            </strong>
            <span className="text-[11px] text-navy-muted">
              {logoFileName ?? 'No image loaded'} · PNG/JPEG/SVG/WebP ≤ 1.5 MB. Zero external
              upload.
            </span>
          </div>
        </div>

        {canEdit ? (
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-navy/15 bg-frost px-3 py-2 font-semibold text-navy hover:bg-powder-soft">
            <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
            Choose Logo Preview
            <input
              type="file"
              aria-label="Upload local logo preview"
              accept="image/png,image/jpeg,image/svg+xml,image/webp"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
        ) : null}
      </div>

      {logoError ? (
        <div
          role="alert"
          className="rounded-xl border border-coral-deep/35 bg-coral-soft/25 p-3 font-semibold text-coral-ink"
        >
          {logoError}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="space-y-1 font-semibold text-navy">
          <span>Organization Name</span>
          <input
            type="text"
            aria-label="Organization name"
            disabled={!canEdit}
            {...register('organizationName')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy disabled:opacity-60"
          />
          {errors.organizationName ? (
            <span className="block text-[11px] text-coral-deep">
              {errors.organizationName.message}
            </span>
          ) : null}
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Workspace Display Name</span>
          <input
            type="text"
            disabled={!canEdit}
            {...register('workspaceDisplayName')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy disabled:opacity-60"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Workspace Slug</span>
          <input
            type="text"
            disabled={!canEdit}
            {...register('workspaceSlug')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 font-mono text-navy disabled:opacity-60"
          />
          {errors.workspaceSlug ? (
            <span className="block text-[11px] text-coral-deep">
              {errors.workspaceSlug.message}
            </span>
          ) : null}
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Industry Type</span>
          <select
            disabled={!canEdit}
            {...register('industry')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          >
            {INDUSTRY_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Demonstration Business Email</span>
          <input
            type="email"
            disabled={!canEdit}
            {...register('demoBusinessEmail')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          />
          {errors.demoBusinessEmail ? (
            <span className="block text-[11px] text-coral-deep">
              {errors.demoBusinessEmail.message}
            </span>
          ) : null}
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Demonstration Business Phone</span>
          <input
            type="text"
            disabled={!canEdit}
            {...register('demoBusinessPhone')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Company Size</span>
          <select
            disabled={!canEdit}
            {...register('companySize')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          >
            {COMPANY_SIZE_OPTIONS.map((sz) => (
              <option key={sz} value={sz}>
                {sz}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Website</span>
          <input
            type="url"
            disabled={!canEdit}
            {...register('website')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          />
          {errors.website ? (
            <span className="block text-[11px] text-coral-deep">{errors.website.message}</span>
          ) : null}
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Country</span>
          <select
            disabled={!canEdit}
            {...register('country')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          >
            {COUNTRY_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>State / Region</span>
          <input
            type="text"
            disabled={!canEdit}
            {...register('state')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>City</span>
          <input
            type="text"
            disabled={!canEdit}
            {...register('city')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Time Zone</span>
          <select
            disabled={!canEdit}
            {...register('timeZone')}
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
          <span>Default Language</span>
          <select
            disabled={!canEdit}
            {...register('defaultLanguage')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          >
            {(['English', 'Tamil', 'Hindi', 'Kannada'] as const).map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy sm:col-span-2">
          <span>Organization Description</span>
          <textarea
            rows={2}
            disabled={!canEdit}
            {...register('description')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          />
        </label>
      </div>

      {canEdit ? (
        <div className="flex justify-end">
          <button type="submit" className="btn-primary inline-flex items-center gap-1.5 text-xs">
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save Organization Profile
          </button>
        </div>
      ) : null}
    </form>
  );
}
