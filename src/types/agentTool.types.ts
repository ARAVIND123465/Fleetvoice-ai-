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
  | 'create_freight_booking_request'
  | 'get_vehicle_status'
  | 'get_available_vehicles'
  | 'get_vehicle_assignment'
  | 'get_vehicle_maintenance_status'
  | 'get_driver_details'
  | 'get_driver_availability'
  | 'get_driver_assignment'
  | 'record_driver_check_in'
  | 'prepare_vehicle_assignment'
  | 'request_assignment_approval'
  | 'update_mock_assignment'
  | 'get_shipment_eta'
  | 'get_shipment_driver'
  | 'get_shipment_vehicle'
  | 'get_trip_details'
  | 'record_shipment_check_in'
  | 'report_shipment_delay'
  | 'prepare_customer_eta_update'
  | 'request_shipment_recovery_approval'
  | 'get_vehicle_location'
  | 'get_last_known_location'
  | 'get_vehicle_tracking_status'
  | 'get_vehicle_route'
  | 'get_trip_progress'
  | 'get_nearest_approved_depot'
  | 'get_warehouse_arrival_status'
  | 'get_warehouse_waiting_time'
  | 'get_geofence_events'
  | 'get_location_alerts'
  | 'prepare_location_incident'
  | 'request_location_update'
  | 'get_incident_details'
  | 'get_active_incidents'
  | 'check_duplicate_incident'
  | 'assign_incident_operator'
  | 'prepare_recovery_plan'
  | 'get_available_replacement_vehicles'
  | 'prepare_revised_eta'
  | 'escalate_incident'
  | 'record_recovery_result'
  | 'prepare_resolution_summary'
  | 'search_knowledge_base'
  | 'retrieve_document_chunks'
  | 'get_document_details'
  | 'get_approved_company_policy'
  | 'get_driver_safety_guidelines'
  | 'get_breakdown_recovery_procedure'
  | 'get_warehouse_procedure'
  | 'get_incident_escalation_policy'
  | 'get_customer_support_policy'
  | 'report_knowledge_gap';

export type BusinessToolCategory =
  | 'Verification & Lookup'
  | 'Incident Management'
  | 'Dispatch & Notifications'
  | 'Approvals & Recovery'
  | 'Knowledge & Policy Retrieval';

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
