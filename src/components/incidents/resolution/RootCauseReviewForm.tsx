import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Save } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { rootCauseSchema, type RootCauseFormValues } from '@/schemas/incident.schema';
import type { RootCauseReview } from '@/types/incident.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface RootCauseReviewFormProps {
  review: RootCauseReview;
  onSaveReview: (values: RootCauseFormValues) => void;
}

export function RootCauseReviewForm({
  review,
  onSaveReview,
}: RootCauseReviewFormProps): JSX.Element {
  const [savedNotice, setSavedNotice] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RootCauseFormValues>({
    resolver: zodResolver(rootCauseSchema),
    defaultValues: {
      confirmedCause: review.confirmedCause,
      reviewStatus: review.reviewStatus,
      supportingEvidence: review.supportingEvidence,
      operationalImpact: review.operationalImpact,
      correctiveActions: review.correctiveActions,
      preventiveActions: review.preventiveActions,
      assignedReviewer: review.assignedReviewer,
    },
  });

  const inputClass =
    'mt-1 w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-xs text-navy outline-none focus-visible:border-coral';

  return (
    <form
      onSubmit={handleSubmit((vals) => {
        onSaveReview(vals);
        setSavedNotice(true);
      })}
      className="space-y-4 text-xs"
      noValidate
    >
      <div className="fv-card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-navy">
              Human Root Cause Review
            </h2>
            <p className="text-navy-muted">
              Distinguishes verified human conclusions from unconfirmed AI suggestions; drivers are
              never automatically blamed.
            </p>
          </div>
          <StatusBadge tone={review.humanReviewedConclusion ? 'success' : 'powder'}>
            {review.reviewStatus}
          </StatusBadge>
        </div>

        {savedNotice ? (
          <div
            role="status"
            className="flex items-center gap-1.5 rounded-xl border border-success/25 bg-success-soft px-3 py-2 font-semibold text-success"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Root cause review saved to workspace record.
          </div>
        ) : null}

        {review.possibleContributingFactors.length > 0 ? (
          <div className="rounded-xl border border-navy/10 bg-frost/65 p-3">
            <strong className="text-navy">
              Simulated Possible Contributing Factors (Unverified):
            </strong>
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-navy-muted">
              {review.possibleContributingFactors.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="font-semibold text-navy">
            Review Classification *
            <select {...register('reviewStatus')} className={inputClass}>
              <option value="Pending Investigation">Pending Investigation</option>
              <option value="Cause Unknown">Cause Unknown</option>
              <option value="Human Reviewed">Human Reviewed Conclusion</option>
            </select>
          </label>

          <label className="font-semibold text-navy">
            Assigned Reviewer *
            <input {...register('assignedReviewer')} className={inputClass} />
          </label>

          <label className="font-semibold text-navy sm:col-span-2">
            Confirmed Cause (leave blank if Pending / Cause Unknown)
            <input
              {...register('confirmedCause')}
              placeholder="Document confirmed root cause only after evidence verification..."
              className={inputClass}
            />
          </label>

          <label className="font-semibold text-navy sm:col-span-2">
            Supporting Evidence *
            <textarea rows={2} {...register('supportingEvidence')} className={inputClass} />
            {errors.supportingEvidence ? (
              <span className="text-[11px] text-coral-deep">
                {errors.supportingEvidence.message}
              </span>
            ) : null}
          </label>

          <label className="font-semibold text-navy">
            Operational Impact *
            <input {...register('operationalImpact')} className={inputClass} />
          </label>

          <label className="font-semibold text-navy">
            Corrective Actions
            <input {...register('correctiveActions')} className={inputClass} />
          </label>

          <label className="font-semibold text-navy sm:col-span-2">
            Preventive Actions
            <textarea rows={2} {...register('preventiveActions')} className={inputClass} />
          </label>
        </div>

        <div className="flex justify-end">
          <button type="submit" className="btn-primary gap-1.5 text-xs">
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save Root Cause Review
          </button>
        </div>
      </div>
    </form>
  );
}
