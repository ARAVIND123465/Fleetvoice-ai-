import{ap as s}from"./index-p4BwFIxx.js";const d=[{id:"verify_driver",name:"verify_driver",displayName:"Verify Driver Identity",description:"Verifies caller identity against assigned driver ID and last 4 license digits.",category:"Verification & Lookup",permissions:["read:fleet"],requiresApproval:!1,inputSchemaJson:'{ "driverName": "string", "vehicleReg": "string", "pinLast4": "string" }',outputSchemaJson:'{ "verified": "boolean", "driverId": "string", "language": "string" }',sampleInputJson:`{
  "driverName": "Karthik M.",
  "vehicleReg": "KA-01-FB-2041",
  "pinLast4": "4812"
}`,sampleOutputJson:`{
  "verified": true,
  "driverId": "DRV-104",
  "language": "Tamil"
}`},{id:"get_vehicle_details",name:"get_vehicle_details",displayName:"Get Vehicle Details",description:"Fetches simulated vehicle class, depot assignment, and roadside coverage plan.",category:"Verification & Lookup",permissions:["read:fleet"],requiresApproval:!1,inputSchemaJson:'{ "vehicleReg": "string" }',outputSchemaJson:'{ "vehicleClass": "string", "homeDepot": "string", "status": "string" }',sampleInputJson:`{
  "vehicleReg": "KA-01-FB-2041"
}`,sampleOutputJson:`{
  "vehicleClass": "Heavy Truck (16T)",
  "homeDepot": "Bengaluru Peenya",
  "status": "Stopped"
}`},{id:"get_shipment_details",name:"get_shipment_details",displayName:"Get Shipment Details",description:"Reads origin, destination, cargo type, and SLA delivery window.",category:"Verification & Lookup",permissions:["read:shipment"],requiresApproval:!1,inputSchemaJson:'{ "shipmentId": "string" }',outputSchemaJson:'{ "customer": "string", "destination": "string", "slaWindow": "string" }',sampleInputJson:`{
  "shipmentId": "SHP-4812"
}`,sampleOutputJson:`{
  "customer": "Deccan Retail Distribution",
  "destination": "Coimbatore Hub",
  "slaWindow": "14:30 - 15:00 IST"
}`},{id:"get_shipment_status",name:"get_shipment_status",displayName:"Get Shipment Status",description:"Returns latest milestone state and current ETA variance for an order.",category:"Verification & Lookup",permissions:["read:shipment"],requiresApproval:!1,inputSchemaJson:'{ "shipmentId": "string" }',outputSchemaJson:'{ "status": "string", "delayMinutes": "number" }',sampleInputJson:`{
  "shipmentId": "SHP-4819"
}`,sampleOutputJson:`{
  "status": "Delayed",
  "delayMinutes": 35
}`},{id:"get_driver_location",name:"get_driver_location",displayName:"Get Driver Location",description:"Retrieves latest illustrative corridor checkpoint recorded for the unit.",category:"Verification & Lookup",permissions:["read:fleet"],requiresApproval:!1,inputSchemaJson:'{ "vehicleReg": "string" }',outputSchemaJson:'{ "corridor": "string", "lastCheckpoint": "string" }',sampleInputJson:`{
  "vehicleReg": "KA-05-LG-4112"
}`,sampleOutputJson:`{
  "corridor": "NH-44 South",
  "lastCheckpoint": "Anantapur Bypass"
}`},{id:"create_incident",name:"create_incident",displayName:"Create Incident Record",description:"Creates a structured breakdown, delay, or dock waiting incident in workspace queue.",category:"Incident Management",permissions:["write:incident"],requiresApproval:!1,inputSchemaJson:'{ "category": "string", "vehicleReg": "string", "severity": "string", "summary": "string" }',outputSchemaJson:'{ "incidentId": "string", "status": "Open" }',sampleInputJson:`{
  "category": "Vehicle breakdown",
  "vehicleReg": "KA-01-FB-2041",
  "severity": "Critical",
  "summary": "Coolant overheat near Salem Toll"
}`,sampleOutputJson:`{
  "incidentId": "INC-904",
  "status": "Open"
}`},{id:"update_incident_status",name:"update_incident_status",displayName:"Update Incident Status",description:"Appends caller verification notes and moves incident into In Recovery or Resolved.",category:"Incident Management",permissions:["write:incident"],requiresApproval:!1,inputSchemaJson:'{ "incidentId": "string", "status": "string", "note": "string" }',outputSchemaJson:'{ "updated": "boolean", "incidentId": "string" }',sampleInputJson:`{
  "incidentId": "INC-901",
  "status": "Acknowledged",
  "note": "Dock extended window"
}`,sampleOutputJson:`{
  "updated": true,
  "incidentId": "INC-901"
}`},{id:"calculate_revised_eta",name:"calculate_revised_eta",displayName:"Calculate Revised ETA",description:"Computes updated delivery window given delay duration or transfer leg.",category:"Dispatch & Notifications",permissions:["write:eta"],requiresApproval:!1,inputSchemaJson:'{ "shipmentId": "string", "delayMinutes": "number" }',outputSchemaJson:'{ "revisedEta": "string", "slaBreach": "boolean" }',sampleInputJson:`{
  "shipmentId": "SHP-4819",
  "delayMinutes": 35
}`,sampleOutputJson:`{
  "revisedEta": "17:30 IST",
  "slaBreach": true
}`},{id:"prepare_depot_notification",name:"prepare_depot_notification",displayName:"Prepare Depot Notification",description:"Drafts bay reassignment or standby dock briefing for the nearest regional depot.",category:"Dispatch & Notifications",permissions:["write:eta"],requiresApproval:!1,inputSchemaJson:'{ "depotName": "string", "shipmentId": "string", "reason": "string" }',outputSchemaJson:'{ "draftId": "string", "queuedForDepot": "string" }',sampleInputJson:`{
  "depotName": "Salem Depot",
  "shipmentId": "SHP-4812",
  "reason": "Cross-dock transfer candidate"
}`,sampleOutputJson:`{
  "draftId": "DEP-209",
  "queuedForDepot": "Salem Depot"
}`},{id:"prepare_customer_notification",name:"prepare_customer_notification",displayName:"Prepare Customer Notification",description:"Prepares revised ETA advisory for customer dock contact (approval required on major delays).",category:"Dispatch & Notifications",permissions:["write:eta","request:approval"],requiresApproval:!0,inputSchemaJson:'{ "shipmentId": "string", "revisedEta": "string", "channel": "string" }',outputSchemaJson:'{ "approvalRequired": true, "draftMessage": "string" }',sampleInputJson:`{
  "shipmentId": "SHP-4812",
  "revisedEta": "16:45 IST",
  "channel": "SMS + Email"
}`,sampleOutputJson:`{
  "approvalRequired": true,
  "draftMessage": "SHP-4812 delayed due to Salem recovery; revised ETA 16:45 IST."
}`},{id:"request_human_approval",name:"request_human_approval",displayName:"Request Human Approval",description:"Creates a pending approval item in Human Approval Center for recovery dispatch or expense.",category:"Approvals & Recovery",permissions:["request:approval"],requiresApproval:!0,inputSchemaJson:'{ "actionType": "string", "incidentId": "string", "impactSummary": "string" }',outputSchemaJson:'{ "approvalRequestId": "string", "status": "Awaiting approval" }',sampleInputJson:`{
  "actionType": "assign_replacement_vehicle",
  "incidentId": "INC-904",
  "impactSummary": "Limits SHP-4812 delay to +95m"
}`,sampleOutputJson:`{
  "approvalRequestId": "APR-301",
  "status": "Awaiting approval"
}`},{id:"assign_replacement_vehicle",name:"assign_replacement_vehicle",displayName:"Assign Replacement Vehicle",description:"Proposes replacement truck dispatch from nearby hub; locked behind mandatory human approval.",category:"Approvals & Recovery",permissions:["request:approval"],requiresApproval:!0,inputSchemaJson:'{ "incidentId": "string", "candidateVehicleReg": "string" }',outputSchemaJson:'{ "status": "Awaiting approval", "candidateVehicleReg": "string" }',sampleInputJson:`{
  "incidentId": "INC-904",
  "candidateVehicleReg": "TN-30-BK-1029"
}`,sampleOutputJson:`{
  "status": "Awaiting approval",
  "candidateVehicleReg": "TN-30-BK-1029"
}`},{id:"record_delivery_confirmation",name:"record_delivery_confirmation",displayName:"Record Delivery Confirmation",description:"Captures receiver name, pallet count, and verbal exception notes at unloading.",category:"Dispatch & Notifications",permissions:["write:eta"],requiresApproval:!1,inputSchemaJson:'{ "shipmentId": "string", "palletsAccepted": "number", "receiverName": "string" }',outputSchemaJson:'{ "podRecorded": "boolean", "timestamp": "string" }',sampleInputJson:`{
  "shipmentId": "SHP-4805",
  "palletsAccepted": 18,
  "receiverName": "Anand S."
}`,sampleOutputJson:`{
  "podRecorded": true,
  "timestamp": "13:15 IST"
}`},{id:"escalate_to_dispatcher",name:"escalate_to_dispatcher",displayName:"Escalate to Dispatcher",description:"Hands off verification failures, safety emergencies, or tool errors to shift lead.",category:"Approvals & Recovery",permissions:["write:incident"],requiresApproval:!1,inputSchemaJson:'{ "reason": "string", "priority": "string" }',outputSchemaJson:'{ "escalatedTo": "string", "queueTicket": "string" }',sampleInputJson:`{
  "reason": "Driver failed identity verification twice",
  "priority": "High"
}`,sampleOutputJson:`{
  "escalatedTo": "Night Shift Dispatcher",
  "queueTicket": "ESC-412"
}`},{id:"create_freight_booking_request",name:"create_freight_booking_request",displayName:"Create Freight Booking Request",description:"Logs structured spot-lane freight inquiry details for commercial dispatch quoting.",category:"Dispatch & Notifications",permissions:["write:booking"],requiresApproval:!0,inputSchemaJson:'{ "origin": "string", "destination": "string", "tonnage": "number" }',outputSchemaJson:'{ "bookingRef": "string", "status": "Awaiting approval" }',sampleInputJson:`{
  "origin": "Bengaluru Peenya",
  "destination": "Hyderabad Hub",
  "tonnage": 14
}`,sampleOutputJson:`{
  "bookingRef": "FBK-118",
  "status": "Awaiting approval"
}`},{id:"get_vehicle_status",name:"get_vehicle_status",displayName:"Get Vehicle Status",description:"Reads simulated operational status, location, and active shipment reference.",category:"Verification & Lookup",permissions:["read:fleet"],requiresApproval:!1,inputSchemaJson:'{ "vehicleReg": "string" }',outputSchemaJson:'{ "status": "string", "currentLocation": "string", "currentShipmentId": "string | null" }',sampleInputJson:`{
  "vehicleReg": "KA-01-FB-2041"
}`,sampleOutputJson:`{
  "status": "Breakdown reported",
  "currentLocation": "NH-44 near Salem Toll",
  "currentShipmentId": "SHP-4812"
}`},{id:"get_available_vehicles",name:"get_available_vehicles",displayName:"Get Available Vehicles",description:"Lists unarchived vehicles in Available state within the active workspace/region.",category:"Verification & Lookup",permissions:["read:fleet"],requiresApproval:!1,inputSchemaJson:'{ "region": "string" }',outputSchemaJson:'{ "count": "number", "vehicles": "array" }',sampleInputJson:`{
  "region": "Tamil Nadu"
}`,sampleOutputJson:`{
  "count": 1,
  "vehicles": ["TN-30-BK-1029"]
}`},{id:"get_vehicle_assignment",name:"get_vehicle_assignment",displayName:"Get Vehicle Assignment",description:"Fetches current simulated driver assignment paired to a vehicle.",category:"Verification & Lookup",permissions:["read:fleet"],requiresApproval:!1,inputSchemaJson:'{ "vehicleReg": "string" }',outputSchemaJson:'{ "assignmentId": "string | null", "driverName": "string" }',sampleInputJson:`{
  "vehicleReg": "KA-01-FB-2041"
}`,sampleOutputJson:`{
  "assignmentId": "ASN-101",
  "driverName": "Karthik M."
}`},{id:"get_vehicle_maintenance_status",name:"get_vehicle_maintenance_status",displayName:"Get Vehicle Maintenance Status",description:"Checks active or overdue service orders and operator roadworthy clearance.",category:"Verification & Lookup",permissions:["read:fleet"],requiresApproval:!1,inputSchemaJson:'{ "vehicleReg": "string" }',outputSchemaJson:'{ "openMaintenanceCount": "number", "nextServiceDate": "string" }',sampleInputJson:`{
  "vehicleReg": "AP-28-TR-3310"
}`,sampleOutputJson:`{
  "openMaintenanceCount": 1,
  "nextServiceDate": "2026-12-16"
}`},{id:"get_driver_details",name:"get_driver_details",displayName:"Get Driver Details",description:"Retrieves fictional driver profile, preferred spoken language, and license category.",category:"Verification & Lookup",permissions:["read:fleet"],requiresApproval:!1,inputSchemaJson:'{ "driverCode": "string" }',outputSchemaJson:'{ "driverCode": "string", "preferredLanguage": "string", "availability": "string" }',sampleInputJson:`{
  "driverCode": "DRV-104"
}`,sampleOutputJson:`{
  "driverCode": "DRV-104",
  "preferredLanguage": "Tamil",
  "availability": "Assigned"
}`},{id:"get_driver_availability",name:"get_driver_availability",displayName:"Get Driver Availability",description:"Returns simulated shift/leave availability state for dispatching readiness.",category:"Verification & Lookup",permissions:["read:fleet"],requiresApproval:!1,inputSchemaJson:'{ "driverCode": "string" }',outputSchemaJson:'{ "availability": "string", "scheduleWindows": "number" }',sampleInputJson:`{
  "driverCode": "DRV-134"
}`,sampleOutputJson:`{
  "availability": "Available",
  "scheduleWindows": 1
}`},{id:"get_driver_assignment",name:"get_driver_assignment",displayName:"Get Driver Assignment",description:"Fetches the vehicle and shipment currently assigned to the verified driver.",category:"Verification & Lookup",permissions:["read:fleet"],requiresApproval:!1,inputSchemaJson:'{ "driverCode": "string" }',outputSchemaJson:'{ "assignmentId": "string | null", "vehicleReg": "string" }',sampleInputJson:`{
  "driverCode": "DRV-104"
}`,sampleOutputJson:`{
  "assignmentId": "ASN-101",
  "vehicleReg": "KA-01-FB-2041"
}`},{id:"record_driver_check_in",name:"record_driver_check_in",displayName:"Record Driver Check-In",description:"Logs a simulated check-in milestone after verifying the driver is safely parked.",category:"Dispatch & Notifications",permissions:["write:eta"],requiresApproval:!1,inputSchemaJson:'{ "driverCode": "string", "reportedLocation": "string", "safelyParked": "boolean" }',outputSchemaJson:'{ "checkInId": "string", "reportedLocation": "string" }',sampleInputJson:`{
  "driverCode": "DRV-112",
  "reportedLocation": "Anantapur Bypass",
  "safelyParked": true
}`,sampleOutputJson:`{
  "checkInId": "chk-402",
  "reportedLocation": "Anantapur Bypass"
}`},{id:"prepare_vehicle_assignment",name:"prepare_vehicle_assignment",displayName:"Prepare Vehicle Assignment",description:"Validates vehicle/driver compatibility, document dates, and conflict status.",category:"Approvals & Recovery",permissions:["request:approval"],requiresApproval:!0,inputSchemaJson:'{ "vehicleReg": "string", "driverCode": "string" }',outputSchemaJson:'{ "readyForApproval": "boolean", "issues": "array" }',sampleInputJson:`{
  "vehicleReg": "TN-30-BK-1029",
  "driverCode": "DRV-134"
}`,sampleOutputJson:`{
  "readyForApproval": true,
  "issues": []
}`},{id:"request_assignment_approval",name:"request_assignment_approval",displayName:"Request Assignment Approval",description:"Queues a simulated vehicle-driver reassignment approval ticket.",category:"Approvals & Recovery",permissions:["request:approval"],requiresApproval:!0,inputSchemaJson:'{ "vehicleReg": "string", "driverCode": "string", "reason": "string" }',outputSchemaJson:'{ "approvalRequired": true, "status": "Awaiting approval" }',sampleInputJson:`{
  "vehicleReg": "TN-30-BK-1029",
  "driverCode": "DRV-134",
  "reason": "Salem standby recovery"
}`,sampleOutputJson:`{
  "approvalRequired": true,
  "status": "Awaiting approval"
}`},{id:"update_mock_assignment",name:"update_mock_assignment",displayName:"Validate & Update Mock Assignment",description:"Validates conflict and license compatibility prior to simulated UI assignment.",category:"Approvals & Recovery",permissions:["request:approval"],requiresApproval:!0,inputSchemaJson:'{ "vehicleReg": "string", "driverCode": "string" }',outputSchemaJson:'{ "validated": "boolean", "requiresHumanConfirmation": true }',sampleInputJson:`{
  "vehicleReg": "TN-30-BK-1029",
  "driverCode": "DRV-134"
}`,sampleOutputJson:`{
  "validated": true,
  "requiresHumanConfirmation": true
}`},{id:"get_shipment_eta",name:"get_shipment_eta",displayName:"Get Shipment ETA",description:"Reads original planned ETA, revised estimate, delay duration, and risk level.",category:"Verification & Lookup",permissions:["read:shipment"],requiresApproval:!1,inputSchemaJson:'{ "shipmentId": "string" }',outputSchemaJson:'{ "currentEstimatedEta": "string", "delayDurationMinutes": "number", "riskLevel": "string" }',sampleInputJson:`{
  "shipmentId": "SHP-4812"
}`,sampleOutputJson:`{
  "currentEstimatedEta": "2026-12-16 16:15 IST",
  "delayDurationMinutes": 95,
  "riskLevel": "Delayed"
}`},{id:"get_shipment_driver",name:"get_shipment_driver",displayName:"Get Shipment Driver",description:"Returns assigned driver identifier and full name for a shipment order.",category:"Verification & Lookup",permissions:["read:shipment"],requiresApproval:!1,inputSchemaJson:'{ "shipmentId": "string" }',outputSchemaJson:'{ "driverId": "string", "driverName": "string" }',sampleInputJson:`{
  "shipmentId": "SHP-4812"
}`,sampleOutputJson:`{
  "driverId": "drv-karthik",
  "driverName": "Karthik M."
}`},{id:"get_shipment_vehicle",name:"get_shipment_vehicle",displayName:"Get Shipment Vehicle",description:"Returns assigned vehicle ID and registration number for a shipment.",category:"Verification & Lookup",permissions:["read:shipment"],requiresApproval:!1,inputSchemaJson:'{ "shipmentId": "string" }',outputSchemaJson:'{ "vehicleId": "string", "vehicleReg": "string" }',sampleInputJson:`{
  "shipmentId": "SHP-4812"
}`,sampleOutputJson:`{
  "vehicleId": "veh-ka01",
  "vehicleReg": "KA-01-FB-2041"
}`},{id:"get_trip_details",name:"get_trip_details",displayName:"Get Trip Details",description:"Retrieves planned stops, manifest shipments, and progress for a multi-stop trip.",category:"Verification & Lookup",permissions:["read:shipment"],requiresApproval:!1,inputSchemaJson:'{ "tripId": "string" }',outputSchemaJson:'{ "tripId": "string", "status": "string", "stops": "array" }',sampleInputJson:`{
  "tripId": "TRP-301"
}`,sampleOutputJson:`{
  "tripId": "TRP-301",
  "status": "Interrupted"
}`},{id:"record_shipment_check_in",name:"record_shipment_check_in",displayName:"Record Shipment Check-In",description:"Appends a simulated corridor check-in milestone to the shipment timeline.",category:"Dispatch & Notifications",permissions:["write:eta"],requiresApproval:!1,inputSchemaJson:'{ "shipmentId": "string" }',outputSchemaJson:'{ "shipmentId": "string", "timestamp": "string" }',sampleInputJson:`{
  "shipmentId": "SHP-4824"
}`,sampleOutputJson:`{
  "shipmentId": "SHP-4824",
  "timestamp": "Just now (Simulated)"
}`},{id:"report_shipment_delay",name:"report_shipment_delay",displayName:"Report Shipment Delay",description:"Logs delay duration and reason on shipment order and updates ETA risk state.",category:"Incident Management",permissions:["write:incident"],requiresApproval:!1,inputSchemaJson:'{ "shipmentId": "string", "delayMinutes": "number", "delayReason": "string" }',outputSchemaJson:'{ "shipmentId": "string", "status": "Delayed" }',sampleInputJson:`{
  "shipmentId": "SHP-4812",
  "delayMinutes": 95,
  "delayReason": "Vehicle breakdown"
}`,sampleOutputJson:`{
  "shipmentId": "SHP-4812",
  "status": "Delayed"
}`},{id:"prepare_customer_eta_update",name:"prepare_customer_eta_update",displayName:"Prepare Customer ETA Update",description:"Drafts revised ETA notice without sending external customer communications.",category:"Dispatch & Notifications",permissions:["write:eta","request:approval"],requiresApproval:!0,inputSchemaJson:'{ "shipmentId": "string" }',outputSchemaJson:'{ "dispatchedToCustomer": false, "status": "Proposed" }',sampleInputJson:`{
  "shipmentId": "SHP-4812"
}`,sampleOutputJson:`{
  "dispatchedToCustomer": false,
  "status": "Proposed"
}`},{id:"request_shipment_recovery_approval",name:"request_shipment_recovery_approval",displayName:"Request Shipment Recovery Approval",description:"Queues shipment transfer or emergency recovery plan for operator approval.",category:"Approvals & Recovery",permissions:["request:approval"],requiresApproval:!0,inputSchemaJson:'{ "shipmentId": "string" }',outputSchemaJson:'{ "status": "Awaiting approval", "actionRequiredByOperator": true }',sampleInputJson:`{
  "shipmentId": "SHP-4812"
}`,sampleOutputJson:`{
  "status": "Awaiting approval",
  "actionRequiredByOperator": true
}`}],l=[{id:"kb-policy-01",title:"Driver Safety & Highway Stoppage Policy",category:"Company policies",documentVersion:"v2.4",updatedAt:"Dec 2026",status:"Verified Snapshot",excerpt:"Agents must always ask whether the vehicle is parked clear of active highway lanes before collecting diagnostics or scheduling breakdown recovery."},{id:"kb-driver-sop-02",title:"Shift Check-In & Verification Script SOP",category:"Driver operating procedures",documentVersion:"v3.1",updatedAt:"Nov 2026",status:"Verified Snapshot",excerpt:"Confirm driver full name and last 4 shipment digits prior to sharing destination bay codes or customer dock contacts."},{id:"kb-breakdown-03",title:"NH-44 & NH-48 Breakdown Recovery Playbook",category:"Breakdown response procedures",documentVersion:"v1.9",updatedAt:"Dec 2026",status:"Verified Snapshot",excerpt:"For heavy trucks halted > 30 mins within 60km of Salem or Hosur depots, draft a replacement vehicle request and require Dispatcher sign-off."},{id:"kb-shipment-04",title:"Cold-Chain & High-Value Cargo Handling Manual",category:"Shipment handling instructions",documentVersion:"v2.0",updatedAt:"Oct 2026",status:"Verified Snapshot",excerpt:"Chilled freight exceeding +2C deviation must escalate immediately to Operations Manager with priority recovery approval."},{id:"kb-warehouse-05",title:"Regional Depot Dock & Gate Dwell Procedures",category:"Warehouse procedures",documentVersion:"v1.6",updatedAt:"Dec 2026",status:"Verified Snapshot",excerpt:"When trailer waiting exceeds 30 minutes at Gate B, notify dock supervisor and propose alternate open bays."},{id:"kb-customer-06",title:"Customer ETA Notification & SLA Communication Policy",category:"Customer support policies",documentVersion:"v2.2",updatedAt:"Nov 2026",status:"Verified Snapshot",excerpt:"Automated outbound customer ETA advisories under 45 minutes are permitted; delays exceeding 45 minutes require supervisor confirmation."},{id:"kb-escalation-07",title:"Exception Escalation Matrix & Fallback Rules",category:"Escalation guidelines",documentVersion:"v3.0",updatedAt:"Dec 2026",status:"Verified Snapshot",excerpt:"Escalate unanswered check-ins after 2 retries, tool failures, and verification mismatches directly to the active shift dispatcher."}],c={getScenarioSteps(e,i,t){const a=s.find(n=>n.id===e)??s[0],r=a.stepsByLanguage[i]??a.defaultSteps,o=new Set(t.config.enabledToolIds);return r.map(n=>{if(!n.toolExecution||o.has(n.toolExecution.toolName))return n;const p={...n.toolExecution,status:"Failed",outputResult:{error:"TOOL_DISABLED_FOR_AGENT",toolName:n.toolExecution.toolName},operationalSummary:`${n.toolExecution.toolName} is disabled on this agent; manual escalation required.`};return{...n,toolExecution:p}})},simulateSingleToolExecution(e,i){const t=d.find(a=>a.id===e);if(!t)return{status:"Failed",outputJson:`{
  "error": "UNKNOWN_TOOL"
}`,durationMs:45,note:"Tool not registered."};try{JSON.parse(i)}catch{return{status:"Failed",outputJson:`{
  "error": "INVALID_JSON_INPUT"
}`,durationMs:25,note:"Input payload must be valid JSON."}}return{status:t.requiresApproval?"Awaiting approval":"Succeeded",outputJson:t.sampleOutputJson,durationMs:135,note:t.requiresApproval?"High-impact action paused in Awaiting approval (mandatory safety safeguard).":"Simulated fixture output returned cleanly."}},generateDeterministicUserReply(e){const i=e.userText.toLowerCase(),t="Live Sim";return i.includes("breakdown")||i.includes("stopped")||i.includes("overheat")?{message:{id:`usr-rep-${Date.now()}`,speaker:"Agent",timestamp:t,language:e.language,text:`${e.agent.name}: Confirm you are parked safely. I have drafted incident INC-SIM and queued human recovery approval before any vehicle dispatch.`},toolExecution:{id:`sim-te-${Date.now()}`,toolName:"request_human_approval",timestamp:t,durationMs:145,status:"Awaiting approval",relatedEntity:"INC-SIM · APR-SIM",requiresApproval:!0,inputParams:{trigger:"User simulated breakdown message"},outputResult:{status:"Awaiting approval"},operationalSummary:"High-impact recovery action queued for mandatory human confirmation."}}:i.includes("eta")||i.includes("delay")||i.includes("late")?{message:{id:`usr-rep-${Date.now()}`,speaker:"Agent",timestamp:t,language:e.language,text:`${e.agent.name}: Checked simulated shipment status. Revised ETA calculated cleanly; customer notification advisory prepared.`},toolExecution:{id:`sim-te-${Date.now()}`,toolName:"calculate_revised_eta",timestamp:t,durationMs:120,status:"Succeeded",relatedEntity:"SHP-4819",requiresApproval:!1,inputParams:{query:e.userText.slice(0,60)},outputResult:{revisedEta:"17:30 IST"},operationalSummary:"Simulated revised ETA retrieved from corridor status fixture."}}:{message:{id:`usr-rep-${Date.now()}`,speaker:"Agent",timestamp:t,language:e.language,text:`${e.agent.name} (${e.language} Simulation): Received "${e.userText.trim()}". Response generated deterministically according to configured workflow rules.`}}}};export{d as B,l as M,c as m};
