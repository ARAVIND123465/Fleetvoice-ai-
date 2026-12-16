import type { VoiceLanguage } from './onboarding.types';
import type {
  DocumentStatus,
  DocumentVerificationStatus,
  RequiredLicenseCategory,
  WorkspaceRegion,
} from './fleet.types';

export type DriverAvailability =
  | 'Available'
  | 'Assigned'
  | 'On duty'
  | 'Off duty'
  | 'On leave'
  | 'Unavailable'
  | 'Inactive';

export type DriverEmploymentType = 'Full-time' | 'Contract' | 'Third-party';

export type DriverDocumentCategory =
  | 'Driving license'
  | 'Training certificate'
  | 'Employment verification placeholder';

export interface DriverDocument {
  id: string;
  workspaceId: string;
  entityKind: 'driver';
  driverId: string;
  driverName: string;
  documentType: DriverDocumentCategory;
  issueDate: string;
  expiryDate: string;
  status: DocumentStatus;
  verificationStatus: DocumentVerificationStatus;
  reminderDaysBefore: number;
  filePreviewName?: string;
}

export interface DriverAvailabilityPeriod {
  id: string;
  type: 'Shift window' | 'Scheduled leave' | 'Rest interval';
  startDate: string;
  endDate: string;
  note: string;
}

export interface Driver {
  id: string;
  workspaceId: string;
  driverCode: string;
  fullName: string;
  demoPhone: string;
  email?: string;
  preferredLanguage: VoiceLanguage;
  spokenLanguages: VoiceLanguage[];
  employmentType: DriverEmploymentType;
  region: WorkspaceRegion;
  homeDepot: string;
  experienceYears: number;
  licenseCategory: RequiredLicenseCategory;
  demoLicenseNumber: string;
  licenseExpiry: string;
  availability: DriverAvailability;
  emergencyContactPlaceholder: string;
  assignedVehicleId: string | null;
  currentShipmentId: string | null;
  lastReportedLocation: string;
  lastCheckInAt: string;
  notes?: string;
  schedulePeriods: DriverAvailabilityPeriod[];
  archived: boolean;
  updatedAt: string;
}

export type CheckInConditionStatus = 'Normal' | 'Delayed' | 'Mechanical issue' | 'Dock waiting';

export interface DriverCheckIn {
  id: string;
  workspaceId: string;
  driverId: string;
  driverName: string;
  vehicleId: string | null;
  vehicleReg: string;
  shipmentId: string;
  timestamp: string;
  language: VoiceLanguage;
  reportedLocation: string;
  reportedVehicleCondition: string;
  reportedShipmentStatus: CheckInConditionStatus;
  reportedIssue: string;
  voiceAgentName: string;
  conversationId: string;
  incidentId: string | null;
  followUpRequired: boolean;
  driverSafelyParkedConfirmed: boolean;
}
