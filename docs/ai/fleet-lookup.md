# AI Fleet Lookup Service

Implemented in `backend/app/services/fleet_lookup_service.py`.
- Requires trusted `organization_id` from backend session (never LLM arguments).
- Returns minimal non-PII fields (omits driver phone numbers).
- Sets `confirmation_required=True` when a spoken registration number or driver code has no exact match.
