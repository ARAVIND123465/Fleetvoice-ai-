import { z } from 'zod';

const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;

export const shipmentFormSchema = z
  .object({
    referenceNumber: z
      .string()
      .trim()
      .min(4, 'Shipment reference ID is required (e.g., SHP-4901).')
      .max(24, 'Reference ID must be under 24 characters.'),
    customerId: z.string().min(1, 'Select a simulated customer.'),
    category: z.enum([
      'General freight',
      'E-commerce',
      'Refrigerated cargo',
      'Retail distribution',
      'Industrial goods',
      'Express delivery',
      'Other',
    ]),
    cargoDescription: z
      .string()
      .trim()
      .min(3, 'Cargo description is required.')
      .max(120, 'Keep description concise.'),
    packageCount: z.coerce
      .number()
      .int('Must be whole packages')
      .min(1, 'At least 1 package required.'),
    weightValue: z.coerce.number().positive('Cargo weight must be greater than zero.'),
    weightUnit: z.enum(['kg', 'tons']),
    volumeCbm: z.coerce.number().positive('Volume must be greater than zero.'),
    specialHandling: z.string().max(120).optional(),
    temperatureRequirement: z.string().max(40).optional(),
    pickupWarehouseId: z.string().min(1, 'Select pickup warehouse.'),
    destination: z.string().trim().min(2, 'Delivery location is required.'),
    region: z.enum(['Karnataka & South', 'Tamil Nadu', 'Telangana & Deccan', 'Kerala']),
    pickupDate: z.string().regex(isoDatePattern, 'Enter valid pickup date.'),
    pickupTime: z.string().min(3, 'Enter pickup time.'),
    expectedDeliveryDate: z.string().regex(isoDatePattern, 'Enter valid expected delivery date.'),
    expectedDeliveryTime: z.string().min(3, 'Enter expected delivery time.'),
    priority: z.enum(['Standard', 'Priority', 'Urgent']),
    assignedVehicleId: z.string().optional(),
    assignedDriverId: z.string().optional(),
    notes: z.string().max(400).optional(),
  })
  .refine((data) => data.expectedDeliveryDate >= data.pickupDate, {
    message: 'Expected delivery date cannot precede pickup date.',
    path: ['expectedDeliveryDate'],
  });

export type ShipmentFormValues = z.infer<typeof shipmentFormSchema>;

export const customerFormSchema = z.object({
  companyName: z.string().trim().min(2, 'Company name is required.'),
  contactPerson: z.string().trim().min(2, 'Demonstration contact person is required.'),
  demoContactDetails: z.string().trim().min(5, 'Demonstration contact placeholder is required.'),
  category: z.enum([
    'Retail Distribution',
    'Automotive & Industrial',
    'Pharma & Cold-Chain',
    'FMCG & Foods',
    'E-Commerce Fulfillment',
  ]),
  billingAddressPlaceholder: z.string().trim().min(4, 'Address placeholder is required.'),
  preferredLanguage: z.enum(['English', 'Tamil', 'Hindi', 'Kannada']),
  region: z.enum(['Karnataka & South', 'Tamil Nadu', 'Telangana & Deccan', 'Kerala']),
});

export type CustomerFormValues = z.infer<typeof customerFormSchema>;

export const warehouseFormSchema = z.object({
  name: z.string().trim().min(2, 'Location name is required.'),
  locationType: z.enum([
    'Warehouse',
    'Distribution center',
    'Fleet depot',
    'Customer delivery location',
    'Transfer hub',
  ]),
  demoAddress: z.string().trim().min(4, 'Address placeholder is required.'),
  city: z.string().trim().min(2, 'City is required.'),
  state: z.string().trim().min(2, 'State is required.'),
  region: z.enum(['Karnataka & South', 'Tamil Nadu', 'Telangana & Deccan', 'Kerala']),
  operatingHours: z.string().trim().min(2, 'Operating hours are required.'),
  demoContactDetails: z.string().trim().min(4, 'Contact placeholder is required.'),
  loadingInstructions: z.string().trim().min(4, 'Loading instructions are required.'),
});

export type WarehouseFormValues = z.infer<typeof warehouseFormSchema>;
