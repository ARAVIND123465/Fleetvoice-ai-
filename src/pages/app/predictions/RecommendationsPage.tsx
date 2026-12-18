import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePredictionAssessment } from '@/hooks/usePredictionAssessment';
import { useAuthStore } from '@/stores/auth.store';
import type { OperationalRecommendation, RecommendationStatus } from '@/types/prediction.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { RecommendationCard } from '@/components/predictions/recommendations/RecommendationCard';
import { RecommendationReviewDialog } from '@/components/predictions/recommendations/RecommendationReviewDialog';

const STATUS_FILTERS: ReadonlyArray<'All' | RecommendationStatus> = [
  'All',
  'New',
  'Under review',
  'Accepted for planning',
  'Dismissed',
  'Expired',
  'Completed',
];

export default function RecommendationsPage(): JSX.Element {
  const {
    activeWorkspace,
    workspaceRecommendations,
    reviewRecommendation,
    acceptRecommendationToApprovalQueue,
  } = usePredictionAssessment();
  const actorName = useAuthStore((s) => s.user.fullName);

  const [statusFilter, setStatusFilter] = useState<'All' | RecommendationStatus>('All');
  const [modalRec, setModalRec] = useState<OperationalRecommendation | null>(null);
  const [modalMode, setModalMode] = useState<'accept' | 'dismiss' | 'review' | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      workspaceRecommendations.filter((r) => statusFilter === 'All' || r.status === statusFilter),
    [workspaceRecommendations, statusFilter],
  );

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Human-in-the-Loop Planning`}
        title="AI Recommendation Center"
        description="Review prioritized bottleneck and exception recommendations. Accepting routes proposals to the Approval Center and NEVER triggers automated execution."
        badgeLabel="Human Approval Enforced"
        badgeTone="coral"
        actions={
          <Link
            to="/app/predictions"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Predictive Hub
          </Link>
        }
      />

      {banner ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-success/30 bg-success-soft px-4 py-3 text-xs font-semibold text-success"
        >
          <span>{banner}</span>
          <Link to="/app/approvals" className="text-navy underline">
            Inspect Approval Center →
          </Link>
        </div>
      ) : null}

      <div className="fv-card flex flex-wrap gap-1.5 p-3 text-xs">
        {STATUS_FILTERS.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-xl px-3 py-1.5 font-semibold ${
              statusFilter === st
                ? 'bg-navy text-frost'
                : 'border border-navy/15 bg-surface text-navy hover:bg-powder-soft'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No recommendations in this status"
          description="Select All statuses to inspect full workspace guidance."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((rec) => (
            <RecommendationCard
              key={rec.id}
              recommendation={rec}
              onOpenAction={(target, mode) => {
                setModalRec(target);
                setModalMode(mode);
              }}
            />
          ))}
        </div>
      )}

      <RecommendationReviewDialog
        recommendation={modalRec}
        mode={modalMode}
        onClose={() => {
          setModalRec(null);
          setModalMode(null);
        }}
        onConfirmAccept={(recId, note) => {
          const res = acceptRecommendationToApprovalQueue({
            recommendationId: recId,
            actorName,
            note,
          });
          if (res.ok) {
            setBanner(
              `Queued recommendation ${recId} into Approval Center (${res.approvalId}); human sign-off remains required.`,
            );
          }
        }}
        onConfirmDismissOrReview={(recId, mode, note) => {
          reviewRecommendation({
            recommendationId: recId,
            status: mode === 'dismiss' ? 'Dismissed' : 'Under review',
            note,
          });
          setBanner(
            `Updated recommendation ${recId} status to ${mode === 'dismiss' ? 'Dismissed' : 'Under review'}.`,
          );
        }}
      />
    </PageContainer>
  );
}
