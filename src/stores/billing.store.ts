import { create } from 'zustand';
import { INITIAL_INVOICES } from '@/data/invoices.mock';
import {
  DEFAULT_BILLING_COST_CONFIG,
  INITIAL_BILLING_ACTIVITY,
  INITIAL_BILLING_ALERTS,
  INITIAL_BILLING_PROFILES,
  INITIAL_BUDGET_CONFIGS,
} from '@/data/subscriptions.mock';
import { INITIAL_PAYMENT_METHODS, INITIAL_PAYMENT_TRANSACTIONS } from '@/data/transactions.mock';
import type { BillingAlertValues } from '@/schemas/billingAlert.schema';
import type { BillingProfileValues, PaymentMethodPreviewValues } from '@/schemas/billing.schema';
import { simulatePaymentScenario } from '@/services/mockBilling.service';
import type {
  BillingActivityEntry,
  BillingAlert,
  BillingProfile,
  BillingRole,
  BudgetConfiguration,
  CostEstimationConfiguration,
} from '@/types/billing.types';
import type {
  Invoice,
  PaymentMethodPreview,
  PaymentScenarioKind,
  PaymentTransaction,
} from '@/types/invoice.types';
import { useNotificationsStore } from './notifications.store';

function cloneInvoices(): Invoice[] {
  return INITIAL_INVOICES.map((i) => ({
    ...i,
    lineItems: i.lineItems.map((l) => ({ ...l })),
  }));
}

function cloneMethods(): PaymentMethodPreview[] {
  return INITIAL_PAYMENT_METHODS.map((m) => ({ ...m }));
}

function cloneTransactions(): PaymentTransaction[] {
  return INITIAL_PAYMENT_TRANSACTIONS.map((t) => ({
    ...t,
    timelineSteps: [...t.timelineSteps],
  }));
}

export interface BillingStoreState {
  profiles: BillingProfile[];
  budgets: BudgetConfiguration[];
  alerts: BillingAlert[];
  invoices: Invoice[];
  paymentMethods: PaymentMethodPreview[];
  transactions: PaymentTransaction[];
  costConfig: CostEstimationConfiguration;
  activity: BillingActivityEntry[];
  mockBillingRoleOverride: BillingRole | null;

  setMockBillingRoleOverride: (role: BillingRole | null) => void;
  updateBillingProfile: (workspaceId: string, values: BillingProfileValues) => void;
  updateBudgetConfig: (workspaceId: string, patch: Partial<BudgetConfiguration>) => void;
  createBillingAlert: (workspaceId: string, values: BillingAlertValues) => BillingAlert;
  toggleBillingAlert: (alertId: string) => void;

  addPaymentMethodPreview: (
    workspaceId: string,
    values: PaymentMethodPreviewValues,
  ) => PaymentMethodPreview;
  setDefaultPaymentMethod: (workspaceId: string, methodId: string) => void;
  removePaymentMethodPreview: (methodId: string) => void;

  runSimulatedPayment: (params: {
    invoiceId: string;
    scenario: PaymentScenarioKind;
    paymentMethodLabel: string;
  }) => PaymentTransaction | null;

  updateCostConfig: (patch: Partial<CostEstimationConfiguration>) => void;
  resetBillingStore: () => void;
}

export const useBillingStore = create<BillingStoreState>((set, get) => ({
  profiles: INITIAL_BILLING_PROFILES.map((p) => ({ ...p })),
  budgets: INITIAL_BUDGET_CONFIGS.map((b) => ({ ...b })),
  alerts: INITIAL_BILLING_ALERTS.map((a) => ({ ...a })),
  invoices: cloneInvoices(),
  paymentMethods: cloneMethods(),
  transactions: cloneTransactions(),
  costConfig: { ...DEFAULT_BILLING_COST_CONFIG },
  activity: INITIAL_BILLING_ACTIVITY.map((act) => ({ ...act })),
  mockBillingRoleOverride: null,

  setMockBillingRoleOverride: (mockBillingRoleOverride) => set({ mockBillingRoleOverride }),

  updateBillingProfile: (workspaceId, values) =>
    set((state) => ({
      profiles: state.profiles.map((p) =>
        p.workspaceId === workspaceId ? { ...p, ...values } : p,
      ),
      activity: [
        {
          id: `BACT-${Date.now().toString().slice(-4)}`,
          workspaceId,
          timestampLabel: 'Just now (Simulated)',
          actor: values.billingContactName,
          category: 'Settings',
          summary: `Updated demonstration billing profile (${values.currency}, ${values.billingFrequency}).`,
        },
        ...state.activity,
      ],
    })),

  updateBudgetConfig: (workspaceId, patch) =>
    set((state) => ({
      budgets: state.budgets.map((b) => (b.workspaceId === workspaceId ? { ...b, ...patch } : b)),
    })),

  createBillingAlert: (workspaceId, values) => {
    const created: BillingAlert = {
      id: `BAL-${Math.floor(300 + Math.random() * 680)}`,
      workspaceId,
      name: values.name.trim(),
      triggerKind: values.triggerKind,
      resourceType: values.resourceType,
      thresholdPctOrAmount: values.thresholdPctOrAmount,
      recipientRole: values.recipientRole,
      channelPreference: values.channelPreference,
      enabled: true,
    };

    set((state) => ({ alerts: [created, ...state.alerts] }));
    useNotificationsStore.getState().addNotification({
      id: `notif-alert-${Date.now().toString().slice(-4)}`,
      workspaceId,
      category: 'System',
      title: `Created billing alert: ${created.name}`,
      message: `Monitors ${created.resourceType} at ${created.thresholdPctOrAmount} (${created.channelPreference}).`,
      timestampLabel: 'Just now',
      read: false,
      targetRoute: '/app/billing/alerts',
      severity: 'powder',
    });

    return created;
  },

  toggleBillingAlert: (alertId) =>
    set((state) => ({
      alerts: state.alerts.map((a) => (a.id === alertId ? { ...a, enabled: !a.enabled } : a)),
    })),

  addPaymentMethodPreview: (workspaceId, values) => {
    const created: PaymentMethodPreview = {
      id: `PM-DEMO-${Date.now().toString().slice(-3)}`,
      workspaceId,
      kind: values.kind,
      issuerOrLabel: values.issuerOrLabel.trim(),
      maskedIdentifier: values.maskedIdentifier.trim(),
      isDefault: false,
      expiryPreview: values.expiryPreview.trim(),
      billingContact: values.billingContact.trim(),
      status: 'Active Preview',
    };
    set((state) => ({ paymentMethods: [...state.paymentMethods, created] }));
    return created;
  },

  setDefaultPaymentMethod: (workspaceId, methodId) =>
    set((state) => ({
      paymentMethods: state.paymentMethods.map((m) =>
        m.workspaceId === workspaceId ? { ...m, isDefault: m.id === methodId } : m,
      ),
    })),

  removePaymentMethodPreview: (methodId) =>
    set((state) => ({
      paymentMethods: state.paymentMethods.filter((m) => m.id !== methodId),
    })),

  runSimulatedPayment: ({ invoiceId, scenario, paymentMethodLabel }) => {
    const inv = get().invoices.find((i) => i.id === invoiceId);
    if (!inv) return null;

    const { transaction, nextInvoiceStatus, subscriptionImpactNote } = simulatePaymentScenario({
      invoice: inv,
      scenario,
      paymentMethodLabel,
    });

    set((state) => ({
      transactions: [transaction, ...state.transactions],
      invoices: state.invoices.map((i) =>
        i.id === invoiceId ? { ...i, status: nextInvoiceStatus } : i,
      ),
      activity: [
        {
          id: `BACT-${Date.now().toString().slice(-4)}`,
          workspaceId: inv.workspaceId,
          timestampLabel: 'Just now (Simulated)',
          actor: 'Billing Simulation Workbench',
          category: 'Payment (Sim)',
          summary: `${scenario} on ${inv.invoiceNumber}: ${transaction.status} (${subscriptionImpactNote})`,
        },
        ...state.activity,
      ],
    }));

    if (transaction.status === 'Failed') {
      useNotificationsStore.getState().addNotification({
        id: `notif-pay-${Date.now().toString().slice(-4)}`,
        workspaceId: inv.workspaceId,
        category: 'System',
        title: `Simulated payment failure · ${inv.invoiceNumber}`,
        message: transaction.failureReason ?? 'Simulated retry recommended.',
        timestampLabel: 'Just now',
        read: false,
        targetRoute: '/app/billing/transactions',
        severity: 'coral',
      });
    }

    return transaction;
  },

  updateCostConfig: (patch) =>
    set((state) => ({
      costConfig: { ...state.costConfig, ...patch },
    })),

  resetBillingStore: () =>
    set({
      profiles: INITIAL_BILLING_PROFILES.map((p) => ({ ...p })),
      budgets: INITIAL_BUDGET_CONFIGS.map((b) => ({ ...b })),
      alerts: INITIAL_BILLING_ALERTS.map((a) => ({ ...a })),
      invoices: cloneInvoices(),
      paymentMethods: cloneMethods(),
      transactions: cloneTransactions(),
      costConfig: { ...DEFAULT_BILLING_COST_CONFIG },
      activity: INITIAL_BILLING_ACTIVITY.map((act) => ({ ...act })),
      mockBillingRoleOverride: null,
    }),
}));
