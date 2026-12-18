import { useMemo, useState } from 'react';
import { ArrowRight, BrainCircuit } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePredictionAssessment } from '@/hooks/usePredictionAssessment';
import type { ShipmentDelayAssessment } from '@/types/prediction.types';
import { DistributionChart } from '@/components/analytics/charts/DistributionChart';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { PredictionDetailDrawer } from '../shipment-risk/PredictionDetailDrawer';
import { RiskAssessmentCard } from './RiskAssessmentCard';

export function PredictiveIntelligenceDashboard(): JSX.Element {
  const {
    activeWorkspace,
    shipmentRisks,
    maintenanceAssessments,
    warehouseAssessments,
    workspaceRecommendations,
    models,
  } = usePredictionAssessment();

  const [drawerItem, setDrawerItem] = useState<ShipmentDelayAssessment | null>(null);

  const summaryCounts = useMemo(() => {
    const high = shipmentRisks.filter((r) => r.risk.category === 'High').length;
    const med = shipmentRisks.filter((r) => r.risk.category === 'Medium').length;
    const low = shipmentRisks.filter((r) => r.risk.category === 'Low').length;
    const reviewShipments = high + med;
    const maintReview = maintenanceAssessments.filter(
      (m) =>
        m.reviewPriority === 'High-priority inspection' ||
        m.reviewPriority === 'Review recommended',
    ).length;
    const whCongested = warehouseAssessments.filter(
      (w) => w.congestionRisk === 'High' || w.congestionRisk === 'Medium',
    ).length;
    const pendingRecs = workspaceRecommendations.filter(
      (r) => r.status === 'New' || r.status === 'Under review',
    ).length;

    return { high, med, low, reviewShipments, maintReview, whCongested, pendingRecs };
  }, [shipmentRisks, maintenanceAssessments, warehouseAssessments, workspaceRecommendations]);

  const navCards = [
    { label: 'Shipment Delay Risk', to: '/app/predictions/shipments' },
    { label: 'Predictive Maintenance', to: '/app/predictions/maintenance' },
    { label: 'Warehouse Congestion', to: '/app/predictions/warehouse-delays' },
    { label: 'Operational Forecasts', to: '/app/predictions/forecasts' },
    { label: 'AI Recommendation Center', to: '/app/predictions/recommendations' },
    { label: 'Model Registry Preview', to: '/app/predictions/models' },
  ] as const;

  return (
    <div className="space-y-6">
      <div className="dark-surface rounded-card border border-navy bg-navy p-5 text-frost shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-coral">
              <BrainCircuit className="h-4 w-4" aria-hidden="true" />
              Simulation Mode — No trained prediction models connected
            </span>
            <h2 className="font-display text-xl font-semibold text-frost">
              {activeWorkspace.organizationName} · Rule-Based Risk &amp; Bottleneck Intelligence
            </h2>
            <p className="max-w-3xl text-xs text-powder">
              All delay scores, maintenance inspection flags, dock queue projections, and
              recommendations are deterministic rules evaluated over mock records. Human sign-off
              remains mandatory.
            </p>
          </div>

          <StatusBadge tone="coral">Zero Trained ML Models Active</StatusBadge>
        </div>

        <nav
          aria-label="Predictive intelligence workspaces"
          className="mt-4 flex flex-wrap gap-2 border-t border-frost/15 pt-3 text-xs"
        >
          {navCards.map((c) => (
            <Link
              key={c.to}
              to={c.to}
              className="inline-flex items-center gap-1 rounded-xl border border-frost/20 bg-surface/10 px-3 py-1.5 font-semibold text-frost hover:bg-surface/20"
            >
              {c.label}
              <ArrowRight className="h-3 w-3 text-coral" aria-hidden="true" />
            </Link>
          ))}
        </nav>
      </div>

      <section className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
        {[
          {
            label: 'Shipments Requiring Risk Review',
            value: summaryCounts.reviewShipments,
            note: 'High + Medium assessments',
          },
          { label: 'High-Risk Shipments', value: summaryCounts.high, note: 'Rule index >= 70' },
          { label: 'Medium-Risk Shipments', value: summaryCounts.med, note: 'Rule index 40–69' },
          { label: 'Low-Risk Shipments', value: summaryCounts.low, note: 'Rule index < 40' },
          {
            label: 'Vehicles Needing Maint. Review',
            value: summaryCounts.maintReview,
            note: 'Human inspection required',
          },
          {
            label: 'Warehouse Queue Bottlenecks',
            value: summaryCounts.whCongested,
            note: 'High or Medium queue pressure',
          },
          {
            label: 'Recommendations Awaiting Review',
            value: summaryCounts.pendingRecs,
            note: 'Never auto-executed',
          },
          {
            label: 'Planned ML Model Specs',
            value: models.length,
            note: 'Status: Not Evaluated',
          },
        ].map((kpi) => (
          <div key={kpi.label} className="fv-card p-4">
            <span className="text-[11px] font-semibold text-navy-muted">{kpi.label}</span>
            <strong className="mt-1 block font-display text-2xl font-bold text-navy">
              {kpi.value}
            </strong>
            <span className="text-[10px] text-navy-muted">{kpi.note}</span>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <DistributionChart
            title="Predicted Delay Risk Distribution (Simulated)"
            subtitle="Deterministic shipment risk scoring categories across active loads"
            data={[
              { label: 'High Risk', value: summaryCounts.high },
              { label: 'Medium Risk', value: summaryCounts.med },
              { label: 'Low Risk', value: summaryCounts.low },
            ]}
          />
        </div>

        <section className="fv-card space-y-3 p-5 text-xs lg:col-span-7">
          <div className="flex items-center justify-between border-b border-navy/10 pb-2">
            <strong className="font-display text-base font-semibold text-navy">
              Upcoming Operational Risk &amp; Bottleneck Timeline
            </strong>
            <Link
              to="/app/predictions/recommendations"
              className="font-semibold text-coral-deep hover:underline"
            >
              Review Recommendations
            </Link>
          </div>
          <ul className="space-y-2">
            {shipmentRisks.slice(0, 4).map((sr) => (
              <li
                key={sr.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-navy/10 bg-frost/70 p-3"
              >
                <div>
                  <strong className="text-navy">
                    {sr.shipmentId} · {sr.corridor}
                  </strong>
                  <p className="text-[11px] text-navy-muted">
                    ETA: {sr.currentEstimatedDeliveryTime} · Completeness: {sr.dataCompletenessPct}%
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge
                    tone={
                      sr.risk.category === 'High'
                        ? 'coral'
                        : sr.risk.category === 'Medium'
                          ? 'powder'
                          : 'success'
                    }
                  >
                    {sr.risk.category} ({sr.risk.numericScore ?? '—'})
                  </StatusBadge>
                  <button
                    type="button"
                    onClick={() => setDrawerItem(sr)}
                    className="rounded-lg border border-navy/15 bg-surface px-2.5 py-1 font-semibold text-navy hover:bg-powder-soft"
                  >
                    Inspect
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="space-y-3">
        <strong className="block font-display text-base font-semibold text-navy">
          Prioritized Shipment Delay Assessments
        </strong>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {shipmentRisks.slice(0, 3).map((item) => (
            <RiskAssessmentCard key={item.id} assessment={item} onInspect={setDrawerItem} />
          ))}
        </div>
      </section>

      <PredictionDetailDrawer assessment={drawerItem} onClose={() => setDrawerItem(null)} />
    </div>
  );
}
