import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import {
  COMPANY_SIZE_OPTIONS,
  COUNTRY_OPTIONS,
  INDUSTRY_OPTIONS,
  RESERVED_WORKSPACE_SLUGS,
  TIMEZONE_OPTIONS,
} from '@/data/onboarding.mock';
import { useDocumentTitle } from '@/hooks';
import { OnboardingLayout } from '@/layouts/OnboardingLayout';
import { companyProfileSchema } from '@/schemas/onboarding.schema';
import { mockOnboardingService } from '@/services/mockOnboarding.service';
import { useOnboardingStore } from '@/stores/onboarding.store';
import type { CompanyProfileData } from '@/types/onboarding.types';
import { OnboardingFooter } from '@/components/onboarding/OnboardingFooter';
import { WorkspaceSlugInput } from '@/components/onboarding/WorkspaceSlugInput';

export default function CompanyProfilePage(): JSX.Element {
  useDocumentTitle('Onboarding · Company Profile');
  const navigate = useNavigate();

  const companyProfile = useOnboardingStore((s) => s.companyProfile);
  const setCompanyProfile = useOnboardingStore((s) => s.setCompanyProfile);
  const saveDraft = useOnboardingStore((s) => s.saveDraft);

  const [slugCustomized, setSlugCustomized] = useState<boolean>(
    Boolean(companyProfile.workspaceSlug),
  );
  const [workspaceNameCustomized, setWorkspaceNameCustomized] = useState<boolean>(
    Boolean(companyProfile.workspaceName),
  );

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CompanyProfileData>({
    resolver: zodResolver(companyProfileSchema),
    defaultValues: {
      companyName: companyProfile.companyName ?? '',
      workspaceName: companyProfile.workspaceName ?? '',
      workspaceSlug: companyProfile.workspaceSlug ?? '',
      industryType: companyProfile.industryType ?? 'Fleet operator',
      website: companyProfile.website ?? '',
      businessEmail: companyProfile.businessEmail ?? '',
      businessPhone: companyProfile.businessPhone ?? '',
      country: companyProfile.country ?? 'India',
      state: companyProfile.state ?? '',
      city: companyProfile.city ?? '',
      timeZone: companyProfile.timeZone ?? TIMEZONE_OPTIONS[0],
      companySize: companyProfile.companySize ?? COMPANY_SIZE_OPTIONS[1],
    },
  });

  const currentSlug = watch('workspaceSlug');

  const handleCompanyNameChange = (nextName: string): void => {
    setValue('companyName', nextName, { shouldValidate: false });
    if (!workspaceNameCustomized) {
      setValue('workspaceName', nextName ? `${nextName} Operations` : '', {
        shouldValidate: false,
      });
    }
    if (!slugCustomized) {
      setValue('workspaceSlug', mockOnboardingService.slugifyCompanyName(nextName), {
        shouldValidate: false,
      });
    }
  };

  const onSubmit = async (values: CompanyProfileData): Promise<void> => {
    if (RESERVED_WORKSPACE_SLUGS.includes(values.workspaceSlug.toLowerCase())) {
      setError('workspaceSlug', {
        type: 'manual',
        message: `"${values.workspaceSlug}" is reserved in this simulated directory. Choose another slug.`,
      });
      return;
    }

    setCompanyProfile(values, true);
    navigate('/onboarding/fleet');
  };

  return (
    <OnboardingLayout
      stepId="company"
      title="Tell us about your company"
      description="Create your organization profile and workspace URL for logistics operations."
    >
      <form
        id="company-profile-form"
        onSubmit={(e) => void handleSubmit(onSubmit)(e)}
        noValidate
        className="space-y-5"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="company-name" className="block text-sm font-semibold text-navy">
              Company name
            </label>
            <input
              id="company-name"
              type="text"
              {...register('companyName', {
                onChange: (e) => handleCompanyNameChange(e.target.value),
              })}
              placeholder="e.g. Southern Freight Logistics"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-navy/20 bg-surface px-3.5 py-2 text-sm text-navy"
            />
            {errors.companyName ? (
              <p role="alert" className="mt-1 text-xs font-semibold text-coral-deep">
                {errors.companyName.message}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="workspace-name" className="block text-sm font-semibold text-navy">
              Workspace name
            </label>
            <input
              id="workspace-name"
              type="text"
              {...register('workspaceName', {
                onChange: () => setWorkspaceNameCustomized(true),
              })}
              placeholder="e.g. Southern Freight Operations"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-navy/20 bg-surface px-3.5 py-2 text-sm text-navy"
            />
            {errors.workspaceName ? (
              <p role="alert" className="mt-1 text-xs font-semibold text-coral-deep">
                {errors.workspaceName.message}
              </p>
            ) : null}
          </div>
        </div>

        <WorkspaceSlugInput
          value={currentSlug}
          onChange={(nextSlug) => setValue('workspaceSlug', nextSlug, { shouldValidate: true })}
          onCustomize={() => setSlugCustomized(true)}
          error={errors.workspaceSlug?.message}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="industry-type" className="block text-sm font-semibold text-navy">
              Industry type
            </label>
            <select
              id="industry-type"
              {...register('industryType')}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-navy/20 bg-surface px-3 py-2 text-sm text-navy"
            >
              {INDUSTRY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            {errors.industryType ? (
              <p role="alert" className="mt-1 text-xs font-semibold text-coral-deep">
                {errors.industryType.message}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="company-size" className="block text-sm font-semibold text-navy">
              Company size
            </label>
            <select
              id="company-size"
              {...register('companySize')}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-navy/20 bg-surface px-3 py-2 text-sm text-navy"
            >
              {COMPANY_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
            {errors.companySize ? (
              <p role="alert" className="mt-1 text-xs font-semibold text-coral-deep">
                {errors.companySize.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="business-email" className="block text-sm font-semibold text-navy">
              Business email
            </label>
            <input
              id="business-email"
              type="email"
              {...register('businessEmail')}
              placeholder="ops@company.com"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-navy/20 bg-surface px-3.5 py-2 text-sm text-navy"
            />
            {errors.businessEmail ? (
              <p role="alert" className="mt-1 text-xs font-semibold text-coral-deep">
                {errors.businessEmail.message}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="business-phone" className="block text-sm font-semibold text-navy">
              Business phone number
            </label>
            <input
              id="business-phone"
              type="tel"
              {...register('businessPhone')}
              placeholder="+91 98765 43210"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-navy/20 bg-surface px-3.5 py-2 text-sm text-navy"
            />
            {errors.businessPhone ? (
              <p role="alert" className="mt-1 text-xs font-semibold text-coral-deep">
                {errors.businessPhone.message}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="company-website" className="block text-sm font-semibold text-navy">
              Company website (optional)
            </label>
            <input
              id="company-website"
              type="url"
              {...register('website')}
              placeholder="https://company.com"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-navy/20 bg-surface px-3.5 py-2 text-sm text-navy"
            />
            {errors.website ? (
              <p role="alert" className="mt-1 text-xs font-semibold text-coral-deep">
                {errors.website.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="company-country" className="block text-sm font-semibold text-navy">
              Country
            </label>
            <select
              id="company-country"
              {...register('country')}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-navy/20 bg-surface px-3 py-2 text-sm text-navy"
            >
              {COUNTRY_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {errors.country ? (
              <p role="alert" className="mt-1 text-xs font-semibold text-coral-deep">
                {errors.country.message}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="company-state" className="block text-sm font-semibold text-navy">
              State
            </label>
            <input
              id="company-state"
              type="text"
              {...register('state')}
              placeholder="Tamil Nadu"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-navy/20 bg-surface px-3.5 py-2 text-sm text-navy"
            />
            {errors.state ? (
              <p role="alert" className="mt-1 text-xs font-semibold text-coral-deep">
                {errors.state.message}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="company-city" className="block text-sm font-semibold text-navy">
              City
            </label>
            <input
              id="company-city"
              type="text"
              {...register('city')}
              placeholder="Chennai"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-navy/20 bg-surface px-3.5 py-2 text-sm text-navy"
            />
            {errors.city ? (
              <p role="alert" className="mt-1 text-xs font-semibold text-coral-deep">
                {errors.city.message}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="company-timezone" className="block text-sm font-semibold text-navy">
              Time zone
            </label>
            <select
              id="company-timezone"
              {...register('timeZone')}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-navy/20 bg-surface px-3 py-2 text-sm text-navy"
            >
              {TIMEZONE_OPTIONS.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
            {errors.timeZone ? (
              <p role="alert" className="mt-1 text-xs font-semibold text-coral-deep">
                {errors.timeZone.message}
              </p>
            ) : null}
          </div>
        </div>
      </form>

      <OnboardingFooter
        formId="company-profile-form"
        isSubmitting={isSubmitting}
        onSaveAndExit={() => {
          setCompanyProfile(watch(), false);
          saveDraft();
          navigate('/');
        }}
      />
    </OnboardingLayout>
  );
}
