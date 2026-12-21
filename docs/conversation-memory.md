# Conversation Memory, Entity Corrections & Multilingual Continuity

## Short-Term Delivery Lifecycle

Each message tracks `message_id`, `turn_id`, `role`, `content`, `language`, `timestamp_epoch`, and `delivery_status`:
- Browser voice streaming (`RealtimeConversationPipeline`) updates `delivery_status="delivered_audio"` only once all synthesized audio frames finish streaming, or `"partial_interrupted"` if the caller interrupts playback.
- Duplicate WebSocket retry frames sharing `turn_id` or identical rapid inputs are collapsed rather than stored multiple times.
- Partial Speech-to-Text hypotheses never pollute conversation history.

## Entity Corrections & Identifier Protection

- Critical logistics identifiers (`vehicle_id`, `shipment_id`, `trip_id`, `incident_id`) are stored verbatim and never translated across English, Tamil, Hindi, and Kannada switches.
- Uncertain model guesses (`unconfirmed`) cannot silently overwrite a previously `confirmed` identifier.
- When a user issues an explicit correction (for example, switching `TN 38 AB 1234` to `TN 38 AB 5678`), `entity_memory.py` records an `EntityCorrectionRecord`, promotes the updated value to `corrected`, and invalidates stale dependent `pending_proposed_actions`.
