import { z } from 'zod';

export const incidentFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, 'Incident title is required (minimum 5 characters).')
    .max(120, 'Keep incident title under 120 characters.'),
  category: z.enum([
    'Vehicle breakdown',
    'Shipment delay',
    'Warehouse waiting',
    'Loading delay',
    'Unloading delay',
    'Driver unavailable',
    'Cargo damage',
    'Missing cargo',
    'Delivery failure',
    'Route deviation',
    'Tracking unavailable',
    'Customer unavailable',
    'Document expiry',
    'Vehicle maintenance issue',
    'Reported safety concern',
    'Other operational exception',
  ]),
  severity: z.enum(['Critical', 'High', 'Medium', 'Low', 'Informational']),
  region: z.enum(['Karnataka & South', 'Tamil Nadu', 'Telangana & Deccan', 'Kerala']),
  description: z
    .string()
    .trim()
    .min(10, 'Provide a concise operational description (min 10 characters).'),
  reportedLocation: z.string().trim().min(3, 'Reported location or highway hub is required.'),
  reportedTimestamp: z.string().trim().min(4, 'Reported timestamp label is required.'),
  shipmentId: z.string().optional(),
  tripId: z.string().optional(),
  vehicleId: z.string().optional(),
  driverId: z.string().optional(),
  warehouseId: z.string().optional(),
  source: z.enum([
    'Manual operator report',
    'Simulated driver voice call',
    'Simulated customer voice call',
    'Simulated tracking alert',
    'Simulated geofence event',
    'Simulated workflow',
    'Simulated system detection',
  ]),
  assignedOperator: z.string().trim().min(2, 'Assign an operator or Unassigned.'),
  operationalImpact: z.string().trim().min(4, 'Describe the operational impact.'),
  supportingNotes: z.string().optional(),
});

export type IncidentFormValues = z.infer<typeof incidentFormSchema>;

export const rootCauseSchema = z.object({
  confirmedCause: z.string().trim(),
  reviewStatus: z.enum(['Pending Investigation', 'Cause Unknown', 'Human Reviewed']),
  supportingEvidence: z.string().trim().min(3, 'Supporting evidence reference is required.'),
  operationalImpact: z.string().trim().min(3, 'Operational impact summary is required.'),
  correctiveActions: z.string().trim(),
  preventiveActions: z.string().trim(),
  assignedReviewer: z.string().trim().min(2, 'Reviewer name is required.'),
});

export type RootCauseFormValues = z.infer<typeof rootCauseSchema>;

export const resolutionClosureSchema = z.object({
  finalDescription: z
    .string()
    .trim()
    .min(8, 'Enter a final resolution note before closing the incident.'),
  relatedShipmentOutcome: z.string().trim().min(3, 'Record related shipment outcome.'),
  relatedVehicleOutcome: z.string().trim().min(3, 'Record related vehicle outcome.'),
  finalOperationalImpact: z.string().trim().min(3, 'Summarize final operational impact.'),
  followUpRequirements: z.string().optional(),
});

export type ResolutionClosureFormValues = z.infer<typeof resolutionClosureSchema>;
