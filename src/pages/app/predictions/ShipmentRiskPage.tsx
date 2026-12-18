import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePredictionAssessment } from '@/hooks/usePredictionAssessment';
import type { RiskCategory, ShipmentDelayAssessment } from '@/types/prediction.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { RiskAssessmentCard } from '@/components/predictions/dashboard/RiskAssessmentCard';
import { PredictionDetailDrawer } from '@/components/predictions/shipment-risk/PredictionDetailDrawer';

const RISK_FILTERS: ReadonlyArray<'All' | RiskCategory> = [
  'All',
  'High',
  'Medium',
  'Low',
  'Unknown',
];

export default function ShipmentRiskPage(): JSX.Element {
  const { activeWorkspace, shipmentRisks } = usePredictionAssessment();
  const [riskFilter, setRiskFilter] = useState<'All' | RiskCategory>('All');
  const [search, setSearch] = useState('');
  const [drawerItem, setDrawerItem] = useState<ShipmentDelayAssessment | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shipmentRisks.filter((r) => {
      if (riskFilter !== 'All' && r.risk.category !== riskFilter) return false;
      if (!q) return true;
      return (
        r.shipmentId.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.corridor.toLowerCase().includes(q)
      );
    });
  }, [shipmentRisks, riskFilter, search]);

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Rule-Based Scoring`}
        title="Shipment Delay Risk Assessment"
        description="Deterministic risk scores computed from ETA slip, breakdown incidents, warehouse waiting thresholds, and tracking freshness (NOT calibrated probabilities)."
        badgeLabel="Simulation Mode · Non-Calibrated"
        badgeTone="powder"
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

      <div className="fv-card flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
        <input
          type="search"
          aria-label="Search shipment risk assessments"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search shipment ID, customer, or corridor..."
          className="min-w-[240px] flex-1 rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
        />
        <div className="flex flex-wrap gap-1.5">
          {RISK_FILTERS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setRiskFilter(cat)}
              className={`rounded-xl px-3 py-1.5 font-semibold ${
                riskFilter === cat
                  ? 'bg-navy text-frost'
                  : 'border border-navy/15 bg-surface text-navy hover:bg-powder-soft'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No shipment assessments match filter"
          description="Select All categories or clear search terms."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <RiskAssessmentCard key={item.id} assessment={item} onInspect={setDrawerItem} />
          ))}
        </div>
      )}

      <PredictionDetailDrawer assessment={drawerItem} onClose={() => setDrawerItem(null)} />
    </PageContainer>
  );
}
