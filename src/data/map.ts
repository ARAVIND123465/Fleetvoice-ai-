export type LatLngTuple = [number, number];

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

export interface SimulatedMapVehicle extends SimulatedPinSummary {
  status: 'Breakdown' | 'Delayed' | 'Dock Waiting' | 'On Schedule';
  severity: 'coral' | 'powder' | 'success';
  corridor: string;
  depotName: string;
  customerName: string;
  position: LatLngTuple;
  route: ReadonlyArray<LatLngTuple>;
}

export const SIMULATED_MAP_VEHICLES: ReadonlyArray<SimulatedMapVehicle> = [
  {
    vehicleId: 'KA-01',
    shipmentId: 'SHP-4812',
    status: 'Breakdown',
    severity: 'coral',
    corridor: 'Bengaluru → Coimbatore (NH-44)',
    location: 'Near Salem (NH-44)',
    depotName: 'Bengaluru Hub',
    customerName: 'Coimbatore Receiver',
    position: [11.7401, 78.146],
    route: [
      [12.9716, 77.5946], // Bengaluru Depot
      [12.7409, 77.8253], // Hosur
      [12.5186, 78.2137], // Krishnagiri
      [12.1211, 78.1582], // Dharmapuri
      [11.7401, 78.146], // Near Salem breakdown
      [11.341, 77.7172], // Erode
      [11.0168, 76.9558], // Coimbatore Customer
    ],
    summary: 'Driver verified on shipment SHP-4812; reported engine overheating on NH-44.',
    language: 'Tamil (driver) · English (depot)',
    depotAction: 'Salem depot notified; recovery approval granted',
    customerUpdate: 'Revised delivery ETA (+90 min) confirmed',
    systemSync: 'Dispatcher notified · Ticket #SIM-402 logged',
  },
  {
    vehicleId: 'TN-09',
    shipmentId: 'SHP-4835',
    status: 'Delayed',
    severity: 'powder',
    corridor: 'Chennai → Hosur (NH-48)',
    location: 'Near Krishnagiri Toll',
    depotName: 'Chennai Depot',
    customerName: 'Hosur Plant',
    position: [12.58, 78.18],
    route: [
      [13.0827, 80.2707], // Chennai
      [12.9165, 79.1325], // Vellore
      [12.58, 78.18], // Krishnagiri toll delay
      [12.7409, 77.8253], // Hosur
    ],
    summary: 'Driver confirmed 35-minute toll congestion near Krishnagiri on SHP-4835.',
    language: 'Tamil (driver) · English (dock)',
    depotAction: 'Within 45-min threshold; auto-approved',
    customerUpdate: 'Bay 2 confirmed open until 18:00 IST',
    systemSync: 'TMS ETA updated to 17:30 IST · #SIM-410',
  },
  {
    vehicleId: 'MH-12',
    shipmentId: 'SHP-4841',
    status: 'Dock Waiting',
    severity: 'powder',
    corridor: 'Pune → Nashik (NH-60)',
    location: 'Nashik Gate B',
    depotName: 'Pune Chakan Hub',
    customerName: 'Nashik Warehouse',
    position: [19.9975, 73.7898],
    route: [
      [18.5204, 73.8567], // Pune
      [18.7606, 73.8636], // Chakan
      [19.5771, 74.2079], // Sangamner
      [19.9975, 73.7898], // Nashik Gate B
    ],
    summary: 'Trailer held 45 minutes at Nashik Gate B; supervisor reassigned Bay 4.',
    language: 'Hindi (driver & dock supervisor)',
    depotAction: 'Bay 4 unloading slot secured automatically',
    customerUpdate: 'Dock check-in confirmed; driver alerted',
    systemSync: 'Detention timer closed · Ticket #SIM-415',
  },
  {
    vehicleId: 'KA-05',
    shipmentId: 'SHP-4859',
    status: 'On Schedule',
    severity: 'success',
    corridor: 'Mysuru → Bengaluru (NH-275)',
    location: 'Near Mandya',
    depotName: 'Mysuru Hub',
    customerName: 'Bengaluru DC',
    position: [12.5218, 76.8951],
    route: [
      [12.2958, 76.6394], // Mysuru
      [12.5218, 76.8951], // Mandya
      [12.9716, 77.5946], // Bengaluru
    ],
    summary: 'Scheduled mid-route check-in verified rest break and 70% fuel level.',
    language: 'Kannada (driver)',
    depotAction: 'No exception; routine compliance logged',
    customerUpdate: 'On schedule for 14:20 IST arrival',
    systemSync: 'Check-in verified in TMS · #SIM-418',
  },
];

export const SIMULATED_BREAKDOWN_PIN: SimulatedPinSummary = SIMULATED_MAP_VEHICLES[0];
