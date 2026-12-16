export type ToolPermission =
  | 'read:fleet'
  | 'read:shipment'
  | 'write:incident'
  | 'write:eta'
  | 'request:approval'
  | 'write:booking';

export type BusinessToolId =
  | 'verify_driver'
  | 'get_vehicle_details'
  | 'get_shipment_details'
  | 'get_shipment_status'
  | 'get_driver_location'
  | 'create_incident'
  | 'update_incident_status'
  | 'calculate_revised_eta'
  | 'prepare_depot_notification'
  | 'prepare_customer_notification'
  | 'request_human_approval'
  | 'assign_replacement_vehicle'
  | 'record_delivery_confirmation'
  | 'escalate_to_dispatcher'
  | 'create_freight_booking_request';

export type BusinessToolCategory =
  | 'Verification & Lookup'
  | 'Incident Management'
  | 'Dispatch & Notifications'
  | 'Approvals & Recovery';

export interface BusinessTool {
  id: BusinessToolId;
  name: BusinessToolId;
  displayName: string;
  description: string;
  category: BusinessToolCategory;
  permissions: ReadonlyArray<ToolPermission>;
  requiresApproval: boolean;
  inputSchemaJson: string;
  outputSchemaJson: string;
  sampleInputJson: string;
  sampleOutputJson: string;
}

export type ToolExecutionStatus =
  'Proposed' | 'Awaiting approval' | 'Executing' | 'Succeeded' | 'Failed' | 'Rejected';

export interface ToolExecution {
  id: string;
  toolName: BusinessToolId;
  timestamp: string;
  inputParams: Record<string, string | number | boolean>;
  outputResult: Record<string, string | number | boolean> | null;
  durationMs: number;
  status: ToolExecutionStatus;
  relatedEntity: string;
  requiresApproval: boolean;
  operationalSummary: string;
}
