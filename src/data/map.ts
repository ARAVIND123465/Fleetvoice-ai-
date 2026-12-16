export interface SimulatedPinSummary {
  vehicleId: string;
  shipmentId: string;
  location: string;
  summary: string;
  language: string;
  depotAction: string;
  customerUpdate: string;
  systemSync: string;
}

export const SIMULATED_BREAKDOWN_PIN: SimulatedPinSummary = {
  vehicleId: 'KA-01',
  shipmentId: 'SHP-4812',
  location: 'Near Salem',
  summary: 'Driver verified on shipment SHP-4812; reported engine overheating on NH-44.',
  language: 'Tamil (driver) · English (depot)',
  depotAction: 'Salem depot notified; recovery approval granted',
  customerUpdate: 'Revised delivery ETA (+90 min) confirmed',
  systemSync: 'Dispatcher notified · Ticket #SIM-402 logged',
};
