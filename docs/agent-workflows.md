# Specialized Agent Workflows

## Deterministic Routing (`backend/app/ai/agents/registry.py`)

Validated intents (`AgentIntent`) map deterministically to six modular workflow branches:

1. **`VEHICLE_BREAKDOWN` -> `breakdown`** (`workflows/breakdown.py`)
   - Collects `safety_confirmed` ("safely parked"), `location`, `vehicle_id`, `incident_description` / `breakdown_type`.
   - Enforces safe roadside conduct without hazardous mechanical instructions.
   - Proposes `CREATE_INCIDENT`, `NOTIFY_DISPATCHER`, and `REQUEST_RECOVERY` (all pending approval; no automatic dispatch). Full automation arrives in AI Task 11.
2. **`SHIPMENT_TRACKING` -> `shipment_tracking`** (`workflows/shipment_tracking.py`)
   - Collects `shipment_id` verbatim and proposes `LOOKUP_SHIPMENT` without inventing live GPS coordinates or ETAs.
3. **`DELIVERY_DELAY` -> `delivery_delay`** (`workflows/delivery_delay.py`)
   - Collects `shipment_id`, `delay_reason`, `delay_duration`, and `location`.
   - Proposes `LOOKUP_SHIPMENT`, `UPDATE_ETA`, `NOTIFY_DISPATCHER`, and `NOTIFY_CUSTOMER` drafts (not dispatched).
4. **`WAREHOUSE_WAITING` -> `warehouse_waiting`** (`workflows/warehouse_waiting.py`)
   - Collects `warehouse_name`/`location`, `shipment_id`, `waiting_duration`, and loading status note.
   - Proposes `ESCALATE_TO_HUMAN` without claiming warehouse staff have already been contacted.
5. **`DRIVER_CHECK_IN` -> `driver_checkin`** (`workflows/driver_checkin.py`)
   - Collects route progress (`vehicle_id`/`shipment_id`, `location`, delays/incidents) without asking unnecessary personal PII.
6. **`GENERAL_LOGISTICS_QUERY`, `LANGUAGE_CHANGE`, `HUMAN_SUPPORT_REQUEST`, `UNKNOWN` -> `general_assistant`** (`workflows/general_assistant.py`)
   - Answers general logistics queries, switches EN/TA/HI/KN language preferences cleanly, or proposes `ESCALATE_TO_HUMAN`.
