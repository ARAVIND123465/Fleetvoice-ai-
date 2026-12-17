import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { DRIVER_AVAILABILITY_STATUSES, DRIVER_EMPLOYMENT_TYPES } from '@/data/drivers.mock';
import { LICENSE_CATEGORIES, OPERATIONAL_REGIONS } from '@/data/fleet.mock';
import { driverFormSchema, type DriverFormValues } from '@/schemas/driver.schema';
import type { Driver } from '@/types/driver.types';
import type { VoiceLanguage } from '@/types/onboarding.types';

const VOICE_LANGUAGES: ReadonlyArray<VoiceLanguage> = ['English', 'Tamil', 'Hindi', 'Kannada'];

interface DriverFormProps {
  mode: 'create' | 'edit';
  initialDriver?: Driver;
  existingDrivers: ReadonlyArray<{ id: string; driverCode: string; demoPhone: string }>;
  onSubmitValues: (values: DriverFormValues) => void;
}

export function DriverForm({
  mode,
  initialDriver,
  existingDrivers,
  onSubmitValues,
}: DriverFormProps): JSX.Element {
  const navigate = useNavigate();
  const [discardOpen, setDiscardOpen] = useState(false);

  const {
    register,
    watch,
    setValue,
    setError,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<DriverFormValues>({
    resolver: zodResolver(driverFormSchema),
    defaultValues: initialDriver
      ? {
          fullName: initialDriver.fullName,
          driverCode: initialDriver.driverCode,
          demoPhone: initialDriver.demoPhone,
          email: initialDriver.email ?? '',
          preferredLanguage: initialDriver.preferredLanguage,
          spokenLanguages: initialDriver.spokenLanguages,
          employmentType: initialDriver.employmentType,
          region: initialDriver.region,
          homeDepot: initialDriver.homeDepot,
          experienceYears: initialDriver.experienceYears,
          licenseCategory: initialDriver.licenseCategory,
          demoLicenseNumber: initialDriver.demoLicenseNumber,
          licenseExpiry: initialDriver.licenseExpiry,
          availability: initialDriver.availability,
          emergencyContactPlaceholder: initialDriver.emergencyContactPlaceholder,
          notes: initialDriver.notes ?? '',
        }
      : {
          fullName: '',
          driverCode: '',
          demoPhone: '+91-90000-00',
          email: '',
          preferredLanguage: 'Tamil',
          spokenLanguages: ['Tamil', 'English'],
          employmentType: 'Full-time',
          region: 'Tamil Nadu',
          homeDepot: 'Bengaluru Peenya Depot',
          experienceYears: 5,
          licenseCategory: 'HMV',
          demoLicenseNumber: 'DEMO-DL-KA-000',
          licenseExpiry: '2028-12-31',
          availability: 'Available',
          emergencyContactPlaceholder: 'Regional Dispatch Desk Placeholder',
          notes: '',
        },
  });

  const spokenLanguages = watch('spokenLanguages') ?? [];

  const toggleLanguage = (lang: VoiceLanguage): void => {
    const next = spokenLanguages.includes(lang)
      ? spokenLanguages.filter((l) => l !== lang)
      : [...spokenLanguages, lang];
    setValue('spokenLanguages', next.length > 0 ? next : [lang], { shouldDirty: true });
  };

  const handleFormSubmit = (values: DriverFormValues): void => {
    const cleanCode = values.driverCode.trim().toUpperCase();
    const duplicateCode = existingDrivers.some(
      (d) => d.driverCode.toUpperCase() === cleanCode && d.id !== initialDriver?.id,
    );
    if (duplicateCode) {
      setError('driverCode', {
        type: 'manual',
        message: `Driver ID ${cleanCode} already exists in this workspace.`,
      });
      return;
    }
    onSubmitValues(values);
  };

  const inputClass =
    'mt-1 h-10 w-full rounded-xl border border-navy/15 bg-frost/70 px-3 text-sm text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral';

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-6">
      <div className="rounded-2xl border border-navy/15 bg-powder-soft/50 px-4 py-2.5 text-xs font-medium text-navy">
        Demonstration Notice: Use fictional driver profiles and placeholder contact references only.
        Never enter Aadhaar numbers, real legal IDs, or personal PII.
      </div>

      <div className="fv-card p-5">
        <h2 className="font-display text-lg font-semibold text-navy">
          Driver Identity &amp; Language
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block text-xs font-semibold text-navy">
            Full Name *
            <input {...register('fullName')} placeholder="e.g., Mani K." className={inputClass} />
            {errors.fullName ? (
              <span className="mt-1 block text-[11px] text-coral-deep">
                {errors.fullName.message}
              </span>
            ) : null}
          </label>

          <label className="block text-xs font-semibold text-navy">
            Driver ID *
            <input {...register('driverCode')} placeholder="DRV-155" className={inputClass} />
            {errors.driverCode ? (
              <span className="mt-1 block text-[11px] text-coral-deep">
                {errors.driverCode.message}
              </span>
            ) : null}
          </label>

          <label className="block text-xs font-semibold text-navy">
            Demonstration Phone *
            <input
              {...register('demoPhone')}
              placeholder="+91-90000-00155 (Demo)"
              className={inputClass}
            />
            {errors.demoPhone ? (
              <span className="mt-1 block text-[11px] text-coral-deep">
                {errors.demoPhone.message}
              </span>
            ) : null}
          </label>

          <label className="block text-xs font-semibold text-navy">
            Email (optional placeholder)
            <input
              {...register('email')}
              placeholder="driver.demo@fleetvoice.example"
              className={inputClass}
            />
            {errors.email ? (
              <span className="mt-1 block text-[11px] text-coral-deep">{errors.email.message}</span>
            ) : null}
          </label>

          <label className="block text-xs font-semibold text-navy">
            Preferred Voice Language *
            <select {...register('preferredLanguage')} className={inputClass}>
              {VOICE_LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </label>

          <div className="text-xs font-semibold text-navy">
            <span>Additional Spoken Languages *</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {VOICE_LANGUAGES.map((lang) => {
                const active = spokenLanguages.includes(lang);
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => toggleLanguage(lang)}
                    aria-pressed={active}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                      active
                        ? 'bg-navy text-frost'
                        : 'border border-navy/15 bg-frost text-navy hover:bg-powder-soft'
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="fv-card p-5">
        <h2 className="font-display text-lg font-semibold text-navy">
          Employment, License Metadata &amp; Availability
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block text-xs font-semibold text-navy">
            Employment Type *
            <select {...register('employmentType')} className={inputClass}>
              {DRIVER_EMPLOYMENT_TYPES.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold text-navy">
            Operational Region *
            <select {...register('region')} className={inputClass}>
              {OPERATIONAL_REGIONS.filter((r) => r !== 'All Regions').map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold text-navy">
            Home Depot *
            <input {...register('homeDepot')} className={inputClass} />
            {errors.homeDepot ? (
              <span className="mt-1 block text-[11px] text-coral-deep">
                {errors.homeDepot.message}
              </span>
            ) : null}
          </label>

          <label className="block text-xs font-semibold text-navy">
            Driving Experience (Years) *
            <input type="number" {...register('experienceYears')} className={inputClass} />
          </label>

          <label className="block text-xs font-semibold text-navy">
            License Category *
            <select {...register('licenseCategory')} className={inputClass}>
              {LICENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold text-navy">
            Demo License Number *
            <input
              {...register('demoLicenseNumber')}
              placeholder="DEMO-DL-KA-155"
              className={inputClass}
            />
            {errors.demoLicenseNumber ? (
              <span className="mt-1 block text-[11px] text-coral-deep">
                {errors.demoLicenseNumber.message}
              </span>
            ) : null}
          </label>

          <label className="block text-xs font-semibold text-navy">
            License Expiry Date *
            <input type="date" {...register('licenseExpiry')} className={inputClass} />
          </label>

          <label className="block text-xs font-semibold text-navy">
            Availability Status *
            <select {...register('availability')} className={inputClass}>
              {DRIVER_AVAILABILITY_STATUSES.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold text-navy">
            Emergency Contact Placeholder *
            <input {...register('emergencyContactPlaceholder')} className={inputClass} />
          </label>

          <label className="block text-xs font-semibold text-navy sm:col-span-2 lg:col-span-3">
            Notes (optional)
            <textarea
              {...register('notes')}
              rows={2}
              className="mt-1 w-full rounded-xl border border-navy/15 bg-frost/70 p-3 text-sm text-navy"
            />
          </label>
        </div>
      </div>

      {discardOpen ? (
        <div
          role="alertdialog"
          className="rounded-2xl border border-coral-deep/30 bg-coral-soft/60 p-4 text-xs text-coral-ink"
        >
          <p className="font-semibold">Unsaved driver profile edits will be lost. Continue?</p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() =>
                navigate(initialDriver ? `/app/drivers/${initialDriver.id}` : '/app/drivers')
              }
              className="rounded-xl bg-coral px-3 py-1.5 font-bold text-navy"
            >
              Discard Edits
            </button>
            <button
              type="button"
              onClick={() => setDiscardOpen(false)}
              className="rounded-xl border border-navy/20 bg-surface px-3 py-1.5 font-semibold text-navy"
            >
              Keep Editing
            </button>
          </div>
        </div>
      ) : null}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => {
            if (isDirty) {
              setDiscardOpen(true);
              return;
            }
            navigate(initialDriver ? `/app/drivers/${initialDriver.id}` : '/app/drivers');
          }}
          className="rounded-xl border border-navy/15 bg-surface px-4 py-2.5 text-xs font-semibold text-navy"
        >
          Cancel
        </button>
        <button type="submit" className="btn-primary gap-1.5 text-xs">
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          {mode === 'create' ? 'Save Simulated Driver' : 'Save Driver Changes'}
        </button>
      </div>
    </form>
  );
}
