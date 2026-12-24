# Shipment Tracking (`shipment_stops`, `shipment_events`, `delivery_confirmations`)

- Multi-stop routes enforce unique `(shipment_id, stop_sequence)`.
- `shipment_events` enforces `UNIQUE (organization_id, idempotency_key)` for duplicate-safe retries.
- `delivery_confirmations` enforces `UNIQUE (shipment_id, delivery_stop_id)` and marks shipment `DELIVERED` only once all `DELIVERY` stops complete.
