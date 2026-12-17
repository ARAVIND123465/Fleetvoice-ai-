import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { CUSTOMER_CATEGORIES } from '@/data/customers.mock';
import { OPERATIONAL_REGIONS } from '@/data/fleet.mock';
import { customerFormSchema, type CustomerFormValues } from '@/schemas/shipment.schema';

interface CustomerFormProps {
  onAddCustomer: (values: CustomerFormValues) => void;
}

export function CustomerForm({ onAddCustomer }: CustomerFormProps): JSX.Element {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: {
      companyName: '',
      contactPerson: '',
      demoContactDetails: '+91-80-4000-0999 · dock@customer-demo.example',
      category: 'Retail Distribution',
      billingAddressPlaceholder: 'Industrial Park Demo Address, Bengaluru',
      preferredLanguage: 'English',
      region: 'Karnataka & South',
    },
  });

  const handleValid = (values: CustomerFormValues): void => {
    onAddCustomer(values);
    reset();
  };

  const inputClass =
    'mt-1 h-9 w-full rounded-xl border border-navy/15 bg-frost/70 px-3 text-xs text-navy';

  return (
    <form onSubmit={handleSubmit(handleValid)} noValidate className="fv-card space-y-4 p-5 text-xs">
      <h2 className="font-display text-lg font-semibold text-navy">
        Add Fictional Demonstration Customer
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="font-semibold text-navy">
          Company Name *
          <input
            {...register('companyName')}
            placeholder="Southern Cold Retail"
            className={inputClass}
          />
          {errors.companyName ? (
            <span className="mt-1 block text-[11px] text-coral-deep">
              {errors.companyName.message}
            </span>
          ) : null}
        </label>

        <label className="font-semibold text-navy">
          Demo Contact Person *
          <input
            {...register('contactPerson')}
            placeholder="Asha M. (Demo)"
            className={inputClass}
          />
        </label>

        <label className="font-semibold text-navy">
          Demo Contact Details *
          <input {...register('demoContactDetails')} className={inputClass} />
        </label>

        <label className="font-semibold text-navy">
          Category *
          <select {...register('category')} className={inputClass}>
            {CUSTOMER_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="font-semibold text-navy">
          Preferred Language *
          <select {...register('preferredLanguage')} className={inputClass}>
            <option value="English">English</option>
            <option value="Tamil">Tamil</option>
            <option value="Hindi">Hindi</option>
            <option value="Kannada">Kannada</option>
          </select>
        </label>

        <label className="font-semibold text-navy">
          Region *
          <select {...register('region')} className={inputClass}>
            {OPERATIONAL_REGIONS.filter((r) => r !== 'All Regions').map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>

        <label className="font-semibold text-navy sm:col-span-2">
          Billing Address Placeholder *
          <input {...register('billingAddressPlaceholder')} className={inputClass} />
        </label>
      </div>

      <div className="flex justify-end">
        <button type="submit" className="btn-primary gap-1.5 text-xs">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Simulated Customer
        </button>
      </div>
    </form>
  );
}
