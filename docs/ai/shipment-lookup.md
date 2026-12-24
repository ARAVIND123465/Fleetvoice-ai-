# AI Shipment Lookup Service

Implemented in `backend/app/services/shipment_lookup_service.py`.
- Requires trusted session `organization_id` (never LLM arguments).
- Returns minimal non-PII status/ETA/delay data and sets `confirmation_required=True` on unknown shipment numbers.
