import type { Invoice, PaymentScenarioKind, PaymentTransaction } from '@/types/invoice.types';

export function simulatePaymentScenario(params: {
  invoice: Invoice;
  scenario: PaymentScenarioKind;
  paymentMethodLabel: string;
}): {
  transaction: PaymentTransaction;
  nextInvoiceStatus: Invoice['status'];
  subscriptionImpactNote: string;
} {
  const { invoice, scenario, paymentMethodLabel } = params;
  const txnId = `TXN-SIM-${Date.now().toString().slice(-4)}`;
  const timestamp = 'Just now (Simulated)';

  if (scenario === 'Successful payment' || scenario === 'Payment retry') {
    return {
      transaction: {
        id: txnId,
        workspaceId: invoice.workspaceId,
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        transactionDateLabel: timestamp,
        paymentMethodLabel,
        amountMinorUnits: invoice.totalMinorUnits,
        currency: invoice.currency,
        status: 'Successful',
        scenarioKind: scenario,
        referenceIdentifier: `SIM-OK-${txnId.slice(-4)}`,
        timelineSteps: [
          `${scenario} triggered inside simulation workbench`,
          'Authorization mock verification succeeded',
          `Demonstration invoice ${invoice.invoiceNumber} marked Paid`,
        ],
      },
      nextInvoiceStatus: 'Paid',
      subscriptionImpactNote: 'Workspace subscription remains Active (Simulated).',
    };
  }

  if (scenario === 'Payment pending') {
    return {
      transaction: {
        id: txnId,
        workspaceId: invoice.workspaceId,
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        transactionDateLabel: timestamp,
        paymentMethodLabel,
        amountMinorUnits: invoice.totalMinorUnits,
        currency: invoice.currency,
        status: 'Pending',
        scenarioKind: scenario,
        referenceIdentifier: `SIM-PEND-${txnId.slice(-4)}`,
        timelineSteps: [
          'Pending wire / settlement preview recorded',
          'Awaiting simulated clearing confirmation',
        ],
      },
      nextInvoiceStatus: 'Open',
      subscriptionImpactNote: 'Grace period active while simulated settlement is pending.',
    };
  }

  if (scenario === 'Cancelled checkout') {
    return {
      transaction: {
        id: txnId,
        workspaceId: invoice.workspaceId,
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        transactionDateLabel: timestamp,
        paymentMethodLabel,
        amountMinorUnits: invoice.totalMinorUnits,
        currency: invoice.currency,
        status: 'Cancelled',
        scenarioKind: scenario,
        referenceIdentifier: `SIM-CANC-${txnId.slice(-4)}`,
        failureReason: 'Operator cancelled demonstration payment flow prior to submission.',
        timelineSteps: ['Demonstration checkout preview aborted cleanly'],
      },
      nextInvoiceStatus: invoice.status,
      subscriptionImpactNote: 'No subscription status mutation performed.',
    };
  }

  if (scenario === 'Refund preview') {
    return {
      transaction: {
        id: txnId,
        workspaceId: invoice.workspaceId,
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        transactionDateLabel: timestamp,
        paymentMethodLabel,
        amountMinorUnits: invoice.totalMinorUnits,
        currency: invoice.currency,
        status: 'Refunded',
        scenarioKind: scenario,
        referenceIdentifier: `SIM-REFUND-${txnId.slice(-4)}`,
        timelineSteps: [
          'Simulated refund preview approved by Billing Administrator',
          `Demonstration invoice ${invoice.invoiceNumber} transitioned to Refunded`,
        ],
      },
      nextInvoiceStatus: 'Refunded',
      subscriptionImpactNote: 'Credit refund preview recorded without calling financial rails.',
    };
  }

  // Failed payment | Expired payment method
  return {
    transaction: {
      id: txnId,
      workspaceId: invoice.workspaceId,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      transactionDateLabel: timestamp,
      paymentMethodLabel,
      amountMinorUnits: invoice.totalMinorUnits,
      currency: invoice.currency,
      status: 'Failed',
      scenarioKind: scenario,
      referenceIdentifier: `SIM-FAIL-${txnId.slice(-4)}`,
      failureReason:
        scenario === 'Expired payment method'
          ? 'Simulated failure: Selected demonstration method expiry date elapsed.'
          : 'Simulated authorization failure for testing grace-period and retry flows.',
      timelineSteps: [
        `${scenario} executed in sandbox mode`,
        'Notification queued for Billing Administrator (In-app only)',
        'Invoice transitioned to Past due; critical operational features remain accessible',
      ],
    },
    nextInvoiceStatus: 'Past due',
    subscriptionImpactNote:
      'Subscription enters simulated Past due preview; critical incident & fleet tracking tools remain unblocked.',
  };
}
