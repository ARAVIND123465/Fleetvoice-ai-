import { useMemo } from 'react';
import { getDateRangeMultiplier } from '@/services/mockDashboard.service';
import { useDashboardStore } from '@/stores/dashboard.store';
import type { DashboardMetricsSummary, KPIItemConfig } from '@/types/dashboard.types';

export function useDashboardMetrics(workspaceId: string): {
  metrics: DashboardMetricsSummary;
  filteredVehicleCount: number;
  filteredShipmentCount: number;
  filteredIncidentCount: number;
  filteredConversationCount: number;
} {
  const dateRange = useDashboardStore((s) => s.dateRange);
  const regionFilter = useDashboardStore((s) => s.regionFilter);
  const vehicles = useDashboardStore((s) => s.vehicles);
  const shipments = useDashboardStore((s) => s.shipments);
  const incidents = useDashboardStore((s) => s.incidents);
  const conversations = useDashboardStore((s) => s.conversations);
  const approvals = useDashboardStore((s) => s.approvals);

  return useMemo(() => {
    const matchesRegion = (region: string): boolean =>
      regionFilter === 'All Regions' || region === regionFilter;

    const wsVehicles = vehicles.filter(
      (v) => v.workspaceId === workspaceId && matchesRegion(v.region),
    );
    const wsShipments = shipments.filter(
      (s) => s.workspaceId === workspaceId && matchesRegion(s.region),
    );
    const wsIncidents = incidents.filter(
      (i) => i.workspaceId === workspaceId && matchesRegion(i.region),
    );
    const wsApprovals = approvals.filter(
      (a) =>
        a.workspaceId === workspaceId && matchesRegion(a.region) && a.decisionStatus === 'Pending',
    );

    const { volumeFactor, dayBuckets } = getDateRangeMultiplier(dateRange);
    const wsCalls = conversations.filter(
      (c) =>
        c.workspaceId === workspaceId &&
        matchesRegion(c.region) &&
        (dateRange === 'Last 7 days' || dateRange === 'Last 30 days' || dateRange === 'Custom range'
          ? true
          : dayBuckets.includes(c.dayBucket)),
    );

    const totalVehicles = wsVehicles.length;
    const activeVehicles = wsVehicles.filter(
      (v) => v.status === 'In transit' || v.status === 'Delayed' || v.status === 'At warehouse',
    ).length;
    const activeDrivers = new Set(wsVehicles.map((v) => v.driverName)).size;
    const activeShipments = wsShipments.filter(
      (s) =>
        s.status === 'Scheduled' ||
        s.status === 'Loading' ||
        s.status === 'In transit' ||
        s.status === 'Delayed',
    ).length;

    const baseDelivered = wsShipments.filter(
      (s) => s.status === 'Delivered' || s.status === 'At destination',
    ).length;
    const deliveriesCompleted =
      dateRange === 'Yesterday' ? Math.max(1, baseDelivered) : baseDelivered * volumeFactor;

    const delayedShipments = wsShipments.filter((s) => s.status === 'Delayed').length;

    const baseCallsCount = wsCalls.length;
    const voiceCallsHandled = baseCallsCount * volumeFactor;
    const activeVoiceCalls = wsCalls.filter(
      (c) => c.status === 'Ringing' || c.status === 'Connected' || c.status === 'In progress',
    ).length;
    const aiResolvedCount = wsCalls.filter((c) => c.aiResolved).length * volumeFactor;
    const openIncidents = wsIncidents.filter((i) => i.status !== 'Resolved').length;
    const pendingApprovals = wsApprovals.length;

    const resolvedDurations = wsIncidents
      .map((i) => i.resolutionMinutes)
      .filter((val): val is number => val !== null);
    const avgResolutionTime =
      resolvedDurations.length > 0
        ? Math.round(resolvedDurations.reduce((acc, n) => acc + n, 0) / resolvedDurations.length)
        : 0;

    const kpis: KPIItemConfig[] = [
      {
        id: 'kpi-total-vehicles',
        label: 'Total fleet vehicles',
        value: totalVehicles,
        description: 'Registered units scoped to active filter',
        comparisonLabel: `${activeVehicles} currently active`,
        comparisonDirection: 'neutral',
        tooltip: 'Count of simulated vehicles in this workspace and region.',
        icon: 'truck',
        to: '/app/fleet',
        tone: 'navy',
        sparkline: [totalVehicles, totalVehicles, totalVehicles, totalVehicles],
      },
      {
        id: 'kpi-active-vehicles',
        label: 'Active vehicles',
        value: activeVehicles,
        description: 'In transit, delayed or docked',
        comparisonLabel: `${totalVehicles - activeVehicles} idle or completed`,
        comparisonDirection: 'up',
        tooltip: 'Vehicles actively executing or staging scheduled freight legs.',
        icon: 'navigation',
        to: '/app/tracking',
        tone: 'powder',
        sparkline: [
          Math.max(1, activeVehicles - 1),
          activeVehicles,
          activeVehicles,
          activeVehicles,
        ],
      },
      {
        id: 'kpi-active-drivers',
        label: 'Active drivers',
        value: activeDrivers,
        description: 'Drivers paired to filtered units',
        comparisonLabel: 'Multilingual roster verified',
        comparisonDirection: 'up',
        tooltip: 'Distinct drivers currently assigned on simulated routes.',
        icon: 'users',
        to: '/app/drivers',
        tone: 'powder',
        sparkline: [activeDrivers, activeDrivers, activeDrivers, activeDrivers],
      },
      {
        id: 'kpi-active-shipments',
        label: 'Active shipments',
        value: activeShipments,
        description: 'In-flight, loading or scheduled legs',
        comparisonLabel: `${wsShipments.length} total tracked orders`,
        comparisonDirection: 'neutral',
        tooltip: 'Open shipment orders prior to Delivered or Cancelled state.',
        icon: 'package',
        to: '/app/shipments',
        tone: 'navy',
        sparkline: [activeShipments, activeShipments + 1, activeShipments, activeShipments],
      },
      {
        id: 'kpi-deliveries-completed',
        label: 'Deliveries completed',
        value: deliveriesCompleted,
        description: `${dateRange} simulated completion volume`,
        comparisonLabel: `Scaled for ${dateRange.toLowerCase()}`,
        comparisonDirection: 'up',
        tooltip: 'Completed or at-destination shipments scaled to the selected date window.',
        icon: 'check-circle',
        to: '/app/shipments',
        tone: 'success',
        sparkline: [
          Math.max(1, Math.round(deliveriesCompleted * 0.6)),
          Math.max(1, Math.round(deliveriesCompleted * 0.8)),
          deliveriesCompleted,
          deliveriesCompleted,
        ],
      },
      {
        id: 'kpi-delayed-shipments',
        label: 'Delayed shipments',
        value: delayedShipments,
        description: 'Flagged for late arrival recovery',
        comparisonLabel: delayedShipments > 0 ? 'Proactive ETA calls triggered' : 'Zero delays',
        comparisonDirection: delayedShipments > 0 ? 'down' : 'up',
        tooltip: 'Shipments with Delayed status inside the filtered workspace/region.',
        icon: 'clock-alert',
        to: '/app/shipments',
        tone: delayedShipments > 0 ? 'coral' : 'success',
        sparkline: [delayedShipments + 1, delayedShipments, delayedShipments, delayedShipments],
      },
      {
        id: 'kpi-voice-calls',
        label: 'Voice calls handled',
        value: voiceCallsHandled,
        description: `Simulated volume (${dateRange})`,
        comparisonLabel: `${baseCallsCount} active corridor threads`,
        comparisonDirection: 'up',
        tooltip: 'Derived from workspace voice conversations in the selected window.',
        icon: 'phone',
        to: '/app/conversations',
        tone: 'navy',
        sparkline: [
          Math.max(1, Math.round(voiceCallsHandled * 0.7)),
          Math.max(1, Math.round(voiceCallsHandled * 0.85)),
          voiceCallsHandled,
          voiceCallsHandled,
        ],
      },
      {
        id: 'kpi-active-calls',
        label: 'Active voice calls',
        value: activeVoiceCalls,
        description: 'Ringing, connected or in progress',
        comparisonLabel: 'Live waveform monitor',
        comparisonDirection: 'neutral',
        tooltip: 'Simulated conversations currently active in Live Voice Activity.',
        icon: 'phone-call',
        to: '/app/live-calls',
        tone: activeVoiceCalls > 0 ? 'coral' : 'powder',
        sparkline: [1, Math.max(1, activeVoiceCalls), activeVoiceCalls, activeVoiceCalls],
      },
      {
        id: 'kpi-ai-resolved',
        label: 'AI-resolved conversations',
        value: aiResolvedCount,
        description: 'Closed without human escalation',
        comparisonLabel:
          voiceCallsHandled > 0
            ? `${Math.round((aiResolvedCount / voiceCallsHandled) * 100)}% of handled calls`
            : '0% share',
        comparisonDirection: 'up',
        tooltip: 'Count of simulated conversations resolved directly by the AI workflow.',
        icon: 'bot',
        to: '/app/analytics',
        tone: 'success',
        sparkline: [
          Math.max(0, Math.round(aiResolvedCount * 0.75)),
          aiResolvedCount,
          aiResolvedCount,
          aiResolvedCount,
        ],
      },
      {
        id: 'kpi-open-incidents',
        label: 'Open incidents',
        value: openIncidents,
        description: 'Unresolved breakdown or delay alerts',
        comparisonLabel: `${wsIncidents.length - openIncidents} resolved in window`,
        comparisonDirection: openIncidents > 0 ? 'down' : 'up',
        tooltip: 'Incidents with status Open, Acknowledged, or In Recovery.',
        icon: 'alert-triangle',
        to: '/app/incidents',
        tone: openIncidents > 0 ? 'coral' : 'success',
        sparkline: [openIncidents + 1, openIncidents, openIncidents, openIncidents],
      },
      {
        id: 'kpi-pending-approvals',
        label: 'Pending approvals',
        value: pendingApprovals,
        description: 'Awaiting human operator decision',
        comparisonLabel: pendingApprovals > 0 ? 'Confirmation required' : 'Queue clear',
        comparisonDirection: pendingApprovals > 0 ? 'down' : 'up',
        tooltip: 'AI recovery proposals awaiting dispatcher Approve or Reject decision.',
        icon: 'shield-check',
        to: '/app/approvals',
        tone: pendingApprovals > 0 ? 'coral' : 'success',
        sparkline: [pendingApprovals, pendingApprovals, pendingApprovals, pendingApprovals],
      },
      {
        id: 'kpi-avg-resolution',
        label: 'Avg incident resolution time',
        value: avgResolutionTime,
        unit: 'min',
        description: 'Mean recovery duration (illustrative)',
        comparisonLabel: `${resolvedDurations.length} resolved samples`,
        comparisonDirection: 'up',
        tooltip: 'Mean resolutionMinutes of resolved incidents in the filtered view.',
        icon: 'timer',
        to: '/app/incidents',
        tone: 'powder',
        sparkline: [
          avgResolutionTime + 4,
          avgResolutionTime + 2,
          avgResolutionTime,
          avgResolutionTime,
        ],
      },
    ];

    // Derive chart series consistently from filtered counts and dateRange factor
    const dailyFactorLabels =
      dateRange === 'Today' || dateRange === 'Yesterday'
        ? ['08:00', '10:00', '12:00', '14:00', '16:00']
        : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    const dailyCallsSeries = dailyFactorLabels.map((label, idx) => {
      const share = Math.max(1, Math.round((voiceCallsHandled * (idx + 2)) / 14));
      const resolvedPart = Math.min(share, Math.round((aiResolvedCount * (idx + 2)) / 14));
      return {
        day: label,
        calls: share,
        aiResolved: resolvedPart,
      };
    });

    const resolutionOutcomeSeries = [
      { outcome: 'AI Resolved', count: aiResolvedCount },
      {
        outcome: 'Human Escalated / Pending',
        count: Math.max(0, voiceCallsHandled - aiResolvedCount),
      },
    ];

    const shipmentStatusLabels: ReadonlyArray<string> = [
      'Scheduled',
      'Loading',
      'In transit',
      'Delayed',
      'At destination',
      'Delivered',
    ];
    const shipmentPerformanceSeries = shipmentStatusLabels.map((status) => ({
      status,
      count: wsShipments.filter((s) => s.status === status).length,
    }));

    const fleetStatusLabels: ReadonlyArray<string> = [
      'In transit',
      'At warehouse',
      'Delayed',
      'Breakdown',
      'Idle',
      'Delivery completed',
    ];
    const fleetUtilizationSeries = fleetStatusLabels.map((state) => ({
      state,
      vehicles: wsVehicles.filter((v) => v.status === state).length,
    }));

    const incidentTrendSeries = ['Week 1', 'Week 2', 'Week 3', 'Current'].map((period, idx) => ({
      period,
      incidents: idx === 3 ? wsIncidents.length : Math.max(1, wsIncidents.length + (idx % 2) - 1),
      avgResolutionMins: Math.max(12, avgResolutionTime + (2 - idx) * 2),
    }));

    const languages: ReadonlyArray<string> = ['English', 'Tamil', 'Hindi', 'Kannada'];
    const languageDistributionSeries = languages.map((language) => ({
      language,
      calls: wsCalls.filter((c) => c.language === language).length * volumeFactor,
    }));

    return {
      metrics: {
        kpis,
        dailyCallsSeries,
        resolutionOutcomeSeries,
        shipmentPerformanceSeries,
        fleetUtilizationSeries,
        incidentTrendSeries,
        languageDistributionSeries,
      },
      filteredVehicleCount: wsVehicles.length,
      filteredShipmentCount: wsShipments.length,
      filteredIncidentCount: wsIncidents.length,
      filteredConversationCount: wsCalls.length,
    };
  }, [
    dateRange,
    regionFilter,
    workspaceId,
    vehicles,
    shipments,
    incidents,
    conversations,
    approvals,
  ]);
}
