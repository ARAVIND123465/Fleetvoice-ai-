import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import {
  OPERATIONAL_REGION_OPTIONS,
  OWNERSHIP_OPTIONS,
  VEHICLE_CATEGORY_OPTIONS,
} from '@/data/onboarding.mock';
import { useDocumentTitle } from '@/hooks';
import { OnboardingLayout } from '@/layouts/OnboardingLayout';
import { fleetConfigurationSchema } from '@/schemas/onboarding.schema';
import { useOnboardingStore } from '@/stores/onboarding.store';
import type { FleetConfigurationData } from '@/types/onboarding.types';
import { FleetConfigurationCard } from '@/components/onboarding/FleetConfigurationCard';
import { MultiSelectField } from '@/components/onboarding/MultiSelectField';
import { OnboardingFooter } from '@/components/onboarding/OnboardingFooter';
import { SelectionCard } from '@/components/onboarding/SelectionCard';

export default function FleetConfigurationPage(): JSX.Element {
  useDocumentTitle('Onboarding · Fleet Configuration');
  const navigate = useNavigate();

  const fleetConfig = useOnboardingStore((s) => s.fleetConfig);
  const setFleetConfig = useOnboardingStore((s) => s.setFleetConfig);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FleetConfigurationData>({
    resolver: zodResolver(fleetConfigurationSchema),
    defaultValues: fleetConfig,
  });

  const liveValues = watch();

  const onSubmit = (values: FleetConfigurationData): void => {
    setFleetConfig(values, true);
    navigate('/onboarding/voice-ai');
  };

  const handleSkipOptional = (): void => {
    const safeConfig: FleetConfigurationData = {
      vehicleCount: Math.max(1, Number(liveValues.vehicleCount) || 10),
      driverCount: Math.max(1, Number(liveValues.driverCount) || 12),
      monthlyShipments: Math.max(0, Number(liveValues.monthlyShipments) || 0),
      operationalRegions: liveValues.operationalRegions,
      ownershipType: liveValues.ownershipType,
      vehicleCategories:
        liveValues.vehicleCategories.length > 0 ? liveValues.vehicleCategories : ['Heavy trucks'],
    };
    setFleetConfig(safeConfig, true);
    navigate('/onboarding/voice-ai');
  };

  return (
    <OnboardingLayout
      stepId="fleet"
      title="Configure your fleet profile"
      description="Share your fleet size, ownership model and vehicle types to tailor voice workflows."
    >
      <form
        id="fleet-config-form"
        onSubmit={(e) => void handleSubmit(onSubmit)(e)}
        noValidate
        className="space-y-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="vehicle-count" className="block text-sm font-semibold text-navy">
              Number of vehicles
            </label>
            <input
              id="vehicle-count"
              type="number"
              min={1}
              {...register('vehicleCount')}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-navy/20 bg-surface px-3.5 py-2 text-sm text-navy"
            />
            {errors.vehicleCount ? (
              <p role="alert" className="mt-1 text-xs font-semibold text-coral-deep">
                {errors.vehicleCount.message}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="driver-count" className="block text-sm font-semibold text-navy">
              Number of drivers
            </label>
            <input
              id="driver-count"
              type="number"
              min={1}
              {...register('driverCount')}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-navy/20 bg-surface px-3.5 py-2 text-sm text-navy"
            />
            {errors.driverCount ? (
              <p role="alert" className="mt-1 text-xs font-semibold text-coral-deep">
                {errors.driverCount.message}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="monthly-shipments" className="block text-sm font-semibold text-navy">
              Average monthly shipments
            </label>
            <input
              id="monthly-shipments"
              type="number"
              min={0}
              {...register('monthlyShipments')}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-navy/20 bg-surface px-3.5 py-2 text-sm text-navy"
            />
            {errors.monthlyShipments ? (
              <p role="alert" className="mt-1 text-xs font-semibold text-coral-deep">
                {errors.monthlyShipments.message}
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <span className="block text-sm font-semibold text-navy">Fleet ownership type</span>
          <div
            role="radiogroup"
            aria-label="Fleet ownership type"
            className="mt-2.5 grid grid-cols-1 gap-3 md:grid-cols-3"
          >
            {OWNERSHIP_OPTIONS.map((opt) => (
              <SelectionCard
                key={opt.value}
                type="radio"
                selected={liveValues.ownershipType === opt.value}
                onSelect={() => setValue('ownershipType', opt.value, { shouldValidate: true })}
                title={opt.value}
                description={opt.description}
              />
            ))}
          </div>
        </div>

        <MultiSelectField
          label="Vehicle categories"
          options={VEHICLE_CATEGORY_OPTIONS}
          selected={liveValues.vehicleCategories}
          onChange={(next) => setValue('vehicleCategories', next, { shouldValidate: true })}
          error={errors.vehicleCategories?.message}
        />

        <MultiSelectField
          label="Operational regions (optional)"
          options={OPERATIONAL_REGION_OPTIONS}
          selected={liveValues.operationalRegions}
          onChange={(next) => setValue('operationalRegions', next)}
        />

        <FleetConfigurationCard
          config={{
            ...liveValues,
            vehicleCount: Number(liveValues.vehicleCount) || 0,
            driverCount: Number(liveValues.driverCount) || 0,
            monthlyShipments: Number(liveValues.monthlyShipments) || 0,
          }}
        />
      </form>

      <OnboardingFooter
        formId="fleet-config-form"
        isSubmitting={isSubmitting}
        onBack={() => {
          setFleetConfig(liveValues, false);
          navigate('/onboarding/company');
        }}
        onSkip={handleSkipOptional}
        skipLabel="Skip optional details"
        onSaveAndExit={() => {
          setFleetConfig(liveValues, false);
          navigate('/');
        }}
      />
    </OnboardingLayout>
  );
}
